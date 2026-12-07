const startupRoot=document.getElementById('root');
function startupReload(){
 const url=new URL(location.href);
 url.searchParams.set('v','assistant27');
 url.searchParams.set('retry',String(Date.now()));
 location.replace(url.href);
}
document.getElementById('startupReload')?.addEventListener('click',e=>{e.preventDefault();startupReload()});
function startupFailure(){
 if(!document.getElementById('startupReload'))return;
 startupRoot.innerHTML='<div class="login"><section><h1>Не удалось загрузить CRM</h1><p role="alert">Проверьте интернет и обновите страницу. Данные не удалены.</p><button id="startupRetry" type="button">Повторить подключение</button></section></div>';
 document.getElementById('startupRetry').onclick=startupReload;
}
const startupTimer=setTimeout(startupFailure,45000);
import('./ui-27.js').then(()=>{clearTimeout(startupTimer)}).catch(e=>{clearTimeout(startupTimer);console.error('CRM startup',e);startupFailure()});
