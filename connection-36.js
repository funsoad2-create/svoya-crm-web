const endpoint="https://saygtyfvjrhmcuailutk.supabase.co/functions/v1/crm-api/";
// Preserve the server-issued session across page refreshes in this tab.
const storageKey='svoya-crm:session:v1';
const validSession=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value);
function restoreSession(){
 try{const value=sessionStorage.getItem(storageKey);return validSession(value)?value:''}catch{return ''}
}
let session=restoreSession();
function setSession(value){
 session=validSession(value)?value:'';
 try{if(session)sessionStorage.setItem(storageKey,session);else sessionStorage.removeItem(storageKey)}catch{/* storage unavailable: keep in-memory session */}
}
let generation=0;
const retryDelays=[500,1500];
const retryable=status=>status===408||status===429||status>=500;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

// AbortSignal.timeout is absent in older Chromium releases.
function requestTimeout(ms){
 if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function'){
  return {signal:AbortSignal.timeout(ms),clear:()=>{}};
 }
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),ms);
 return {signal:controller.signal,clear:()=>clearTimeout(timer)};
}

class RequestError extends Error {
 constructor(message,{status=0,temporary=false}={}){
  super(message);
  this.status=status;
  this.temporary=temporary;
 }
}

export async function request(action,body,{fetcher=fetch,wait=sleep}={}){
 const read=body===undefined;
 const idempotent=read||action==='overview';
 const assistant=action==='management'&&body?.op==='assistant',ai=assistant&&body.ai===true;
 if(action==='login'||action==='logout')generation++;
 const requestGeneration=generation;
 const headers={'X-CRM-Request':'1',...(session&&action!=='login'?{'X-CRM-Session':session}:{}),...(!read?{'Content-Type':'application/json'}:{})};
 for(let attempt=0;;attempt++){
  const timeout=requestTimeout(ai?55000:action==='overview'||assistant?22000:10000);
  try{
   const response=await fetcher(endpoint+action,{
    credentials:'omit',cache:'no-store',redirect:'error',headers,
    signal:timeout.signal,
    ...(read?{}:{method:'POST',body:JSON.stringify(body)})
   });
   if(requestGeneration===generation){
    if(response.status===401&&action!=='login'){setSession('');generation++;}
    if(action==='login'&&response.ok){const next=response.headers.get('X-CRM-Session');if(!validSession(next))throw new RequestError('Не удалось получить сессию');setSession(next);}
    if((action==='logout'||action==='password')&&response.ok){setSession('');generation++;}
   }
   const temporary=retryable(response.status);
   let data;
   if(response.headers.get('Content-Type')?.includes('application/json')){
    try{data=await response.json()}catch(error){if(!response.ok&&!temporary)throw new RequestError('CRM вернула неполный ответ');throw error}
   }
   if(!response.ok){
    if(temporary){
     if(assistant)throw new RequestError(response.status===504?'Превышено время ожидания ответа ИИ-сервера.':'Сервер анализа временно недоступен (HTTP '+response.status+').',{status:response.status,temporary:true});
     throw new RequestError('CRM временно недоступна.',{temporary:true});
    }
    throw new RequestError(data?.error||'CRM отклонила запрос.',{status:data?.error?response.status:0});
   }
   if(!data||typeof data!=='object')throw new RequestError('CRM вернула неполный ответ.',{temporary:true});
   return data;
  }catch(error){
   const failure=error instanceof RequestError?error:new RequestError('Не удалось связаться с CRM.',{temporary:true});
   if(!failure.temporary)throw failure;
   if(assistant){
    if(error?.name==='TimeoutError'||error?.name==='AbortError')throw new RequestError('Превышено время ожидания ответа сервера.',{status:504,temporary:true});
    throw failure;
   }
   if(!idempotent&&action!=='login'&&action!=='logout'){
    throw new RequestError('CRM не подтвердила сохранение. Проверьте запись перед повторной отправкой.',{temporary:true});
   }
   if(!idempotent||attempt===retryDelays.length)throw failure;
   await wait(retryDelays[attempt]);
  }finally{timeout.clear()}
 }
}
