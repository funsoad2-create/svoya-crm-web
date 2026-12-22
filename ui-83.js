import {request} from './connection-36.js';
import {financePeriod,financeScope,overviewNumbers,installmentPlan,managementReport,reportWorkbook,managementAnalytics,cashForecast,resolveAssistantQuestion,assistantSelectedMonth,assistantDialogue,salaryPreview,salarySchemes,motivationRoles,salaryRoleKeys,salaryRoleScheme,inferredSalaryScheme,salaryProfile,salaryHasRole,payrollView,productEconomics,liquidityMetrics,overviewEconomics,monthlyProfitReport,premiumReview,profitPremiumCalculator,projectScenarioDefaults,projectScenarioTotals,configureSequentialPayroll} from './finance-79.js';
import {defaultOverview,metricLabels,panelLabels,overviewPeriods,overviewScopes} from './overview-83.js';
function newRequestId(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=Array.from(bytes,b=>('0'+b.toString(16)).slice(-2)).join('');
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal');
configureSequentialPayroll(false);
let payrollDetailExport=null;
let payrollDetailUid=0,premiumUid=0,premiumCasesFilter='all',premiumSearch='',premiumInputs=new Map();
let managementTab='profit',managementMonth='',cashScenario='expected',agentHistory=[],agentBusy=false,agentTopic='summary';
let S,info,search='',status='',onlyMine=false,clientMonth=null,clientOwner='',clientLabel='',clientDebt='',debtOwner='',debtMonth='',debtClient='',reportMode='month',reportDate='',activeContract=0,busy=false,loading=false;
let homePeriod='',homeScope='',homeDate='',reportOwner='',clientContract='',clientLinks='',clientSort='',legalFilter='',clientLawyer='',taskOwner='',debtKind='',debtMin='',paymentOwner='',paymentMonth='',paymentClient='',noticesOpen=false,overviewDraft;
let chartMonth='',calendarMonth='',calendarDay='',dragWidget=null,plannerMonth='',plannerDay='',plannerOwner='',plannerKind='all';
const esc=v=>String(v??'').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
const rub=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:n%100?2:0,maximumFractionDigits:2}).format(n/100);
const dt=v=>v?v.slice(0,10).split('-').reverse().join('.'):'—';
const uname=id=>id===null?'Система':S.users.find(u=>u.id===id)?.name||'—';
const cname=id=>S.clients.find(c=>c.id===id)?.name||'—';
const sourceContractNotes={"КРМ-8": "Судебное дело · СПБ007711 от 06.11.2026", "КРМ-7": "Банкротство · СПБ007710 от 06.11.2026", "КРМ-5": "Банкротство · СПБ007708 от 06.11.2026", "КРМ-15": "Банкротство · СПБ007732 от 10.11.2026", "КРМ-10": "Банкротство · СПБ007742 от 11.11.2026", "КРМ-14": "Банкротство · СБР000059 от 11.11.2026", "КРМ-17": "Банкротство · СПБ007745 от 12.11.2026", "КРМ-29": "Банкротство (супруга) · СПБ007759 от 16.11.2026", "КРМ-23": "Банкротство · СПБ007768 от 18.11.2026", "КРМ-37": "Банкротство · СПБ007785 от 19.11.2026", "КРМ-35": "Банкротство · СПБ007787 от 20.11.2026", "КРМ-36": "Банкротство · СПБ007790 от 20.11.2026", "КРМ-39": "Банкротство · КРВ000214 от 25.11.2026", "КРМ-48": "Банкротство · СПБ007823 от 26.11.2026", "КРМ-49": "Банкротство · СПБ007824 от 26.11.2026", "КРМ-50": "Судебное дело · СПБ007822 от 26.11.2026"};
const contractNote=c=>sourceContractNotes[c?.num]||"";
const noteHTML=c=>contractNote(c)?'<small class="muted" style="display:block;font-size:12px;line-height:1.4;margin-top:3px">'+esc(contractNote(c))+'</small>':"";
const clientNotes=id=>S.contracts.filter(c=>c.client===id).map(noteHTML).join("");
const premiumClient=x=>{const c=S.contracts.find(c=>c.id===x.contract);return esc(x.clientName||cname(c?.client))+noteHTML(c);};
const sum=(list,field)=>list.reduce((v,r)=>v+r[field],0);
const can=(...roles)=>roles.includes(S.me.role);
const button=(txt,act,id='',cls='ghost')=>`<button class="${cls}" data-act="${act}" data-id="${id}">${esc(txt)}</button>`;
const link=id=>button(cname(id),'open',id,'link');
const none=msg=>`<p class="empty">${esc(msg)}</p>`;
const table=(cols,rows,empty='Записей пока нет')=>rows.length?`<div class="table-frame"><table><thead><tr>${cols.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:none(empty);
const sect=(title,body)=>`<section><h2>${esc(title)}</h2>${body}</section>`;
const tabs={home:'Обзор',clients:'Клиенты',finance:'Платежи',debt:'Дебиторка',tasks:'Задачи',planner:'Календарь',team:'Сотрудники',reports:'Отчёты',management:'Управление',audit:'Журнал действий'};
function route(){const [key,id]=location.hash.slice(1).split('/');return {key:key==='client'||Object.prototype.hasOwnProperty.call(tabs,key)?key:'home',id:Number(id)}}
let refreshVersion=0,sessionVersion=0,pollTimer,offline=false;
const isEditing=()=>busy||agentBusy||modal.open||!!document.querySelector('.quick-search[open]')||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)||document.activeElement?.dataset.act==='chartMonth'||!!document.activeElement?.closest('[data-client-picker]');
const connectionMessage='Нет связи с CRM. Показаны последние данные.';
function connectionState(interrupted){
 offline=interrupted;
 const indicator=$('#connection');
 if(indicator)indicator.textContent=offline?connectionMessage:'';
}
function endSession(){
 payrollDetailUid=0;premiumUid=0;premiumCasesFilter='all';premiumSearch='';premiumInputs.clear();managementTab='profit';managementMonth='';cashScenario='expected';agentHistory=[];agentBusy=false;agentTopic='summary';
 sessionVersion++;refreshVersion++;
 homePeriod=homeScope=homeDate=chartMonth=calendarMonth=calendarDay=plannerMonth=plannerDay=plannerOwner='';plannerKind='all';noticesOpen=false;
 clearTimeout(pollTimer);connectionState(false);S=null;
 if(modal.open)modal.close();document.querySelector('.quick-search[open]')?.close();
 login();
}
async function api(action,body){
 const version=sessionVersion;
 try{return await request(action,body)}
 catch(error){
  if(error.status===401&&action!=='login'&&version===sessionVersion)endSession();
  throw error;
 }
}
function toast(v){$('#toast').textContent=v;setTimeout(()=>{if($('#toast').textContent===v)$('#toast').textContent=''},4000)}
function login(){root.innerHTML=`<div class="login"><section><div class="brand"><img class="mark" src="./avocado.svg" width="44" height="44" alt="">Своя <small>CRM</small></div><h1>Вход в CRM</h1><form id="signin"><label>Логин<input name="login" required autocomplete="username" ${info?.demo?'value="demo"':''}></label><label>Пароль<input type="password" name="password" required autocomplete="current-password"></label><p class="err" role="alert"></p><button>Войти</button></form>${info?.demo?'<p class="muted">Демонстрационная база. Для входа используйте пароль <b>Primer-Demo-2026</b>.</p>':''}</section></div>`;
$('#signin').onsubmit=async e=>{
 e.preventDefault();
 const f=e.currentTarget,submit=f.querySelector('button');
 if(submit.disabled)return;
 submit.disabled=true;
 try{await api('login',Object.fromEntries(new FormData(f)))}
 catch(error){f.querySelector('.err').textContent=error.message;submit.disabled=false;return}
 sessionVersion++;
 await start();
}}
async function refresh(background=false){
 const version=++refreshVersion;
 let result;
 try{result=await api('state')}catch(error){if(version!==refreshVersion&&error.status!==401)return false;throw error}
 if(version!==refreshVersion)return false;
 const firstView=!S;
 S=result;connectionState(false);
 if(!background||!isEditing())draw(firstView?'page':'');
 scheduleRefresh();
 return true;
}
function scheduleRefresh(delay=30000){
 clearTimeout(pollTimer);
 if(S)pollTimer=setTimeout(backgroundRefresh,delay);
}
async function backgroundRefresh(){
 if(!S)return;
 if(loading||document.hidden||isEditing()){scheduleRefresh(10000);return}
 const version=sessionVersion;
 loading=true;
 try{await refresh(true)}
 catch(error){
  if(S&&version===sessionVersion){connectionState(true);scheduleRefresh(10000)}
 }finally{loading=false}
}
async function start(){
 try{info=await api('info');configureSequentialPayroll(info.sequentialProjectPayroll===true);await refresh()}
 catch(error){
  if(error.status===401)return;
  root.innerHTML=`<div class="login"><section><h1>${S?"Не удалось отобразить CRM":"Нет подключения к серверу CRM"}</h1><p role="status">${esc(error.message)}</p><p class="muted">Сайт загружен. Повторите попытку или передайте сообщение об ошибке администратору. Версия 83.</p><button id="retryStart">Повторить подключение</button></section></div>`;
  $('#retryStart').onclick=e=>{e.currentTarget.disabled=true;void start()};
 }
}
async function refreshAfterWrite(nextClient){
 try{
  if(await refresh()&&nextClient)location.hash='client/'+nextClient;
 }catch(error){
  if(S){connectionState(true);scheduleRefresh(10000)}
 }
}
const iso=d=>d.toISOString().slice(0,10);
function shiftDays(date,days){const d=new Date(date);d.setUTCDate(d.getUTCDate()+days);return iso(d)}
function shiftMonth(date,months){const d=new Date(date.slice(0,7)+'-01');d.setUTCMonth(d.getUTCMonth()+months);return iso(d)}
const monthName=value=>new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value.slice(0,7)+'-01'));
const governance=()=>can('admin','lead','finance');
function optionList(items,value){
 return items.map(([id,label])=>`<option value="${esc(id)}" ${String(id)===String(value)?'selected':''}>${esc(label)}</option>`).join('');
}
const normalizeClientSearch=value=>String(value??'').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
function clientSearchControl(id,caption,value,form=false){
 const selected=S.clients.find(c=>String(c.id)===String(value));
 return `<div class="client-picker ${form?'picker-form':'filter'}" data-client-picker data-key="${id}" data-form="${form?'1':'0'}"><label for="${id}-query">${caption}</label><div class="picker-field"><input id="${id}-query" class="picker-query" type="search" autocomplete="off" placeholder="Введите имя клиента" value="${esc(selected?.name||'')}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-results" ${form?'required':''}><input type="hidden" ${form?'name="client"':''} value="${selected?.id||''}"><button type="button" class="picker-clear ghost" aria-label="Очистить поиск" title="Очистить">×</button></div><div class="picker-results" id="${id}-results" role="listbox" hidden></div></div>`;
}
function pickerResults(picker){
 const input=picker.querySelector('.picker-query'),panel=picker.querySelector('.picker-results'),q=normalizeClientSearch(input.value);
 const matches=q?uniqueClientRecords(S.clients).filter(c=>normalizeClientSearch(c.name).includes(q)).slice(0,12):[];
 panel.innerHTML=!q?'<div class="picker-hint">Начните вводить имя клиента</div>':matches.length?matches.map(c=>`<button type="button" role="option" aria-selected="false" data-client-choice="${c.id}"><span>${esc(c.name)}</span><small>${esc(uname(c.owner))} · № ${c.id}</small></button>`).join(''):'<div class="picker-hint">Клиенты не найдены</div>';
 panel.hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');
}
function closePicker(picker){picker.querySelector('.picker-results').hidden=true;picker.querySelector('.picker-query').setAttribute('aria-expanded','false')}
function chooseClient(picker,id){
 const client=S.clients.find(c=>String(c.id)===String(id)),input=picker.querySelector('.picker-query'),hidden=picker.querySelector('input[type=hidden]');
 input.value=client?.name||'';hidden.value=client?.id||'';input.setCustomValidity('');closePicker(picker);
 if(picker.dataset.form==='1')return;
 if(picker.dataset.key==='debtClient')debtClient=hidden.value;else paymentClient=hidden.value;
 draw('filters');
}
document.addEventListener('focusin',e=>{const picker=e.target.closest?.('[data-client-picker]');if(picker&&e.target.matches('.picker-query'))pickerResults(picker)});
document.addEventListener('input',e=>{
 const picker=e.target.closest?.('[data-client-picker]');if(!picker||!e.target.matches('.picker-query'))return;
 const hidden=picker.querySelector('input[type=hidden]');hidden.value='';
 if(picker.dataset.form==='1')e.target.setCustomValidity('Выберите клиента из результатов поиска');
 pickerResults(picker);
});
document.addEventListener('click',e=>{
 const picker=e.target.closest?.('[data-client-picker]');
 document.querySelectorAll('[data-client-picker]').forEach(p=>{if(p!==picker)closePicker(p)});
 if(!picker)return;
 const choice=e.target.closest('[data-client-choice]');
 if(choice){chooseClient(picker,choice.dataset.clientChoice);return}
 if(e.target.closest('.picker-clear')){chooseClient(picker,'');if(picker.dataset.form==='1')picker.querySelector('.picker-query').focus()}
});
document.addEventListener('keydown',e=>{
 const picker=e.target.closest?.('[data-client-picker]');if(!picker)return;
 const input=picker.querySelector('.picker-query'),panel=picker.querySelector('.picker-results'),items=[...panel.querySelectorAll('[data-client-choice]')];
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePicker(picker);input.focus();closePicker(picker);return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();if(panel.hidden){pickerResults(picker);panel.querySelector('button')?.focus();return}
  const index=items.indexOf(document.activeElement);items[Math.max(0,Math.min(items.length-1,index+(e.key==='ArrowDown'?1:-1)))]?.focus();return;
 }
 if(e.key==='Enter'&&e.target===input){e.preventDefault();if(!panel.hidden&&items.length===1)chooseClient(picker,items[0].dataset.clientChoice)}
});
const expandedFilters=new Set();
function refreshFilterChips(){
 for(const panel of root.querySelectorAll('.unified-filters')){
  const controls=[...panel.querySelectorAll('.filter-options select,.filter-options input:not([type=hidden])')];
  const active=controls.filter(el=>el.type==='checkbox'?el.checked:el.value&&!(el.id==='reportDate'&&el.value===S.date));
  panel.querySelector('.filter-count').textContent=active.length?' · '+active.length:'';
  panel.querySelector('.filter-chips').innerHTML=active.map(el=>{const label=el.type==='checkbox'?'Исполнитель':el.closest('label')?.firstChild?.textContent?.trim()||'Фильтр',value=el.tagName==='SELECT'?el.selectedOptions[0]?.textContent:el.type==='checkbox'?'Только мои':el.value;return `<button class="filter-chip" data-act="removeFilter" data-filter-id="${esc(el.id)}" aria-label="Снять фильтр ${esc(label)}">${esc(label)}: ${esc(value)} <span aria-hidden="true">×</span></button>`}).join('');
 }
}
function filterPanel(key,searchHtml,fields,sortHtml='',reset=''){
 const open=expandedFilters.has(key);
 return `<div class="unified-filters" data-filter-panel="${key}"><div class="filter-bar">${searchHtml||'<span class="filter-bar-label">Настройки выборки</span>'}<button class="ghost filter-toggle" data-act="toggleFilters" data-id="${key}" aria-expanded="${open}" aria-controls="filters-${key}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="#e7efe2"/><circle cx="16" cy="12" r="2" fill="#e7efe2"/><circle cx="10" cy="17" r="2" fill="#e7efe2"/></svg> Фильтры<span class="filter-count"></span><span class="filter-chevron" aria-hidden="true">⌄</span></button>${reset?`<button class="ghost filter-reset" data-act="${reset}" title="Сбросить фильтры" aria-label="Сбросить фильтры">↻</button>`:''}</div><div class="filter-options filters" id="filters-${key}" ${open?'':'hidden'}><div class="filter-fields">${fields}</div><div class="filter-footer">${reset?`<button class="ghost filter-inline-reset" data-act="${reset}">Сбросить</button>`:''}<button class="filter-apply" data-act="toggleFilters" data-id="${key}">Готово <span aria-hidden="true">✓</span></button></div></div><div class="filter-chips"></div>${sortHtml?`<div class="filter-sort"><span>Список клиентов</span>${sortHtml}</div>`:''}</div>`;
}
function selectFilter(id,caption,items,value){
 return `<label class="filter">${caption}<select id="${id}">${optionList(items,value)}</select></label>`;
}
function monthFilter(id,caption,dates,selected){
 const months=new Set(dates.filter(Boolean).map(date=>date.slice(0,7)));
 if(selected)months.add(selected);
 const items=[['','Все месяцы'],...[...months].sort().reverse().map(month=>[month,monthName(month)])];
 return selectFilter(id,caption,items,selected);
}
const usersFilter=()=>[['','Все сотрудники'],...S.users.map(u=>[u.id,u.name])];
function range(mode,date){
 if(mode==='month'){const start=date.slice(0,7)+'-01';return {start,end:shiftMonth(start,1),label:monthName(start)}}
 const start=shiftDays(date,-((new Date(date).getUTCDay()+6)%7)),end=shiftDays(start,7);
 return {start,end,label:dt(start)+' — '+dt(shiftDays(end,-1))};
}
function stage(c){return c.label?`<span class="pill stage-${esc(c.label)}">${esc(S.clientLabels[c.label])}</span>`:'<span class="muted">—</span>'}
const metricIcons={
 lime:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 mint:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 9h18M15 15h3"/>',
 sand:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 rose:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16h.01"/>',
 slate:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5"/>'
};
function statsCards(values){
 return `<div class="stats">${values.map(([label,value,tone,raw,money],i)=>{const palette=tone||['lime','mint','sand','slate'][i%4];return `<div class="card" data-tone="${palette}"><div class="metric-heading"><small>${esc(label)}</small><span class="metric-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${metricIcons[palette]||metricIcons.slate}</svg></span></div><strong${Number.isSafeInteger(raw)?` data-metric-key="${esc(label)}" data-metric-value="${raw}" data-metric-money="${money?'1':'0'}" aria-label="${esc(value)}"`:''}>${esc(value)}</strong></div>`}).join('')}</div>`;
}
function animateMetricNumbers(previous){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const start=performance.now(),items=[...root.querySelectorAll('[data-metric-value]')].map(el=>({el,from:previous.get(el.dataset.metricKey)??0,to:Number(el.dataset.metricValue),money:el.dataset.metricMoney==='1',final:el.textContent}));
 if(!items.length)return;
 const numberFormat=new Intl.NumberFormat('ru-RU');
 function frame(now){
  const progress=Math.min(1,(now-start)/650),ease=1-Math.pow(1-progress,3);
  for(const item of items){if(!item.el.isConnected)continue;const n=Math.round(item.from+(item.to-item.from)*ease);item.el.textContent=progress===1?item.final:item.money?rub(n):numberFormat.format(n)}
  if(progress<1&&items.some(x=>x.el.isConnected))requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
const metricTones={
 allSigned:'lime',signed:'lime',contractCount:'lime',averageDeal:'lime',
 allReceived:'mint',received:'mint',paymentCount:'mint',averagePayment:'mint',averageClient:'mint',
 allBalance:'sand',balance:'sand',undated:'sand',scheduled:'sand',averageDebt:'sand',
 newClients:'slate',activeClients:'slate'
};
function periodValues(mode,date,owner=''){
 const {start,end,label}=range(mode,date);
 const plan=S.plans.find(p=>p.period===mode&&p.starts===start);
 return {start,end,label,plan,...financePeriod(financeScope(S,owner),start,end)};
}
function planProgress({plan,received,clients}){
 if(!plan)return none('План на этот период ещё не задан');
 const items=[['Поступления',received,plan.cents,rub],['Новые Клиенты',clients,plan.clients,String]];
 return `<div class="plan-grid">${items.map(([label,actual,target,format])=>`<div class="plan-item"><div class="line"><b>${label}</b><span>${target?Math.floor(actual/target*100)+'%':'Цель не задана'}</span></div><p>${format(actual)} из ${format(target)}</p><progress aria-label="${label}" value="${Math.min(actual,target)}" max="${target||1}"></progress></div>`).join('')}</div>`;
}
function reports(){
 const data=periodValues(reportMode,reportDate||S.date,reportOwner),team=reportOwner?periodValues(reportMode,reportDate||S.date):data;
 const controls=`<div class="period-toolbar"><div class="segmented" aria-label="Период отчёта">${[['week','Неделя'],['month','Месяц']].map(([key,title])=>button(title,'reportMode',key,key===reportMode?'active':'ghost')).join('')}</div><div class="pager">${button('←','reportShift',-1)}<b>${esc(data.label)}</b>${button('→','reportShift',1)}${button('Сегодня','reportToday')}</div></div>`;
 return `<section class="period-panel">${controls}${filterPanel('reports','',`${selectFilter('reportOwner','Ответственный',usersFilter(),reportOwner)}<label class="filter">Дата внутри периода<input id="reportDate" type="date" value="${esc(reportDate||S.date)}"></label>`,'','clearReports')}${statsCards([['Новые Клиенты',data.clients],['Сумма договоров за период',rub(data.agreed)],['Фактически поступило',rub(data.received)],['Текущий долг по договорам периода',rub(data.balance)]])}<p class="muted report-note">По взносам со сроком в этом периоде: ${rub(data.scheduled)}. Даты договора и оплаты учитываются отдельно.</p></section>`
 +`<section><div class="line"><h2>План команды</h2>${can('admin','lead')?button(data.plan?'Изменить план':'Поставить план','plan','','primary'):''}</div>${reportOwner?'<p class="muted report-note">Общий план и выполнение по всей команде.</p>':''}${planProgress(team)}</section>`;
}
function financeAction(title,desc,act,id='',primary=false){
 return '<button type="button" class="finance-action '+(primary?'finance-action-primary':'')+'" data-act="'+act+'" data-id="'+esc(id)+'"><span><b>'+esc(title)+'</b><small>'+esc(desc)+'</small></span><span class="finance-arrow" aria-hidden="true">›</span></button>';
}
function financeInputPanel(){
 const M=S.management,month=(homeDate||S.date).slice(0,7),start=month+'-01',end=shiftMonth(start,1),E=overviewEconomics(S,{start,end}),P=productEconomics(S,start,end).totals;
 const pending=M.obligations.filter(o=>!o.settled&&o.due<=S.date);
 const checks=[
  {ok:M.cash?.as_of===S.date,name:'Остаток денег',note:M.cash?.as_of===S.date?'Подтверждён сегодня':'Укажите остаток на сегодня',act:'mgCashBalance',id:'',verb:'Указать'},
  {ok:E.expenseCount>0,name:'Расходы',note:E.expenseCount?'Внесено '+E.expenseCount+' записей; проверьте полноту':'Нет записей за месяц',act:'overviewFinanceTab',id:'expenses',verb:'Проверить'},
  {ok:E.missingPayroll===0,name:'ФОТ',note:E.missingPayroll===null?'Период ещё не наступил':'Без расчёта: '+E.missingPayroll,act:'overviewFinanceTab',id:'payroll',verb:'Открыть ФОТ'},
  {ok:P.known===P.count,name:'Себестоимость',note:P.count?'Заполнено '+P.known+' из '+P.count+' договоров':'Нет договоров за месяц',act:'overviewFinanceTab',id:'products',verb:'Настроить'},
  {ok:pending.length===0,name:'Обязательства',note:pending.length?'К оплате сегодня или раньше: '+pending.length:'Нет просроченных и сегодняшних обязательств',act:'overviewFinanceTab',id:'cash',verb:'К графику'}
 ];
 const attention=checks.filter(x=>!x.ok),checked=checks.filter(x=>x.ok);
 const line=x=>'<div class="finance-check"><div><b>'+esc(x.name)+'</b><small>'+esc(x.note)+'</small></div>'+button(x.verb,x.act,x.id,'ghost')+'</div>';
 return '<section class="finance-workspace"><div class="finance-heading"><div><h2>Финансовый учёт</h2><p>Внесите факт — показатели пересчитаются автоматически.</p></div><span class="finance-period-label">'+esc(monthName(month))+'</span></div>'+
 '<div class="finance-action-grid">'+financeAction('+ Расход','Уже оплачено','mgExpense','',true)+financeAction('Остаток денег','Сколько на счетах и в кассе','mgCashBalance')+financeAction('+ Обязательство','Что предстоит оплатить','mgCashObligation')+financeAction('Регулярный расход','Настроить ежемесячный платёж','mgRecurring')+'</div>'+
 '<div class="finance-attention"><div class="finance-heading"><h3>Требует внимания</h3><span class="finance-count">'+attention.length+'</span></div>'+
 (attention.length?attention.map(line).join(''):'<p class="finance-empty">Нет выявленных пробелов по этим проверкам.</p>')+
 (checked.length?'<details class="finance-details"><summary>Остальные проверки ('+checked.length+')</summary>'+checked.map(line).join('')+'</details>':'')+
 '<small class="finance-hint">Проверки не гарантируют полноту всех расходов и начислений.</small></div>'+
 '<div class="finance-shortcuts">'+financeAction('График расходов','План и подтверждение оплат','overviewFinanceTab','cash')+financeAction('Чистая прибыль','Приход, расход и ФОТ','overviewFinanceTab','profit')+financeAction('Премии','ЧП, продажи и юридические дела','overviewFinanceTab','premiums')+financeAction('ФОТ','Начисления и выплаты','overviewFinanceTab','payroll')+financeAction('Маржа услуг','Виды услуг и себестоимость','overviewFinanceTab','products')+'</div></section>';
}
function recurringPanel(){
 const M=S.management,month=S.date.slice(0,7);
 return sect('Регулярные расходы',button('+ Регулярный расход','mgRecurring','','primary')+
 table(['Название','Сумма','День месяца','Начало','Окончание','Действие'],(M.recurring||[]).map(t=>[esc(t.title),rub(t.cents),t.day_of_month,esc(t.starts),esc(t.ends||'Без срока'),!t.ends||t.ends>month?button('Остановить','mgRecurringStop',t.id):'—']))+
 '<p class="report-note">Обязательства создаются автоматически на текущий и следующий месяц. Если день отсутствует в коротком месяце, используется последний день. Остановка сохраняет текущий месяц и оплаченные записи.</p>');
}
function overviewEconomicsPanel(selected,owner){
 if(!can('admin','lead')||!S.management)return '';
 const E=overviewEconomics(S,selected,owner),money=n=>n===null?'Нет данных':rub(n),pct=n=>n===null?'—':n.toLocaleString('ru-RU',{maximumFractionDigits:1})+'%';
 const end=selected?.end||shiftDays(S.date,1),start=selected?.start||'0001-01-01',P=productEconomics(financeScope(S,owner),start,end).totals;
 const L=!owner&&(!selected||selected.start<=S.date&&S.date<selected.end)?liquidityMetrics(S):null;
 const cards=[
  ...(owner?[]:E.monthly?[
   ['Расчётная чистая прибыль*',money(E.profit),E.profit<0?'rose':'mint'],
   ['Рентабельность продаж*',pct(E.profitMargin),'lime'],
   ['Рентабельность затрат*',pct(E.returnOnCosts),'sand']
  ]:[['Денежный результат*',money(E.cashResult),E.cashResult<0?'rose':'mint']]),
  ['LTV · фактические оплаты',money(E.ltv),'mint'],['Средний чек договора',money(E.averageDeal),'lime'],
  ['Собираемость договоров',pct(E.collection),'sand'],['Повторные договоры · клиенты',pct(E.repeatRate),'slate'],
  ['Маржа услуг · известные затраты',P.known?money(P.margin):'Нет данных','mint'],['Маржинальность услуг',P.coveredRevenue?pct(P.margin/P.coveredRevenue*100):'—','lime'],
  ...(L?[['Прогноз остатка · 30 дней',money(L.forecastEnd),'sand'],['Покрытие обязательств деньгами',L.coverage===null?'—':pct(L.coverage*100),'slate']]:[])
 ];
 const basis=owner?'Показатели по текущему ответственному. Прибыль всей компании не распределяется по сотрудникам.':'* Управленческая оценка по внесённым данным: не бухгалтерская чистая прибыль. Налоги, взносы, себестоимость и другие затраты учитываются только при внесении в расходы; расчётная себестоимость услуг отдельно не вычитается, чтобы не задвоить расходы.';
 const detail=owner?'':table(['Основание расчёта','Сумма'],[
  ['Фактические поступления за период',rub(E.received)],
  ['Учтённые прочие расходы',rub(E.expenses)],
  ['Возвраты клиентам',rub(E.refunds||0)],
  ...(E.monthly?[['Начисленный ФОТ до удержаний',rub(E.payroll)],['Расчётная чистая прибыль*',rub(E.profit)]]:[['Фактически выплаченный ФОТ',rub(E.paidPayroll)],['Денежный результат*',rub(E.cashResult)]]),
  ...(E.excludedPayrollExpenses?[['Записи расходов с категорией ФОТ / зарплата исключены как возможные дубли',rub(E.excludedPayrollExpenses)]]:[])
 ]);
 return (owner?'':financeInputPanel())+sect('Финансовая аналитика',statsCards(cards)+(owner?'':'<p class="finance-hint">Прибыль — оценка по внесённым данным. '+(E.monthly?'ФОТ за полный месяц; без расчёта: '+E.missingPayroll+'.':'Показан денежный результат.')+'</p>')+'<details class="finance-details finance-method"><summary>Как рассчитаны показатели</summary>'+detail+
  '<p class="report-note">'+esc(basis)+(E.monthly?' ФОТ за полный месяц, в том числе предварительные начисления. Без расчёта ФОТ: '+E.missingPayroll+' учётных записей. Записей прочих расходов: '+E.expenseCount+'.':owner?'':' Для недели и всего времени показан денежный результат, без распределения месячных окладов.')+'</p>'+
  '<p class="report-note">LTV — накопленные оплаты на одного платившего клиента (до конца выбранного периода или на сегодня, если период не завершён); клиентов: '+E.customerCount+'. Это историческое значение, не прогноз. Собираемость — оплаты по договорам выбранного периода до его окончания / сумма этих договоров. Повторные продажи — доля клиентов с двумя и более договорами за всю историю до этой даты. Маржа услуг по текущим суммам договоров: себестоимость известна для '+P.known+' из '+P.count+' договоров; без окладов и премий. Ликвидность — прогноз на сегодня, а не исторический остаток.</p></details>'+
  (owner?'':'<div class="actions">'+button('ФОТ','overviewFinanceTab','payroll')+button('Расходы','overviewFinanceTab','expenses')+button('Маржа услуг','overviewFinanceTab','products')+button('Ликвидность','overviewFinanceTab','liquidity')+'</div>'));
}
function overviewContent(){
 const config=S.overview||defaultOverview,period=homePeriod||config.period,scope=homeScope||(can('admin','lead')?'all':config.scope);
 const owner=scope==='mine'?S.me.id:scope.startsWith('employee:')?Number(scope.slice(9)):'';
 const scoped=financeScope(S,owner);
 const selected=period==='all'?null:range(period,homeDate||S.date);
 const values=overviewNumbers(scoped,selected);
 const countKeys=['newClients','activeClients','contractCount','paymentCount'];
 const cards=config.metrics.filter(item=>item.shown).map(({key})=>{
  const value=values[key];
  const tone=key==='overdue'?(value>0?'rose':'slate'):metricTones[key];
  return [metricLabels[key],value===null?'—':countKeys.includes(key)?value:rub(value),tone,value,!countKeys.includes(key)];
 });
 const monthlyRange=range('month',homeDate||S.date);
 const monthlyFact=financePeriod(S,monthlyRange.start,monthlyRange.end).received;
 cards.unshift(['Факт поступлений компании за месяц · '+monthlyRange.label,rub(monthlyFact),'mint',monthlyFact,true]);
 const panels={
  economics:()=>overviewEconomicsPanel(selected,owner),
  manager:()=>can('admin','lead')?sect('Контроль руководителя',managerControl(owner)):'',
  plan:()=>sect(period==='week'?'План команды на неделю':'План команды на месяц',
    (owner?'<p class="report-note">Общий план и выполнение всей команды</p>':'')+planProgress(periodValues(period==='week'?'week':'month',period==='all'?S.date:homeDate||S.date))+button('Открыть отчёты','nav','reports','link')),
  chart:()=>sect('Динамика платежей',chart(scoped)),
  trend:()=>sect('График поступлений',incomeTrend(scoped,selected)),
  structure:()=>sect('Структура оплат',paymentStructure(scoped)),
  team:()=>sect('Поступления по сотрудникам',teamIncome(scoped,selected)),
  calendar:()=>sect('Финансовый календарь',financeCalendar(scoped)),
  forecast:()=>sect('Прогноз поступлений',forecastPanel(scoped)),
  alerts:()=>sect('Требуют внимания',visibleNotices().filter(a=>!owner||a.owner===owner).slice(0,6).map(reminderRow).join('')||none('Напоминаний по платежам нет')),
  tasks:()=>taskSection(owner&&owner!==S.me.id?'Открытые задачи · '+uname(owner):'Мои открытые задачи',S.tasks.filter(t=>!t.done&&t.owner===(owner||S.me.id)))
 };
 const toggles=(items,selected,action)=>`<div class="overview-switch" role="group" aria-label="${action==='homePeriod'?'Период':'Показатели'}" style="--segments:${Object.keys(items).length};--selected:${Object.keys(items).indexOf(selected)}"><span class="overview-slider" aria-hidden="true"></span>${Object.entries(items).map(([value,label])=>`<button class="${value===selected?'active':'ghost'}" aria-pressed="${value===selected}" data-act="${action}" data-id="${value}">${esc(label)}</button>`).join('')}</div>`;
 const pager=selected?`<div class="overview-date"><button class="ghost date-arrow" data-act="homeShift" data-id="-1" aria-label="Предыдущий период">‹</button><b>${esc(selected.label)}</b><button class="ghost date-arrow" data-act="homeShift" data-id="1" aria-label="Следующий период">›</button>${button('Сегодня','homeToday','','ghost')}</div>`:'';
 return `<section class="period-panel overview-toolbar compact-overview-toolbar"><div class="overview-control"><small>Период</small>${toggles(overviewPeriods,period,'homePeriod')}</div><div class="overview-control"><small>Показатели</small><select id="homeEmployee" aria-label="Выбрать сотрудника">${optionList([['all','Вся команда'],['mine','Мои клиенты'],...S.users.filter(u=>u.id!==S.me.id&&(u.active||S.clients.some(c=>c.owner===u.id))).map(u=>['employee:'+u.id,u.name])],scope)}</select></div>${pager}</section>`

 + (cards.length?statsCards(cards).replace('class="stats"','class="stats balanced-overview" data-count="'+cards.length+'"'):'') + config.panels.filter(item=>item.shown).map(item=>panels[item.key]()).join('');
}
function expectedDate(d){return d.promise||d.due}
function forecastPanel(source){
 const open=source.dues.filter(d=>d.balance>0),future=days=>sum(open.filter(d=>expectedDate(d)>=S.date&&expectedDate(d)<shiftDays(S.date,days)),'balance');
 const seven=future(7),thirty=future(30),late=sum(open.filter(d=>d.due&&d.due<S.date),'balance');
 return statsCards([['Ближайшие 7 дней',rub(seven),'lime'],['Ближайшие 30 дней',rub(thirty),'mint'],['Просрочено по графику',rub(late),'rose']])+'<p class="report-note">Ожидаемые остатки по графику с учётом даты следующего платежа. Это не гарантия поступления. Просрочка показана отдельно и может пересекаться с прогнозом.</p>';
}
function financeCalendar(source){
 const month=(calendarMonth||S.date).slice(0,7),start=month+'-01',end=shiftMonth(start,1),days=Math.round((Date.parse(end)-Date.parse(start))/86400000),offset=(new Date(start).getUTCDay()+6)%7;
 const selected=calendarDay?.startsWith(month)?calendarDay:(S.date.startsWith(month)?S.date:start);
 const open=source.dues.filter(d=>d.balance>0&&expectedDate(d)?.startsWith(month)),byDay=new Map();
 for(const d of open){const date=expectedDate(d);if(!byDay.has(date))byDay.set(date,[]);byDay.get(date).push(d)}
 const cells=Array.from({length:days},(_,i)=>{const date=shiftDays(start,i),rows=byDay.get(date)||[],value=sum(rows,'balance');return `<button class="calendar-cell ${value?'has-money':''} ${date<S.date&&value?'calendar-late':''}" data-act="calendarDay" data-date="${date}" aria-pressed="${date===selected}" aria-label="${dt(date)}, ${rub(value)}"><b>${i+1}</b>${value?`<small>${esc(new Intl.NumberFormat('ru-RU',{notation:'compact',maximumFractionDigits:1}).format(value/100))} ₽</small>`:''}</button>`}).join('');
 return `<div class="calendar-tools"><button class="ghost" data-act="calendarShift" data-id="-1" aria-label="Предыдущий месяц">←</button><b>${esc(monthName(month))}</b><button class="ghost" data-act="calendarShift" data-id="1" aria-label="Следующий месяц">→</button>${button('Сегодня','calendarToday')}</div><div class="calendar-grid">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat(offset)}${cells}</div><div class="calendar-detail"><div class="line"><b>${dt(selected)} · ожидается</b><strong>${rub(sum(byDay.get(selected)||[],'balance'))}</strong></div>${(byDay.get(selected)||[]).map(d=>`<div class="calendar-client"><div>${link(d.client)}<small>${esc(uname(d.owner))}</small></div><b>${rub(d.balance)}</b>${can('admin','lead','finance')?button('Оплата','payment',d.id):''}</div>`).join('')||none('На этот день платежей нет')}</div>`;
}
function plannerContent(){
 const month=(plannerMonth||S.date).slice(0,7),start=month+'-01',end=shiftMonth(start,1),days=Math.round((Date.parse(end)-Date.parse(start))/86400000),offset=(new Date(start).getUTCDay()+6)%7;
 const selected=plannerDay?.startsWith(month)?plannerDay:S.date.startsWith(month)?S.date:start;
 const owner=plannerOwner?Number(plannerOwner):0,match=o=>!owner||o===owner;
 const tasks=plannerKind==='payments'?[]:S.tasks.filter(t=>match(t.owner)&&t.due?.startsWith(month));
 const payments=plannerKind==='tasks'?[]:S.dues.filter(d=>match(d.owner)&&d.balance>0&&expectedDate(d)?.startsWith(month));
 const daily=new Map();
 function add(date,type,item){if(!daily.has(date))daily.set(date,{tasks:[],payments:[]});daily.get(date)[type].push(item)}
 tasks.forEach(t=>add(t.due,'tasks',t));payments.forEach(d=>add(expectedDate(d),'payments',d));
 const dayRows=daily.get(selected)||{tasks:[],payments:[]};
 const cells=Array.from({length:days},(_,i)=>{const date=shiftDays(start,i),day=daily.get(date)||{tasks:[],payments:[]},open=day.tasks.filter(t=>!t.done).length,done=day.tasks.length-open;
 return `<button class="calendar-cell planner-cell ${date===S.date?'planner-today':''}" data-act="plannerDay" data-date="${date}" aria-pressed="${date===selected}" aria-label="${dt(date)}, задач ${day.tasks.length}, платежей ${day.payments.length}"><b>${i+1}</b><div class="planner-marks">${open?`<span class="planner-mark ${date<S.date?'planner-overdue':'planner-open'}">Задачи ${open}</span>`:''}${done?`<span class="planner-mark planner-done">Готово ${done}</span>`:''}${day.payments.length?`<span class="planner-mark planner-money">Оплаты ${day.payments.length}</span>`:''}</div></button>`}).join('');
 return `<section class="planner-panel"><div class="planner-toolbar"><div class="calendar-tools"><button class="ghost" data-act="plannerShift" data-id="-1" aria-label="Предыдущий месяц">‹</button><b>${esc(monthName(month))}</b><button class="ghost" data-act="plannerShift" data-id="1" aria-label="Следующий месяц">›</button>${button('Сегодня','plannerToday')}</div><div class="planner-filters">${selectFilter('plannerOwner','Сотрудник',usersFilter(),plannerOwner)}${selectFilter('plannerKind','События',[['all','Все события'],['tasks','Задачи'],['payments','Платежи']],plannerKind)}</div></div><div class="planner-layout"><div class="calendar-grid planner-grid">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat(offset)}${cells}</div><div class="planner-detail"><div class="line"><h2>${dt(selected)}</h2><span class="task-count">${dayRows.tasks.length+dayRows.payments.length} событий</span></div><div class="planner-add">${button('+ Планинг','plannerInternal','','primary')}${S.clients.length?button('+ Задача клиенту','plannerClient'):''}</div><p class="report-note">Время указано по Москве.</p><h3>Задачи и планинг</h3>${dayRows.tasks.sort((a,b)=>(a.scheduled_time||'99:99').localeCompare(b.scheduled_time||'99:99')).map(t=>`<div class="planner-event"><div><small>${esc(t.scheduled_time||'Без времени')} · ${esc(uname(t.owner))}</small><b>${esc(journalText(t.title))}</b>${t.client?link(t.client):'<small>Внутренний план</small>'}<span class="task-status ${t.done?'task-done':t.due<S.date?'task-late':'task-open'}">${t.done?'Выполнена':t.due<S.date?'Просрочена':'В работе'}</span></div><div class="planner-event-actions">${!t.done&&(t.owner===S.me.id||can('admin','lead'))?(t.trigger_key?.startsWith('manager:')?button('Проверить','reviewDebt',t.inst):button('Готово','done',t.id)):''}${can('admin','lead')&&t.inst===null?button('Изменить','editTask',t.id):''}</div></div>`).join('')||none('На этот день задач нет')}<h3>Ожидаемые платежи</h3>${dayRows.payments.map(d=>`<div class="planner-event"><div>${link(d.client)}<small>${esc(uname(d.owner))}</small><b>${rub(d.balance)}</b></div>${governance()?button('Оплата','payment',d.id):''}</div>`).join('')||none('На этот день платежей нет')}</div></div></section>`;
}
function quickSearch(){
 if(!S||modal.open)return;
 const dialog=document.createElement('dialog');dialog.className='quick-search';dialog.innerHTML='<div class="quick-head"><h2>Быстрый поиск</h2><button class="ghost quick-close" aria-label="Закрыть">×</button></div><input class="quick-input" type="search" placeholder="Имя, телефон, ссылка или раздел" autocomplete="off"><div class="quick-results"></div><small>Enter — открыть первый результат · Esc — закрыть</small>';
 document.body.append(dialog);const input=dialog.querySelector('input'),results=dialog.querySelector('.quick-results');
 function render(){const q=normalizeClientSearch(input.value),digits=q.replace(/\D/g,'');const clients=q?uniqueClientRecords(S.clients).filter(c=>normalizeClientSearch([c.name,contactText(c),...(c.links||[])].join(' ')).includes(q)||(digits.length>=3&&contactText(c).replace(/\D/g,'').includes(digits))).slice(0,12):[];const pages=Object.entries(tabs).filter(([k,v])=>(!['audit','management'].includes(k)||can('admin','lead'))&&(!q||normalizeClientSearch(v).includes(q)));results.innerHTML=clients.map(c=>`<button class="ghost" data-destination="client/${c.id}"><b>${esc(c.name)}</b><small>${esc(uname(c.owner))}</small></button>`).join('')+pages.map(([k,v])=>`<button class="ghost" data-destination="${k}">${esc(v)}</button>`).join('')||none('Ничего не найдено')}
 const go=b=>{if(!b)return;activeContract=0;dialog.close();location.hash=b.dataset.destination};
 input.oninput=render;dialog.onclick=e=>{if(e.target.closest('.quick-close')||e.target===dialog)dialog.close();else go(e.target.closest('[data-destination]'))};
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go(results.querySelector('button'))}if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus()}};
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});render();dialog.showModal();input.focus();
}
function incomeTrend(source,period){
 const end=period?.end||shiftDays(S.date,1),start=period?.start||source.payments.map(p=>p.paid).sort()[0]||S.date;
 const days=Math.max(1,Math.round((Date.parse(end)-Date.parse(start))/86400000)),count=Math.min(12,days),rows=Array.from({length:count},(_,i)=>{
 const from=shiftDays(start,Math.floor(i*days/count)),to=shiftDays(start,Math.floor((i+1)*days/count));
 return {from,to,cents:sum(source.payments.filter(p=>p.paid>=from&&p.paid<to),'cents')};
 });
 const max=Math.max(1,...rows.map(r=>r.cents)),pts=rows.map((r,i)=>[24+i*552/Math.max(1,count-1),142-r.cents/max*118]);
 const path=pts.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' ');
 return `<div class="analytics-trend"><div class="analytics-total">${rub(sum(rows,'cents'))}</div><p class="analytics-detail" aria-live="polite">Поступления за выбранный период</p><svg viewBox="0 0 600 166" role="img" aria-label="Динамика фактических поступлений"><defs><linearGradient id="svoya-income-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#acd5bd" stop-opacity=".85"/><stop offset="1" stop-color="#acd5bd" stop-opacity=".08"/></linearGradient></defs>${[24,63,103,142].map(y=>`<path d="M24 ${y}H576" stroke="#dce6d7" stroke-dasharray="4 5"/>`).join('')}<path class="analytics-area" d="${path} L${pts.at(-1)[0]} 142 L24 142 Z" fill="url(#svoya-income-fill)"/><path class="analytics-line" pathLength="1" d="${path}" fill="none" stroke="#387b58" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="5" fill="#387b58" stroke="#fff" stroke-width="2"><title>${dt(rows[i].from)}: ${rub(rows[i].cents)}</title></circle>`).join('')}</svg><div class="analytics-points">${rows.map((r,i)=>`<button class="ghost" data-act="trendPoint" data-title="${esc(dt(r.from)+' — '+dt(shiftDays(r.to,-1))+' · '+rub(r.cents))}">${esc(dt(r.from).slice(0,5))}</button>`).join('')}</div></div>`;
}
function paymentStructure(source){
 const total=sum(source.dues,'cents'),paid=sum(source.dues,'cents')-sum(source.dues,'balance'),late=sum(source.dues.filter(d=>d.due&&d.due<S.date),'balance'),pending=total-paid-late;
 const parts=[['Оплачено',paid,'#387b58'],['Ожидается',pending,'#e9d4a3'],['Просрочено',late,'#d7a598']];let offset=0;
 const point=a=>[70+52*Math.cos(a),70+52*Math.sin(a)].map(n=>n.toFixed(5)).join(' ');
 const arcs=parts.map(([label,value,color])=>{
  const fraction=total>0?Math.max(0,Math.min(1,value/total)):0;
  const start=-Math.PI/2+offset*2*Math.PI;offset+=fraction;
  if(!fraction)return '';
  const end=start+fraction*2*Math.PI;
  const shape=fraction>=.999999999?`<circle cx="70" cy="70" r="52" stroke="${color}" stroke-width="15" fill="none"/>`:`<path d="M${point(start)} A52 52 0 ${fraction>.5?1:0} 1 ${point(end)}" stroke="${color}" stroke-width="15" fill="none"/>`;
  return `<g class="analytics-arc">${shape}<title>${label}: ${rub(value)}</title></g>`;
 }).join('');
 return `<div class="analytics-structure"><svg viewBox="0 0 140 140" role="img" aria-label="Структура оплат по всем договорам"><circle cx="70" cy="70" r="52" stroke="#e5ebe0" stroke-width="15" fill="none"/>${arcs}<text x="70" y="69" text-anchor="middle" font-size="24" font-weight="750" fill="#101010">${total?Math.round(paid/total*100):0}%</text><text x="70" y="85" text-anchor="middle" font-size="10" fill="#101010">Оплачено</text></svg><div>${parts.map(([label,value,color])=>`<div class="analytics-legend"><span><i style="background:${color}"></i>${label}</span><b>${rub(value)}</b></div>`).join('')}<small>По всем договорам выбранных клиентов</small></div></div>`;
}
function teamIncome(source,period){
 const rows=S.users.map(u=>({name:u.name,value:sum(financeScope(source,u.id).payments.filter(p=>!period||p.paid>=period.start&&p.paid<period.end),'cents')})).filter(r=>r.value>0).sort((a,b)=>b.value-a.value);
 const max=Math.max(1,...rows.map(r=>r.value));
 return rows.length?`<div class="analytics-team">${rows.map((r,i)=>`<div class="analytics-person" style="--i:${Math.min(i,8)}"><div><span>${esc(r.name)}</span><b>${rub(r.value)}</b></div><div class="analytics-track"><i style="width:${r.value/max*100}%"></i></div></div>`).join('')}<small>Суммы по ответственным за клиентов, не индивидуальные планы.</small></div>`:none('Нет поступлений за период');
}
function chart(source){
 const rows=Array.from({length:6},(_,index)=>{
  const date=shiftMonth(homeDate||S.date,index-5),month=date.slice(0,7);
  return {
   month,title:monthName(month),
   label:new Intl.DateTimeFormat('ru-RU',{month:'short',timeZone:'UTC'}).format(new Date(date)),
   planned:sum(source.dues.filter(x=>x.due?.startsWith(month)),'cents'),
   actual:sum(source.payments.filter(x=>x.paid.startsWith(month)),'cents')
  };
 });
 const selected=rows.find(row=>row.month===chartMonth)||rows[rows.length-1];
 const max=Math.max(1,...rows.flatMap(row=>[row.planned,row.actual]));
 const bar=(kind,x,amount)=>{
  const height=Math.max(2,amount/max*100);
  return `<rect x="${x}" y="${100-height}" width="19" height="${height}" rx="3" ry="3" class="chart-bar chart-${kind}${amount?'':' chart-zero'}"/>`;
 };
 return `<div class="payment-chart">
  <div class="chart-summary" aria-live="polite">
   <b data-chart-field="title">${esc(selected.title)}</b>
   <div><small><i class="chart-swatch chart-planned"></i>По графику</small><strong data-chart-field="planned">${rub(selected.planned)}</strong></div>
   <div><small><i class="chart-swatch chart-actual"></i>Поступило</small><strong data-chart-field="actual">${rub(selected.actual)}</strong></div>
  </div>
  <div class="chart-plot" role="group" aria-label="Платежи по месяцам">${rows.map(row=>`<button type="button" class="chart-month" data-act="chartMonth" data-id="${row.month}" data-title="${esc(row.title)}" data-planned="${rub(row.planned)}" data-actual="${rub(row.actual)}" aria-label="${esc(row.title)}, по графику ${rub(row.planned)}, поступило ${rub(row.actual)}" aria-pressed="${row===selected}">
   <span class="chart-bars" aria-hidden="true"><svg viewBox="0 0 52 100" preserveAspectRatio="none">${bar('planned',5,row.planned)}${bar('actual',28,row.actual)}</svg></span><span class="chart-month-label">${esc(row.label)}</span>
  </button>`).join('')}</div>
 </div>`;
}
function selectChartMonth(button){
 const chart=button.closest('.payment-chart');
 chartMonth=button.dataset.id;
 chart.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
 button.setAttribute('aria-pressed','true');
 for(const field of chart.querySelectorAll('[data-chart-field]')){
  field.textContent=button.dataset[field.dataset.chartField];
 }
 animateResults(chart.querySelector('.chart-summary'));
}
function visibleNotices(mine=false){
 return S.alerts.filter(alert=>!mine||alert.owner===S.me.id).sort((a,b)=>{
  const priority={today:0,upcoming:1,overdue:2,promise:3};
  return (priority[a.kind]??4)-(priority[b.kind]??4)||(a.due||'').localeCompare(b.due||'');
 });
}
function reminderRow(a){
 return `<div class="row reminder-row" data-kind="${esc(a.kind)}"><div>${link(a.client)}<small>${esc(a.title)} · ${dt(a.due)} · ${esc(uname(a.owner))}</small></div><b>${rub(a.balance)}</b></div>`;
}
function reminders(limit,mine=onlyMine){
 const rows=visibleNotices(mine);
 return rows.slice(0,limit).map(reminderRow).join('')||none('Напоминаний по платежам нет');
}
function notificationArea(){
 const upcoming=visibleNotices().filter(a=>a.kind==='upcoming'&&a.due<=shiftDays(S.date,3));
 const rows=upcoming.map(reminderRow).join('');
 return `<div class="notices"><button class="ghost notice-button" data-act="notices" aria-expanded="${noticesOpen}" aria-controls="noticePanel"><span class="notice-symbol" aria-hidden="true">🔔</span> Уведомления${upcoming.length?` <span class="notice-count">${upcoming.length}</span>`:''}</button>
 <div id="noticePanel" class="notice-panel" ${noticesOpen?'':'hidden'}><h2>Платежи в ближайшие 3 дня</h2>${rows||none('Предстоящих платежей нет')}${button('Все напоминания','nav','tasks','link')}</div></div>`;
}
function debtBadge(debt){
 return debt?.late?`<span class="debt-badge" title="Просрочено ${esc(rub(debt.late))}"><span aria-hidden="true">!</span> Просрочка</span>`:'';
}
function debtsByClient(){
 const result=new Map(),near=shiftDays(S.date,3);
 for(const d of S.dues){
  const summary=result.get(d.client)||{balance:0,late:0,soon:0,undated:0};
  summary.balance+=d.balance;
  if(!d.due)summary.undated+=d.balance;
  else if(d.due<S.date)summary.late+=d.balance;
  else if(d.due<=near)summary.soon+=d.balance;
  result.set(d.client,summary);
 }
 return result;
}
const contactText=c=>c?.links?.some(href=>href===c.contact||href===c.contact+'/')?'':c?.contact||'';
const contactIcons={
 phone:'<path d="M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2a14 14 0 0 1-7-7l2-2-2-5Z"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
 user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
 contact:'<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="9" r="2.5"/><path d="M8 16h8"/>',
 check:'<path d="m5 12 4 4L19 6"/>'
};
const contactIcon=kind=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contactIcons[kind]}</svg>`;
function phoneDisplay(value){
 const raw=String(value||'').trim();
 if(!/^[+\d\s().-]+$/.test(raw))return null;
 let digits=raw.replace(/\D/g,'');
 if(digits.length===11&&/^[78]/.test(digits))digits='7'+digits.slice(1);
 else if(digits.length===10&&!raw.startsWith('+'))digits='7'+digits;
 if(digits.length!==11||!digits.startsWith('7'))return null;
 return {text:`+7 (${digits.slice(1,4)}) ${digits.slice(4,7)}-${digits.slice(7,9)}-${digits.slice(9)}`,copy:'+'+digits};
}
function clientContact(c){
 const raw=contactText(c).trim(),phone=phoneDisplay(raw);
 return `<div class="client-contact"><div class="contact-symbol">${contactIcon(phone?'phone':'contact')}</div><div class="contact-info"><small>${phone?'Контактный номер':'Контакт'}</small><strong class="contact-number">${esc(phone?.text||raw||'Не указан')}</strong></div>${raw?`<button type="button" class="ghost contact-copy" data-act="copyContact" data-id="${c.id}" aria-label="Скопировать контакт" title="Скопировать контакт">${contactIcon('copy')}</button>`:''}</div><div class="client-responsible"><span class="responsible-symbol">${contactIcon('user')}</span><div><small>Ответственный сотрудник</small><strong>${esc(uname(c.owner))}</strong></div></div>`;
}
function clientLinkList(c){
 return (c.links||[]).map(href=>{
  const url=new URL(href);
  return `<a class="client-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(url.hostname==='amocrm.ru'||url.hostname.endsWith('.amocrm.ru')?'amoCRM':url.hostname)} ↗</a>`;
 }).join('');
}
function criticalDebts(owner=''){
 const cutoff=shiftDays(S.date,-S.settings.escalate);
 return S.dues.filter(d=>d.balance>0&&d.due&&d.due<=cutoff&&(!owner||d.owner===owner)).sort((a,b)=>a.due.localeCompare(b.due)||b.balance-a.balance);
}
function managerControl(owner=''){
 if(!can('admin','lead'))return none('Доступно руководителю и администратору');
 const rows=criticalDebts(owner),reviews=new Map((S.debtReviews||[]).map(r=>[r.inst,r]));
 const pending=rows.filter(d=>!reviews.get(d.id)||reviews.get(d.id).next_date<=S.date);
 const latest=new Map();for(const c of S.comments){if(!latest.has(c.client))latest.set(c.client,c)}
 return `<div class="manager-control"><div class="manager-kpis">${statsCards([['Критический долг',rub(sum(rows,'balance')),'rose'],['Требуют проверки',String(pending.length),'sand'],['Под контролем',String(rows.length-pending.length),'mint']])}</div>${rows.length?table(['Клиент','Ответственный','Просрочка','Остаток','Последний комментарий','Причина неоплаты','Следующее действие','Контроль'],rows.map(d=>{
 const r=reviews.get(d.id),comment=latest.get(d.client),due=!r||r.next_date<=S.date,days=Math.round((Date.parse(S.date)-Date.parse(d.due))/86400000);
 return [link(d.client),esc(uname(d.owner)),days+' дн.',rub(d.balance),comment?`<div class="manager-note" title="${esc(comment.body)}">${esc(dt(comment.at))} · ${esc(comment.body)}</div>`: 'Нет комментариев',r?`<div class="manager-note" title="${esc(r.reason)}">${esc(r.reason)}</div>`:'Не указана',r?`<div class="manager-note" title="${esc(r.next_action)}">${esc(r.next_action)}<small>${dt(r.next_date)} · ${esc(uname(r.actor))}</small></div>`:'Не назначено',`<div class="manager-review"><span class="task-status ${due?'task-late':'task-done'}">${due?'Нужна проверка':'Проверено'}</span>${button('Проверить','reviewDebt',d.id,'ghost')}</div>`]
 })):none('Критической просрочки нет')}<p class="report-note">Долг остаётся здесь до погашения или изменения договорного срока. Проверка не списывает задолженность.</p></div>`;
}
function taskTable(rows){
 return table(['Задача','Исполнитель','Срок','Статус','Действие'],rows.map(t=>{
  const tone=t.done?'done':t.due&&t.due<S.date?'late':t.due===S.date?'today':'open';
  const label={done:'Выполнена',late:'Просрочена',today:'Сегодня',open:'В работе'}[tone];
  const managerTask=t.trigger_key?.startsWith('manager:');
  const finish=!t.done&&(t.owner===S.me.id||can('admin','lead'))?(managerTask?button('Проверить','reviewDebt',t.inst,'primary task-finish'):button('Завершить','done',t.id,'primary task-finish')):'';
  const edit=can('admin','lead')&&t.inst===null?`<button class="ghost task-edit" data-act="editTask" data-id="${t.id}" aria-label="Изменить задачу" title="Изменить задачу"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15z"/></svg></button>`:'';
  return [`<div class="task-title"><b>${esc(journalText(t.title))}</b>${t.client?link(t.client):'<small>Внутренний план</small>'}</div>`,esc(uname(t.owner)),dt(t.due)+(t.scheduled_time?' · '+esc(t.scheduled_time):''),`<span class="task-status task-${tone}">${tone==='done'?'✓ ':''}${label}</span>`,`<div class="task-actions">${finish||'<span></span>'}${edit||'<span></span>'}</div>`];
 }),'Задач пока нет');
}
function taskSection(title,rows,client=null){
 const completed=rows.filter(t=>t.done).length;
 return `<section class="task-panel"><div class="task-head"><h2>${esc(title)}</h2><span class="task-count">${completed} из ${rows.length} выполнено</span>${client!==null?button('+ Задача','task',client,'primary task-add'):''}</div>${taskTable(rows)}</section>`;
}
function clientAmounts(id){
 const values=S.clientValues.find(row=>row.client===id);
 if(!values?.contract&&S.contracts.some(row=>row.client===id))return '';
 const money=cents=>cents==null?'—':rub(cents);
 const debt=values?.contract?sum(S.dues.filter(d=>d.contract===values.contract),'balance'):null;
 return `<section class="client-values"><div class="line"><h2>Договор по карточке</h2>${can('admin','lead')?button(values?.contract?'Изменить сумму и график':'Создать договор',values?.contract?'editContract':'contract',values?.contract||id):''}</div>
 <div class="value-pair"><div><small>Сумма договора</small><strong>${money(values?.agreed)}</strong></div>
 <div><small>Первый платёж${values?.paid_on?' · '+dt(values.paid_on):''}</small><strong>${values?.contract?rub(values.advance??0):money(values?.advance)}</strong></div>
 <div><small>Остаток к оплате</small><strong>${money(debt)}</strong></div></div></section>`;
}
function clientComments(id){
 const rows=S.comments.filter(c=>c.client===id);
 return sect('Комментарии',button('Добавить комментарий','comment',id)+rows.map(c=>`<div class="comment-row">
 <div class="line"><div><b>${esc(uname(c.author))}</b> · <time>${dt(c.at)}</time>${c.edited_at?` <small>изменён ${dt(c.edited_at)}</small>`:''}</div>
 ${c.author===S.me.id||can('admin','lead')?button('Изменить','editComment',c.id):''}</div><p>${esc(c.body)}</p></div>`).join(''));
}
function debtActions(d){
 const primary=d.balance?(governance()?['Оплата','payment']:['Следующий платёж','promise']):can('admin','lead')?['Изменить','editDue']:null;
 return `<div class="debt-actions">${primary?button(primary[0],primary[1],d.id,d.balance&&governance()?'primary':'ghost'):'<span class="debt-action-placeholder">—</span>'}<button class="ghost debt-more" data-act="debtMenu" data-id="${d.id}" aria-label="Дополнительные действия" aria-haspopup="dialog">•••</button></div>`;
}
function showDebtMenu(id){
 const d=S.dues.find(x=>x.id===id);if(!d||modal.open)return;
 const items=[...(d.balance?[['Следующий платёж','promise',id]]:[]),...((d.balance?governance():can('admin','lead'))?[['Изменить','editDue',id]]:[]),['Добавить комментарий','comment',d.client],['Поставить напоминание','task',d.client],['Открыть клиента','open',d.client]];
 const dialog=document.createElement('dialog');dialog.className='quick-search debt-menu';dialog.innerHTML=`<div class="quick-head"><h2>${esc(cname(d.client))}</h2><button class="ghost quick-close" aria-label="Закрыть">×</button></div><p>Остаток: <b>${rub(d.balance)}</b></p><div class="quick-results">${items.map(([label,action,key])=>`<button class="ghost" data-menu-action="${action}" data-key="${key}">${label}</button>`).join('')}</div>`;
 document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.onclick=e=>{if(e.target===dialog||e.target.closest('.quick-close')){dialog.close();return}const b=e.target.closest('[data-menu-action]');if(!b)return;const act=b.dataset.menuAction,key=Number(b.dataset.key);dialog.close();if(act==='open'){activeContract=0;location.hash='client/'+key}else openForm(act,key)};dialog.showModal();
}
function schedule(rows,compact=false){
 const cols=['Срок','По графику','Остаток','Состояние','Действие'];
 return table(compact?cols:['Клиент',...cols],rows.map(d=>{
  const data=[d.due?dt(d.due):'<span class="muted">Без срока</span>',rub(d.cents),rub(d.balance),`<span class="pill ${d.balance&&d.due&&d.due<S.date?'alert':''}">${!d.balance?'Оплачен':d.due&&d.due<S.date?'Просрочен':d.balance<d.cents?'Частично оплачен':d.due?'Ожидается':'Срок не назначен'}</span>${d.promise?`<br><small>Следующий платёж: ${dt(d.promise)}</small>`:''}`,debtActions(d)];
  return compact?data:[`${link(d.client)}`,...data];
 }));
}
function legalCase(c){
 const a=(S.legalCases||S.management?.salaryContracts||[]).find(a=>a.contract===c.id);
 const completed=a?.kind==='court'?a.result_on:a?.kind==='pretrial'?a.pretrial_on:null;
 return {a,completed:completed||null,status:completed?'done':a?.lawyer_uid?'progress':'unassigned'};
}
function legalClientStatus(id,lawyer=''){
 const contracts=S.contracts.filter(c=>c.client===id&&(!lawyer||(lawyer==='none'?!legalCase(c).a?.lawyer_uid:String(legalCase(c).a?.lawyer_uid)===lawyer))),cases=contracts.map(legalCase),done=cases.filter(x=>x.completed).length;
 return {status:!contracts.length?'none':done===contracts.length?'done':done||cases.some(x=>x.status==='progress')?'progress':'unassigned',done,count:contracts.length};
}
function legalClientLawyers(id,lawyer=''){
 const assignments=S.contracts.filter(c=>c.client===id).map(c=>legalCase(c).a?.lawyer_uid||null).filter(uid=>!lawyer||(lawyer==='none'?!uid:String(uid)===lawyer));
 if(!assignments.length)return '—';
 const names=[...new Set(assignments.filter(Boolean).map(String))].map(uid=>esc(S.users.find(u=>String(u.id)===uid)?.name||'Сотрудник не найден'));
 if(assignments.includes(null))names.push('<span class="muted">Не назначен</span>');
 return names.join('<br>');
}
function legalClientBadge(id,lawyer=''){
 const l=legalClientStatus(id,lawyer),labels={none:'—',done:'Выполнено',progress:'В процессе',unassigned:'Не выполнено'};
 return l.status==='none'?'—':'<span class="pill '+(l.status==='done'?'service-completed':l.status==='progress'?'legal-progress':'legal-pending')+'">'+labels[l.status]+'</span>'+(l.count>1?'<small class="muted" style="display:block">'+l.done+' / '+l.count+' договоров</small>':'');
}
function legalCasePanel(c){
 const {a,completed,status}=legalCase(c),kind=a?.kind==='court'?'Судебное':a?.kind==='pretrial'?'Досудебное':'Не указан';
 const pays=S.payments.filter(p=>p.contract===c.id),facts=new Map((S.management?.salaryPaymentFacts||[]).map(f=>[f.payment,f])),fee=pays.reduce((n,p)=>n+(facts.get(p.id)?.success_cents||0),0),balance=S.dues.filter(d=>d.contract===c.id).reduce((n,d)=>n+d.balance,0);
 return '<div class="legal-case-panel"><div class="line"><h3>Работа юриста</h3><span class="pill '+(completed?'service-completed':'')+'">'+(completed?'Выполнено':status==='progress'?'В процессе':'Не выполнено')+'</span></div>'+
 '<div class="legal-case-grid"><div><small>Юрист</small><b>'+esc(a?.lawyer_uid?uname(a.lawyer_uid):'Не назначен')+'</b></div><div><small>Тип дела</small><b>'+kind+'</b></div><div><small>'+'Взято в работу'+'</small><b>'+dt(a?.taken_on||a?.accepted_on)+'</b></div><div><small>Результат / завершение</small><b>'+dt(completed)+'</b></div></div>'+
 (can('admin','lead','staff')?'<div class="actions">'+(completed?'<span class="pill service-completed">✓ Юрист выполнил · '+dt(completed)+'</span>':button('Юрист выполнил','legalComplete',c.id,'primary'))+(can('admin','lead')?button('Этапы','mgLegalCase',c.id):'')+'</div>':'')+
 (can('admin','lead')?'<div class="legal-case-grid"><div><small>Исход суда</small><b>'+({won:'Победа',lost:'Проигрыш',other:'Иной результат'}[a?.court_outcome]||'Не подтверждён')+'</b></div><div><small>Оплата договора</small><b>'+(balance?'Остаток '+rub(balance):'Полностью оплачен')+'</b></div><div><small>Оплаченный гонорар успеха</small><b>'+rub(fee)+'</b></div><div><small>Дополнительная премия 10% (всего)</small><b>'+rub(a?.kind==='court'&&a?.court_outcome==='won'&&completed?Math.round(fee*.1):0)+'</b></div></div><div class="actions">'+pays.map(p=>button('Вид оплаты '+dt(p.paid)+' · '+rub(p.cents),'mgSalaryPaymentFact',p.id)).join('')+'</div>':'')+
 '<p class="report-note">Этапы относятся к выбранному договору и не закрывают задолженность клиента.</p></div>';
}
function contractsBlock(id){
 const contracts=S.contracts.filter(c=>c.client===id);
 const selected=contracts.find(c=>c.id===activeContract)||contracts[0];
 if(!selected)return sect('Договоры и график платежей',(governance()?button('+ Создать договор с графиком','contract',id):'')+none('Добавьте первый договор и график его платежей'));
 const dues=S.dues.filter(d=>d.contract===selected.id);
 const chips=contracts.map(c=>button('Договор от '+dt(c.signed_on)+' · '+rub(sum(S.dues.filter(d=>d.contract===c.id),'cents')),'showContract',c.id,c.id===selected.id?'active':'ghost')).join('');
 const total=sum(dues,'cents'),balance=sum(dues,'balance');
 return `<section class="contract-panel"><div class="line"><h2>Договоры · ${contracts.length}</h2><div class="actions">${can('admin','lead')?button('Изменить сумму и график','editContract',selected.id):''}${governance()?button('+ Взнос','addDue',selected.id):''}${can('admin')?button('Изменить дату договора','editContractDate',selected.id):''}${can('admin')?button('Удалить договор','deleteContract',selected.id,'danger-outline'):''}</div></div><div class="segmented" aria-label="Договоры Клиента">${chips}</div>${noteHTML(selected)}${selected.signed_on?`<p class="muted report-note">Дата договора ${dt(selected.signed_on)}</p>`:''}${statsCards([['Сумма договора',rub(total)],['Оплачено',rub(total-balance)],['Остаток',rub(balance)]])}${legalCasePanel(selected)}<h3 class="subheading">График платежей клиента</h3>${schedule(dues,true)}<h3 class="subheading">Поступления по договору</h3>${receipts(S.payments.filter(p=>p.contract===selected.id))}</section>`;
}
function debtContent(){
 const floor=Number(debtMin)*100,near=shiftDays(S.date,3);
 const openDues=S.dues.filter(d=>d.balance);
 const rows=openDues.filter(d=>d.balance>=floor&&(!debtOwner||String(d.owner)===debtOwner)&&(!debtMonth||d.due?.startsWith(debtMonth))&&(!debtClient||String(d.client)===debtClient)
  &&(debtKind==='late'?d.due&&d.due<S.date:debtKind==='soon'?d.due&&d.due>=S.date&&d.due<=near:debtKind==='undated'?!d.due:true));
 return `<section><h2>Непогашенные обязательства</h2>${filterPanel('debt',clientSearchControl('debtClient','Поиск клиента',debtClient),` ${selectFilter('debtOwner','Ответственный',usersFilter(),debtOwner)}
 ${monthFilter('debtMonth','Месяц платежа по графику',openDues.map(d=>d.due),debtMonth)}
 ${selectFilter('debtKind','Состояние',[['','Все открытые'],['late','Просрочено'],['soon','Сегодня и ближайшие 3 дня'],['undated','Срок не назначен']],debtKind)}
 <label class="filter">Остаток от, ₽<input type="number" min="0" step="0.01" id="debtMin" value="${esc(debtMin)}"></label>`,'','clearDebt')}
 ${statsCards([['Взносы по фильтру',rows.length],['Остаток по фильтру',rub(sum(rows,'balance'))],['Просрочено по фильтру',rub(sum(rows.filter(d=>d.due&&d.due<S.date),'balance'))],['Без срока по фильтру',rub(sum(rows.filter(d=>!d.due),'balance'))]])}${schedule(rows)}</section>`;
}
function paymentContent(){
 const owners=new Map(S.clients.map(c=>[c.id,c.owner]));
 const match=(row,date)=>(!paymentOwner||String(owners.get(row.client))===paymentOwner)
  &&(!paymentClient||String(row.client)===paymentClient)&&(!paymentMonth||date?.startsWith(paymentMonth));
 const scheduled=S.dues.filter(d=>match(d,d.due)),received=S.payments.filter(p=>match(p,p.paid));
 const dates=[...S.dues.map(d=>d.due),...S.payments.map(p=>p.paid)];
 const filters=`<section>${filterPanel('finance',clientSearchControl('paymentClient','Поиск клиента',paymentClient),`${selectFilter('paymentOwner','Ответственный',usersFilter(),paymentOwner)}${monthFilter('paymentMonth','Месяц',dates,paymentMonth)}`,'','clearPayments')}
 ${statsCards([['По графику',rub(sum(scheduled,'cents'))],['Фактически поступило',rub(sum(received,'cents'))],['Остаток по графику',rub(sum(scheduled,'balance'))]])}</section>`;
 return filters+sect('График платежей',schedule(scheduled))+sect('Фактические поступления',receipts(received));
}
function receipts(rows){
 const cols=['Дата','Клиент','Поступило','Внёс'];
 const admin=can('admin','lead');
 return table(admin?[...cols,'Действие']:cols,rows.map(p=>{
  const cells=[dt(p.paid),link(p.client),rub(p.cents),esc(uname(p.actor))];
  return admin?[...cells, '<div class="actions">'+button('Исправить оплату','editPayment',p.id)+(can('admin')?button('Удалить','deletePayment',p.id,'danger-outline'):'')+'</div>' ]:cells;
 }));
}
function journalText(body){
 for(const c of S.contracts){if(c.num&&body.includes(c.num))body=body.split('№ '+c.num).join('').split(c.num).join('')}
 body=body.replace(/Обещана оплата/g,'Следующий платёж').replace(/нарушенное обещание/g,'пропущенный следующий платёж');
 if(body.startsWith('Создан клиент «'))return 'Создан Клиент «'+body.slice('Создан клиент «'.length);
 if(body==='Импортирована карточка клиента из таблицы')return 'Импортирована карточка Клиента из таблицы';
 if(body.startsWith('План на '))return body.replace(/, клиентов (\d+)$/,', Клиентов $1');
 return body;
}
function clientTimeline(rows){return rows.length?`<div class="client-timeline">${rows.map((a,i)=>`<div class="timeline-event" style="--i:${Math.min(i,8)}"><span class="timeline-dot"></span><div><b>${esc(journalText(a.body))}</b><small>${esc(uname(a.actor))} · ${new Date(a.at.replace(' ','T')+'Z').toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})}</small></div></div>`).join('')}</div>`:none('История пока пуста')}
function journal(rows){return table(['Дата и время (МСК)','Сотрудник','Действие'],rows.map(a=>[new Date(a.at.replace(' ','T')+'Z').toLocaleString('ru-RU',{timeZone:'Europe/Moscow'}),esc(uname(a.actor)),esc(journalText(a.body))]))}
const managementTabs={summary:'Сводка',personnel:'Сотрудники',payroll:'ФОТ',motivation:'Мотивация',goals:'Развитие направления',expenses:'Расходы',profit:'Чистая прибыль',premiums:'Премии',control:'Центр внимания',kpi:'KPI',funnel:'Воронка',economics:'Экономика',products:'Маржа услуг',liquidity:'Ликвидность',cash:'Кассовый прогноз',assistant:'Своя AI'};
const managementGroups=[
 ['Финансы',['profit','premiums','expenses','payroll','motivation','products','liquidity','cash']],
 ['Команда и продажи',['personnel','kpi','funnel','economics','goals']]
];
function managementNavigation(tab){
 return '<div class="mg-navigation">'+managementGroups.map(([label,keys])=>'<div class="mg-nav-group"><small>'+esc(label)+'</small><div class="mg-nav-links">'+keys.map(k=>'<button type="button" data-act="mgTab" data-id="'+k+'" class="'+(tab===k?'active':'ghost')+'" aria-current="'+(tab===k?'page':'false')+'">'+esc(managementTabs[k])+'</button>').join('')+'</div></div>').join('')+'</div>';
}

const managementGoalKinds={manual:'Ручной показатель',receipts:'Поступления, ₽',contracts:'Новые договоры',clients:'Новые клиенты',services:'Выполненные услуги'};
function managementPeriod(){const m=managementMonth||S.date.slice(0,7);return {month:m,start:m+'-01',end:shiftMonth(m+'-01',1)}}
function payrollPaid(uid,month){return sum((S.management?.payments||[]).filter(p=>p.uid===uid&&p.month===month),'cents')}
function mgAnalyticsContent(start,end,month){
 const A=managementAnalytics(S,start,end),F=A.funnel,M=S.management,number=x=>new Intl.NumberFormat('ru-RU').format(x),value=(e,k)=>k==='receipts'?rub(e[k]):number(e[k]);
 const progress=(e,k)=>{const target=e.kpi?.[k]||0,p=target?Math.round(e[k]/target*100):null;return `<div class="mg-kpi"><b>${value(e,k)}</b><small>${target?'из '+(k==='receipts'?rub(target):number(target))+' · '+p+'%':'План не задан'}</small>${target?`<progress max="100" value="${Math.min(100,p)}"></progress>`:''}</div>`};
 if(managementTab==='kpi'){
  const prevStart=shiftMonth(start,-1),prev=managementAnalytics(S,prevStart,start),byId=new Map(prev.employees.map(e=>[e.id,e]));
  return sect('Индивидуальные KPI за месяц',table(['Сотрудник','Поступления','Договоры','Консультации','Услуги выполнены','Поступления за прошлый месяц','Действие'],A.employees.map(e=>[esc(e.name),...['receipts','contracts','consultations','services'].map(k=>progress(e,k)),byId.has(e.id)?rub(byId.get(e.id).receipts):'—',button('План','mgKpi',e.id)]))+'<p class="report-note">Консультации считаются по зафиксированной первой консультации клиента. Данные относятся к текущему ответственному; планы закрыты от сотрудников.</p>');
 }
 if(managementTab==='funnel'){
  const stages=[['Новые клиенты',F.cohort],['С первой консультацией',F.consulted],['С договором',F.signed],['С первой оплатой по заключённым договорам',F.paid],['Услуга выполнена',F.completed]];
  return sect('Воронка новых клиентов',`<div class="mg-funnel">${stages.map(([label,n],i)=>`<div><div class="line"><b>${esc(label)}</b><strong>${n}</strong></div><div class="mg-funnel-track"><span style="width:${F.cohort?n/F.cohort*100:0}%;background:${['#acd5bd','#c5db98','#e9d4a3','#b7d4be','#8fb99e'][i]}"></span></div></div>`).join('')}</div>`+statsCards([['Конверсия после консультации',F.consulted?(F.converted/F.consulted*100).toFixed(1)+'%':'Нет данных','mint'],['Договоры без отметки консультации',F.withoutConsultation,'sand']])+'<p class="report-note">Когорта: карточки, созданные в выбранном месяце. Учитываются даты до конца месяца, но не позже сегодняшнего дня. Этапы не обязательно последовательны. Пропущенные консультации не считаются проведёнными.</p>')+sect('Источники новых клиентов',table(['Источник','Клиентов'],F.sources.map(([k,n])=>[esc(k),n])))+sect('Причины отказов',table(['Причина','Клиентов'],F.refusals.map(([k,n])=>[esc(k),n])));
 }
 if(managementTab==='economics')return sect('Экономика сотрудников',table(['Сотрудник','Поступления','ФОТ до удержаний','Распределённые расходы','Расчётный вклад','Средний чек','Просрочено сейчас'],A.employees.map(e=>[esc(e.name),rub(e.receipts),e.base===null?'Не рассчитан':rub(e.base)+(e.confirmed?'':' · черновик'),rub(e.expenses),e.contribution===null?'Нет данных':rub(e.contribution),e.average===null?'—':rub(e.average),rub(e.overdue)]))+'<p class="report-note">Общие расходы распределяются пропорционально фактическим поступлениям. Нераспределённые расходы: '+rub(A.unallocated)+'. Если ФОТ не заведён, вклад не рассчитывается. Это управленческая оценка, а не бухгалтерская прибыль.</p>');
 if(managementTab==='cash'){
  const C=cashForecast(S,30,cashScenario==='expected'),worst=cashForecast(S,30,false);
  const gap=c=>!c.current?'Нет данных':c.firstGap?dt(c.firstGap.date)+' · '+rub(c.firstGap.balance):'Не выявлен';
  return sect('Прогноз на 30 дней от сегодняшней даты',`<div class="actions">${button('Указать текущий остаток','mgCashBalance','','primary')}${button('+ Плановый расход','mgCashObligation')}${button('По графику','mgScenario','expected',cashScenario==='expected'?'active':'ghost')}${button('Без поступлений','mgScenario','stress',cashScenario==='stress'?'active':'ghost')}</div>`+statsCards([['Остаток на сегодня',C.current?rub(C.opening):'Укажите остаток','lime'],['Ожидается по графику',rub(C.expected),'mint'],['Запланировано выплат',rub(C.outgoing),'sand'],['Первый дефицит',gap(C),'rose']])+'<p class="report-note">Остаток вводится вручную на сегодня. Без актуального остатка кассовый разрыв не рассчитывается. Просроченные ожидаемые поступления '+rub(C.overdue)+' и долг без даты '+rub(C.undated)+' исключены из прогноза. Невыплаченный ФОТ всех месяцев: '+rub(C.payrollRemaining)+'; плановые выплаты ФОТ в прогнозе: '+rub(C.plannedPayroll)+'. Добавьте их вручную с датами, не дублируя расходы. Стресс-сценарий: '+esc(gap(worst))+'.</p>'+table(['Дата','Ожидается по графику','Запланированные расходы','Остаток на конец дня'],C.rows.map(r=>[dt(r.date),rub(r.incoming),rub(r.outgoing),r.balance===null?'—':rub(r.balance)])))+sect('Плановые обязательства',table(['Дата','Назначение','Категория','Сумма','Статус','Действие'],M.obligations.map(o=>[dt(o.due),esc(o.title),esc(o.kind),rub(o.cents),o.settled?'Исполнено':o.due<S.date?'Просрочено':'Ожидается',o.expense_id?'Расход учтён':o.recurring_id&&o.settled?'Исполнено':(o.recurring_id?'':button('Изменить','mgCashObligation',o.id))+(!o.settled&&o.kind!=='ФОТ'?button('Учесть оплату','mgObligationPaid',o.id,'primary'):'')])) )+recurringPanel();
 }
 return sect('Центр внимания',statsCards([['Взносы требуют проверки',A.pending.length,'rose'],['Клиенты без комментария 7 дней',A.stale.length,'sand'],['Просроченные поручения',A.lateTasks.length,'rose'],['Отставание от темпа KPI',A.behind.length,'sand'],['Просроченные цели месяца',A.goals.length,'rose']])+'<p class="report-note">Долги и поручения — на сегодня. Отставание от KPI сравнивается с равномерным календарным темпом месяца. Клиенты без комментария не менее 7 дней и без будущей задачи — сигнал проверить карточку, а не оценка качества работы.</p>')+sect('Клиенты без комментария и будущей задачи',table(['Клиент','Ответственный','Дата создания'],A.stale.map(c=>[link(c.id),esc(uname(c.owner)),dt(c.created_on)])))+sect('Просроченные задачи',taskTable(A.lateTasks))+sect('Отставание от плана поступлений',table(['Сотрудник','Факт','План месяца'],A.behind.map(e=>[esc(e.name),rub(e.receipts),rub(e.kpi.receipts)])))+sect('Просроченные цели',table(['Цель','Ответственный','Срок'],A.goals.map(g=>[esc(g.title),esc(uname(g.owner)),dt(g.due)])));
}
const agentTopics={summary:'Обзор ситуации',review:'Итоги периода',receipts:'Поступления',expected:'Ожидаемые оплаты',plan:'План / факт',debt:'Дебиторка',team:'Эффективность команды',sales:'Воронка продаж',cash:'Кассовый прогноз',hr:'Кадровые сроки',planning:'План работы',goals:'Цели месяца',economics:'Экономика'};
function assistantContent(month){
 return `<section class="agent-panel"><div class="agent-heading"><div class="agent-avatar" aria-hidden="true">AI</div><div><h2>Своя AI · тестовая версия 27</h2><p>Помощник руководителя · только чтение данных</p></div></div><p class="report-note">Цифры рассчитываются CRM. Языковая модель по желанию получает только агрегированные счётчики и проценты. ФИО, суммы, документы, комментарии и текст вопроса ей не передаются. До 5 запросов модели в сутки на всю CRM.</p><div class="agent-topics">${Object.entries(agentTopics).map(([k,label])=>`<button class="${agentTopic===k?'active':'ghost'}" data-act="agentTopic" data-id="${k}" ${agentBusy?'disabled':''}>${esc(label)}</button>`).join('')}</div><div class="agent-chat" role="log" aria-live="polite">${agentHistory.length?agentHistory.map(h=>`<div class="agent-user">${esc(h.question)}<small>${esc(({today:'Сегодня',yesterday:'Вчера',tomorrow:'Завтра',week:'Эта неделя',lastWeek:'Прошлая неделя',all:'Всё время'})[h.period]||h.month)}</small></div><div class="agent-answer"><small>${esc(h.mode==='model'?'Расчёты CRM + Gemma 4 · ИИ-совет':h.mode==='fallback'?'Расчёты CRM · резервный режим':'Расчёты CRM')}</small><div class="agent-text">${esc(h.text)}</div>${h.notice?'<p class="report-note">'+esc(h.notice)+'</p>':''}${h.advice?'<div class="agent-advice"><b>Рекомендации языковой модели · проверьте перед применением</b><div class="agent-text">'+esc(h.advice)+'</div></div>':''}</div>`).join(''):'<div class="agent-answer">Выберите тему или напишите вопрос о дебиторке, KPI, продажах, ФОТ, целях, кадровых сроках или кассовом прогнозе. Можно написать коротко: «Как прошлый месяц?», «А за неделю?», «Сколько собрали?». Вопросы вне доступных данных требуют уточнения.</div>'}${agentBusy?'<div class="agent-answer" role="status">Формируется анализ…</div>':''}</div><div class="agent-compose"><label>Вопрос или тема<input id="agentQuestion" maxlength="300" placeholder="Например: кто отстаёт от плана?" ${agentBusy?'disabled':''}></label><div class="actions"><button class="primary" data-act="agentAsk" ${agentBusy?'disabled':''}>Анализ CRM</button><button class="ghost" data-act="agentModel" ${agentBusy?'disabled':''}>Анализ + ИИ-совет</button><button class="ghost" data-act="agentClear" ${agentBusy?'disabled':''}>Очистить чат</button></div><small>Период: ${esc(month)}. Enter — анализ CRM · Ctrl/⌘ + Enter — ИИ-совет. История только до обновления страницы. Агент не изменяет записи.</small></div></section>`;
}
async function askAssistant(ai){
 if(agentBusy||!can('admin','lead'))return;
 const question=$('#agentQuestion')?.value.trim()||'',last=question?agentHistory.slice().reverse().find(h=>h.topic&&h.period&&h.mode!=='error'):null,query=assistantDialogue(question,managementPeriod().month,S.date,last,agentTopic),{topic,month,period}=query,version=sessionVersion;
 if(!topic){agentHistory.push({question,month,mode:'rules',text:'Уточните, что именно нужно проверить: поступления, план / факт, итоги месяца, продажи, сотрудники или дебиторку. Например: «Как прошлый месяц?» или «Сколько собрали за неделю?».'});draw('filters');return}
 agentTopic=topic;agentBusy=true;draw('filters');
 const label=question||agentTopics[topic];
 try{
  // Fetch deterministic answer first. The optional model never blocks access to these figures.
  const result=await api('management',{op:'assistant',topic,month,period,ai:false});
  if(version!==sessionVersion||!S)return;
  const entry={...result,question:label,topic,month,period,...(query.notice?{notice:query.notice}:{} )};agentHistory.push(entry);if(agentHistory.length>12)agentHistory.shift();draw('filters');
  if(ai){
   try{const improved=await api('management',{op:'assistant',topic,month,period,ai:true});if(version===sessionVersion&&S)Object.assign(entry,improved,{question:label,topic,month,period,...(query.notice?{notice:[query.notice,improved.notice].filter(Boolean).join(' ')}:{})})}
   catch(e){if(version===sessionVersion&&S)Object.assign(entry,{mode:'fallback',notice:(e.message||'Не удалось получить ИИ-совет.')+' Расчёты CRM сохранены.'})}
  }
 }catch(e){if(version===sessionVersion&&S)agentHistory.push({question:label,month,mode:'fallback',text:e.message})}
 finally{if(version===sessionVersion&&S){agentBusy=false;draw('filters');const chat=$('.agent-chat');if(chat)chat.scrollTop=chat.scrollHeight}}
}
function salaryContractsTable(query){
 const M=S.management,assignments=new Map((M.salaryContracts||[]).map(a=>[a.contract,a])),amounts=new Map();
 for(const d of S.dues)amounts.set(d.contract,(amounts.get(d.contract)||0)+d.cents);
 const q=String(query||'').trim().toLowerCase();
 const rows=[...S.contracts].sort((a,b)=>(b.signed_on||'').localeCompare(a.signed_on||'')||b.id-a.id).filter(c=>!q||(cname(c.client)+' '+c.num).toLowerCase().includes(q));
 return table(['Клиент','Дата договора','Сумма','МП','Колл-менеджер','Юрист','Тип дела / этапы','Действие'],rows.map(c=>{
  const a=assignments.get(c.id),cl=S.clients.find(x=>x.id===c.client);
  const mp=a?.mp_uid?uname(a.mp_uid):salaryHasRole(S,cl?.owner,S.date.slice(0,7),'mp')?uname(cl.owner)+' · текущий ответственный':'Не назначен';
  return [esc(cname(c.client)),dt(c.signed_on),rub(amounts.get(c.id)||0),esc(mp),a?.call_uid?esc(uname(a.call_uid)):'Не назначен',a?.lawyer_uid?esc(uname(a.lawyer_uid)):'Не назначен',a?.kind==='court'?'Судебное · взятие '+dt(a.accepted_on)+' · результат '+dt(a.result_on):a?.kind==='pretrial'?'Досудебное · выполнение '+dt(a.pretrial_on):'Не указано',button('Настроить','mgSalaryContract',c.id)];
 }));
}
function projectBreakdownRows(p){
 if(!p.formula)return [['Фактический приход',p.receipts],['Прочие расходы',p.expense],...(p.sequence?[['Выплаты другим сотрудникам / за другие периоды',p.sequence.otherPaid],...p.sequence.stages.map(x=>['Сначала начисление: '+salarySchemes[x.scheme],x.gross])]:[['Фактические выплаты ФОТ',p.payroll]]),['Возвраты',p.refunds],['Чистая прибыль',p.profit],['Премия 20%',Math.round(Math.max(0,p.profit)*.2)]];
 const sums=new Map();for(const x of p.stages||[])sums.set(x.scheme,(sums.get(x.scheme)||0)+x.gross);
 return [...(p.actualReceipts!=null?[['Фактические поступления месяца',p.actualReceipts],...(p.creditIn?[['Перенос поступлений из предыдущих месяцев',p.creditIn]]:[]),...(p.creditOut?[['Поступления, перенесённые в другие месяцы',-p.creditOut]]:[])]:[]),[p.manualIncome?'Приход по настройке':'Приход для расчёта ЧП',p.receipts],...Array.from(sums,([k,n])=>['Начисления: '+salarySchemes[k],n]),['Оклад руководителя',p.fixed||0],...(p.otherPaid?[['Другие выбранные выплаты',p.otherPaid]]:[]),...(p.payrollAdjustment?[['Корректировка ФОТ по настройкам',p.payrollAdjustment]]:[]),['Итого ФОТ до премии руководителя',p.payroll],['Взносы от ФОТ',p.contrib],['Маркетинг',p.marketing],['Хозрасходы',p.house],['Прочие расходы',p.expense],['Возвраты',p.refunds],['Всего расходы до налога',p.totalExpense],['Прибыль до налога',p.beforeTax],['Налог по настройкам расчёта',p.tax],['Чистая прибыль',p.profit],['Премия '+(p.leaderEnabled===false?0:(p.ratePercent??20))+'%',p.premium]];
}
function projectPremiumSummary(calc,parts){
 const p=calc.projectBreakdown,head=parts.find(x=>x.scheme==='project_head'),fixed=parts.find(x=>x.scheme==='fixed_salary');
 // Use the employee's own recorded base, not the aggregate head salaries in project expenses.
 const unallocated=Math.max(0,(calc.base||0)-parts.reduce((n,x)=>n+(x.base||0),0));
 const salary=(head?.base||0)+(fixed?.base||0)+unallocated;
 const rate=p.leaderEnabled===false?0:(p.ratePercent??20),premium=head?.autoBonus??p.premium??Math.round(Math.max(0,p.profit)*rate/100);
 return [['Чистая прибыль',rub(p.profit)],['Оклад руководителя',rub(salary)],['Процент от чистой прибыли',String(rate)+'%'],['Премия ('+rub(Math.max(0,p.profit))+' × '+rate+'%)',rub(premium)],['Итого по должности руководителя',rub(salary+premium)]];
}
function payrollDetailContent(v,month,start,end){
 const {u,saved,preview,live,net}=v,scheme=v.scheme||'manual',money=n=>n==null?'—':rub(n);
 const provisional=!!(preview?.provisional&&!saved?.confirmed),shownNet=provisional?preview.gross+v.bonus-v.deduction:net;
 let calc=live||provisional||(!saved?.confirmed&&preview?.parts)?preview:null;
 if(saved?.confirmed&&saved.calculation){try{calc=JSON.parse(saved.calculation)}catch{}}
 const profile=salaryProfile(S,u.id,month),has=shownNet!=null;
 const parts=calc?.parts||(!has?[]:[{scheme,base:provisional?preview.base:v.base,autoBonus:provisional?preview.autoBonus:v.auto,gross:provisional?preview.gross:(v.base||0)+(v.auto||0)}]);
 const rule=p=>saved?.confirmed&&calc?.ruleVersion!==2?'Правила ранее подтверждённой ведомости':({mp:'50 000 ₽ + прогрессивные 10–13% с первых оплат новых договоров; удержания за возвраты',call:'1 000 / 1 500 / 2 000 ₽ за договор с первой оплатой',lawyer:'60 000 ₽ + 5% от прихода по взятым делам + 10% от оплаченного гонорара успеха',call_head:'500 ₽ за каждый заключённый договор с КЦ',project_head:'Премия от чистой прибыли по настройкам месяца (базовая ставка 20%)',fixed_salary:'Отдельный фиксированный оклад по галочке'})[p.scheme]||'Должность не назначена';
 const detailSheets=[
 {name:'Расчёт ЗП',widths:[42,45],rows:[['Сотрудник',u.name],['Месяц',month],['Статус',saved?.confirmed?'Подтверждено':'Предварительно'],['Оклад',provisional?preview.base/100:v.base==null?'':v.base/100],['Премия',provisional?preview.autoBonus/100:v.auto==null?'':v.auto/100],['Доплаты',v.bonus/100],['Удержания',v.deduction/100],['К выплате',shownNet==null?'':shownNet/100],['Выплачено',v.paid/100],['Остаток',shownNet==null?'':(shownNet-v.paid)/100],...(calc?.warnings||preview?.warnings||[]).map(w=>['Примечание',w])]},
 {name:'По должностям',widths:[30,65,18,18,18],header:0,rows:[['Должность','Правило','Оклад, ₽','Премия, ₽','Итого, ₽'],...parts.map(p=>[salarySchemes[p.scheme],rule(p),p.base==null?'':p.base/100,p.autoBonus==null?'':p.autoBonus/100,p.gross==null?'':p.gross/100])]},
 {name:'Основания премий',widths:[8,40,55,18,18,18],header:0,rows:[['№','Клиент','Должность / основание','Дата','Сумма фактических поступлений за месяц, ₽','Премия, ₽'],...(calc?.items||[]).map((x,i)=>[i+1,x.clientName||cname(S.contracts.find(c=>c.id===x.contract)?.client),(x.role?x.role+' · ':'')+x.label,x.date?dt(x.date):'За месяц',x.basis/100,x.cents/100])]},
 {name:'Выплаты',widths:[18,24,18,50],header:0,rows:[['Дата','Тип','Сумма, ₽','Комментарий'],...S.management.payments.filter(p=>p.uid===u.id&&p.month===month).map(p=>[dt(p.paid),p.kind,p.cents/100,p.note])]}];
 if(calc?.projectBreakdown){detailSheets.push({name:'Чистая прибыль',widths:[48,20],rows:projectBreakdownRows(calc.projectBreakdown).map(([k,n])=>[k,n/100])});}
 const events=calc?.items||[], amount=n=>n==null?'':n/100;
 const clientRows=events.map((x,i)=>[i+1,x.clientName||cname(S.contracts.find(c=>c.id===x.contract)?.client),x.contract??'',(x.role?x.role+' · ':'')+x.label,x.date?dt(x.date):'За месяц',amount(x.basis),amount(x.cents)]);
 detailSheets.unshift({name:'Подробный расчёт',widths:[10,42,18,65,20,20,20],header:0,rows:[['№','Клиент / показатель','Договор (ID)','За что начислено','Дата','Сумма фактических поступлений за месяц, ₽','Начислено, ₽'],['',u.name,'','Расчёт за '+month,'','',''],...parts.map(p=>['',salarySchemes[p.scheme],'','Оклад','', '',amount(p.base)]),...clientRows,['','Итого премии по строкам','','','','',events.reduce((a,x)=>a+(x.cents||0),0)/100],['','Премия по расчёту','','','','',amount(provisional?preview.autoBonus:v.auto)],['','Доплаты','','','','',amount(v.bonus)],['','Удержания','','','','',-v.deduction/100],['','К выплате','','','','',amount(shownNet)],['','Выплачено','','','','',amount(v.paid)],['','Остаток','','','','',shownNet==null?'':(shownNet-v.paid)/100],...(!events.length?[['','Нет сохранённых оснований премий','','','','','']]:[])]});
 payrollDetailExport={uid:u.id,month,name:u.name,sheets:detailSheets};
 return sect('Расшифровка ФОТ · '+u.name,
  '<div class="line"><div><b>'+dt(start)+' — '+dt(shiftDays(end,-1))+'</b><small class="muted" style="display:block">Данные CRM на '+dt(S.date)+' · '+(saved?.confirmed?'Подтверждённый расчёт':has?'Предварительный расчёт':'Условия не заданы')+'</small></div><div class="actions">'+button('Выбрать должности','mgSalaryRole',u.id)+button('Закрыть','mgPayrollDetails',0)+'</div></div>'+
  '<p class="report-note">Схема: '+esc(salarySchemes[scheme]||'Должность не назначена')+(profile?.role_month?' · действует с '+esc(profile.role_month):'')+'. '+(profile?.started?'Дата начала работы: '+dt(profile.started)+'. ':'Дата начала работы не указана. ')+'Суммы до налогов, без автоматического расчёта отработанного времени.</p>'+
  statsCards([['Оклад',money(provisional?preview.base:v.base),'lime'],['Премия',money(provisional?preview.autoBonus:v.auto),'mint'],[provisional?'Предварительное начисление':'Расчёт к выплате',money(shownNet),'sand'],['Остаток',shownNet==null?'—':rub(shownNet-v.paid),'rose']])+
  (calc?.projectBreakdown?table(['Расчёт премии ОЮУ','Сумма'],projectPremiumSummary(calc,parts).map(([k,n])=>[esc(k),esc(n)]))+'<div class="actions">'+button('Полный расчёт чистой прибыли','mgTab','profit')+'</div>':'')+
  (provisional?button('Подтвердить состав ОЮУ','mgSalaryProject','','primary'):'')+
  (has||parts.length?table(['Должность','Правило начисления','Оклад','Премия','Итого до корректировок','Статус'],parts.map(p=>[esc(salarySchemes[p.scheme]),esc(rule(p)),money(p.base),money(p.autoBonus),money(p.gross),p.eligible===false?'Предварительно / проверить данные':'Рассчитано'])):'<p class="report-note">Назначьте должность по мотивации и подтвердите недостающие данные; отсутствие расчёта не означает нулевую зарплату.</p>')+
  (has?table(['Расчётный показатель','Сумма'],[['Сумма фактических поступлений за месяц',money(provisional?preview.receipts:v.receipts)],['Доплаты',rub(v.bonus)],['Удержания / корректировки',rub(v.deduction)],['Уже выплачено',rub(v.paid)],['Остаток к выплате',rub(shownNet-v.paid)]]):'')+
  (calc?.warnings||preview?.warnings||[]).map(w=>'<p class="report-note">'+esc(w)+'</p>').join('')+
  '<h3>Основания премий по договорам</h3><p class="report-note">Начислений: '+(calc?.items||[]).length+' · Договоров: '+new Set((calc?.items||[]).map(x=>x.contract).filter(x=>x!=null)).size+'</p>'+table(['№','Клиент','Должность / основание','Дата этапа','Сумма фактических поступлений за месяц','Премия'],(calc?.items||[]).map((x,i)=>[String(i+1),premiumClient(x),esc((x.role?x.role+' · ':'')+x.label),x.date?dt(x.date):'За месяц',rub(x.basis),rub(x.cents)]),saved?.confirmed&&!calc?'Подробные основания старой ведомости не сохранены.':'Нет сохранённых премиальных событий за период')+
  '<h3>Выплаты за расчётный месяц</h3>'+table(['Дата','Тип','Сумма','Комментарий','Действие'],S.management.payments.filter(p=>p.uid===u.id&&p.month===month).map(p=>[dt(p.paid),esc(p.kind),rub(p.cents),esc(p.note),button('Удалить','mgPaymentDelete',p.id)]))+'<div class="actions">'+button('Скачать подробный расчёт ЗП (Excel)','mgExportDetail',u.id,'primary')+'</div>');
}
function sequentialPending(uid,month){
 if(info?.sequentialProjectPayroll===true)return false;
 const roles=salaryRoleKeys(inferredSalaryScheme(salaryProfile(S,uid,month)));
 return roles.includes('mp')&&roles.includes('project_head');
}
function premiumSelected(){
 const active=S.users.filter(u=>u.active||S.management?.personnel?.some(p=>p.uid===u.id&&p.employment!=='Уволен'));
 return active.find(u=>u.id===premiumUid)||active.find(u=>/алексей\s+евгеньевич/i.test(u.name))||active[0];
}
function scenarioDefaults(P,month){
 return projectScenarioDefaults(S,month,premiumSelected()?.id);
}
function scenarioValues(month){
 const applied=scenarioDefaults(null,month),draft=profitScenarioStates.get(month);
 if(!draft)return applied;
 const raw=projectScenarioDefaults(S,month,premiumSelected()?.id,false);
 return {...applied,...draft,income:draft.manualIncome?draft.income:raw.income,fot:draft.manualFot?draft.fot:raw.fot,actual:draft.manualActual?draft.actual:raw.actual,refund:draft.manualRefund?draft.refund:raw.refund,details:raw.details};
}
function scenarioPayload(v){
 const out={};
 for(const key of ['useFot','useActual','useRefund','useContrib','useMarketing','useHouse','useTax','useLeader','manualIncome','manualFot','manualActual','manualRefund'])out[key]=!!v[key];
 for(const key of ['contrib','marketing','house','tax','leader',...['income','fot','actual','refund'].filter(k=>out['manual'+k[0].toUpperCase()+k.slice(1)])]){
  const n=Number(v[key]),max=['contrib','marketing','house','tax','leader'].includes(key)?100:999999999.99;
  if(v[key]===''||!Number.isFinite(n)||n<0||n>max||Math.abs(Math.round(n*100)-n*100)>1e-4)throw Error('Проверьте суммы и ставки: допускается не более двух знаков после запятой.');
  out[key]=Math.round(n*100)/100;
 }
 return out;
}
function scenarioTotals(v){return projectScenarioTotals(v);}
function premiumCalcDefaults(P){
 const month=managementPeriod().month,v=scenarioDefaults(null,month),t=scenarioTotals(v);
 return {mode:'auto',profit:String(t['Чистая прибыль']),income:String(t.income),expense:String(t['Всего расходы']+t.tax)};
}
function premiumCalcKey(month,uid){return month+':'+uid;}
function premiumCalcHTML(P,u,month){
 const key=premiumCalcKey(month,u.id),v=premiumInputs.get(key)||premiumCalcDefaults(P),applied=projectScenarioDefaults(S,month,u.id),t=scenarioTotals(applied),rate=v.mode==='auto'?(applied.useLeader?applied.leader:0):20,r=v.mode==='auto'?{profit:Math.round(t['Чистая прибыль']*100),premium:Math.round(t.leader*100)}:profitPremiumCalculator(v),input=(name,label,value)=>'<label>'+label+'<input type="text" inputmode="decimal" data-premium-value="'+name+'" value="'+esc(value)+'" placeholder="0,00"></label>';
 return '<div class="premium-calc" data-premium-key="'+key+'"><div class="line"><h3>3. Премия руководителя от чистой прибыли · '+esc(rate)+'%</h3>'+button('Данные CRM','mgPremiumReset',u.id)+'</div><label>Способ расчёта<select id="premiumCalcMode">'+optionList([['auto','По применённым настройкам ЧП'],['direct','Ввести готовую ЧП'],['parts','Приход минус расходы']],v.mode)+'</select></label>'+
 '<div class="premium-grid">'+(v.mode==='auto'?'<p class="report-note">Приход минус предварительные оклады и премии, расходы и налог. '+button('Настроить ЧП','mgTab','profit')+'</p>':v.mode==='direct'?input('profit','Чистая прибыль, ₽',v.profit):input('income','Приход, ₽',v.income)+input('expense','Все расходы, ₽',v.expense))+'</div>'+
 '<div class="premium-result" aria-live="polite"><div><small>Чистая прибыль</small><strong id="premiumProfitValue">'+(r?rub(r.profit):'—')+'</strong></div><div><small>Премия '+esc(rate)+'%</small><strong id="premiumBonusValue">'+(r?rub(r.premium):'—')+'</strong></div></div>'+

 '<p class="report-note">Можно изменить любую сумму. Это отдельный предварительный расчёт, не запись расходов или начисление ФОТ. При совмещении начисление МП вычитается один раз, независимо от даты выплаты. Оклад руководителя входит в ФОТ до расчёта ЧП; только его процентная премия исключена из собственной базы. При убытке премия равна нулю.</p>'+button('Подтвердить состав проекта для ФОТ','mgSalaryProject')+'</div>';
}
function premiumCaseRows(P){
 const q=premiumSearch.trim().toLowerCase(),u=premiumSelected();
 const rows=P.cases.filter(c=>(premiumCasesFilter==='all'||premiumCasesFilter==='completed'&&c.completed||premiumCasesFilter==='accepted'&&c.taken||premiumCasesFilter==='unassigned'&&!c.recipient||premiumCasesFilter==='mine'&&c.recipient===u?.id||premiumCasesFilter==='paid'&&c.amount>0)&&(!q||(cname(c.client)+' '+(c.num||'')).toLowerCase().includes(q))).sort((a,b)=>Number(!!b.completed)-Number(!!a.completed)||String(b.signed||'').localeCompare(String(a.signed||''))||b.id-a.id);
 return table(['Клиент / договор','Дата взятия','Статус работы','Получатель премии','Приход по делу','Гонорар успеха','Премия за месяц','Действие'],rows.map(c=>[esc(cname(c.client))+ (noteHTML(c)||'<small class="muted" style="display:block">'+esc(c.num||'')+'</small>'),c.taken?dt(c.taken):'Не подтверждена',c.completed?'Выполнено · '+dt(c.completed):c.taken?'Взято · '+dt(c.taken):'Не подтверждено',c.recipient?esc(uname(c.recipient)):'Не назначен',rub(c.ordinary),rub(c.success)+(c.unknown?'<small class="muted" style="display:block">Не определён вид '+c.unknown+' оплат</small>':''),c.premium!==null?rub(c.premium):c.amount?'Требует проверки':'—','<div class="actions">'+button('Получатель / этапы','mgLegalCase',c.id)+c.payments.filter(x=>!x.classified).map(x=>button('Вид оплаты '+dt(x.date),'mgSalaryPaymentFact',x.id)).join('')+'</div>']),'Нет дел по выбранному фильтру');
}
function premiumContent(month){
 const u=premiumSelected();if(!u)return none('Нет активных сотрудников');
 const P=premiumReview(S,u.id,month),m=P.mp,l=P.lawyer,mine=P.cases.filter(c=>c.recipient===u.id),taken=mine.filter(c=>c.taken&&c.taken.slice(0,7)<=month&&c.taken<=S.date),paidCases=mine.filter(c=>c.premium>0),roleNotice=k=>P.assigned.includes(k)?'Назначена в ФОТ':'Расчёт для проверки; должность в ФОТ не назначена';
 const itemRows=(r)=>table(['Клиент / договор','Основание','Дата','Сумма фактических поступлений за месяц','Премия'],(r?.items||[]).map(x=>[premiumClient(x),esc(x.label),dt(x.date),rub(x.basis),rub(x.cents)]),'Нет премиальных операций за месяц');
 return sect('Отдельный расчёт премий · '+monthName(month),
 '<div class="line"><label>Сотрудник<select id="premiumPerson">'+optionList(S.users.filter(x=>x.active||S.management?.personnel?.some(p=>p.uid===x.id&&p.employment!=='Уволен')).map(x=>[x.id,x.name]),u.id)+'</select></label><div class="actions">'+button('Должности в ФОТ','mgSalaryRole',u.id)+button('Общий ФОТ','mgTab','payroll')+'</div></div>'+
 (sequentialPending(u.id,month)?'<p class="report-note"><b>Новый порядок — предварительный расчёт.</b> Сервер пока не активировал обновление. Сохранение новой ведомости по совмещению временно недоступно. Ранее подтверждённые ведомости сохранены.</p>':'')+'<p class="report-note">При совмещении МП и руководителя сначала рассчитывается начисление МП и других назначенных неруководящих ролей. Эти суммы вычитаются из ЧП один раз, затем определяется премия руководителя. В этом разделе показываются премии отдельно от окладов.</p>'+
 '<div class="premium-calc"><h3>1. Премия как менеджер по продажам</h3><p class="report-note">'+esc(roleNotice('mp'))+' · Только первые платежи новых договоров текущего месяца; ставки по ступеням 10–13%.</p>'+statsCards([['Первые платежи',m?rub(m.receipts):'—','mint'],['Премия МП',m?rub(m.autoBonus):'—','lime']])+(m?.warnings||[]).map(w=>'<p class="report-note">'+esc(w)+'</p>').join('')+itemRows(m)+button('Назначить МП по договорам','mgTab','motivation')+'</div>'+
 '<div class="premium-calc"><h3>2. Премия как юрист</h3><p class="report-note">'+esc(roleNotice('lawyer'))+' · 5% от фактического прихода по взятым делам, не дожидаясь завершения; 10% от оплаченного гонорара успеха при победе в суде, без повторного начисления 5% на гонорар.</p>'+statsCards([['Приход по взятым делам',l?rub(l.receipts):'—','mint'],['Премия юриста',l?rub(l.autoBonus):'—','lime'],['Назначено договоров / клиентов',mine.length+' / '+new Set(mine.map(c=>c.client)).size,'sand'],['Взято к концу месяца',taken.length,'mint'],['Договоров с премией за месяц',paidCases.length,'lime']])+(l?.warnings||[]).map(w=>'<p class="report-note">'+esc(w)+'</p>').join('')+itemRows(l)+'</div>'+premiumCalcHTML(P,u,month))+
 sect('Распределение юридической премии по делам','<div class="line"><label>Поиск дела<input id="premiumCaseSearch" value="'+esc(premiumSearch)+'" placeholder="Клиент или договор"></label><label>Показать<select id="premiumCaseFilter">'+optionList([['all','Все дела'],['accepted','Взятые в работу'],['completed','Выполненные'],['paid','С оплатой в месяце'],['unassigned','Без получателя'],['mine','Дела выбранного сотрудника']],premiumCasesFilter)+'</select></label>'+button('Настроить должности сотрудников','mgTab','personnel')+'</div><p class="report-note">Укажите получателя премии и дату взятия дела. В списке получателей доступны сотрудники с назначенной ролью юриста (включая совмещение). 5% начисляются с даты взятия дела, не с даты выполнения. Ранние оплаты учитываются при взятии, остальные — по факту оплаты. Если получатель ещё не доступен, назначьте ему роль в ФОТ.</p><div id="premiumCasesTable">'+premiumCaseRows(P)+'</div>');
}
const profitScenarioStates=new Map();
function profitScenario(P,month){
 const v=scenarioValues(month),dirty=profitScenarioStates.has(month);
 const input=(key)=>'<input type="number" min="0" max="'+(['contrib','marketing','house','tax','leader'].includes(key)?100:999999999.99)+'" step="0.01" data-profit-field="'+key+'" value="'+esc(v[key])+'" style="max-width:145px">';
 const check=(key)=>'<input type="checkbox" data-profit-field="'+key+'" '+(v[key]?'checked':'')+' aria-label="Включить статью">';
 const row=(name,key,toggle,unit)=>[toggle?check(toggle):'—',esc(name),key?input(key)+' '+unit:'—','<strong data-profit-result="'+(key||name)+'">—</strong>'];
 const sourceRows=[['—','Фактические поступления месяца','—','<strong>'+rub(v.details.cashIncome)+'</strong>'],...(v.details.creditIn?[['—','Поступления прошлых месяцев, учтённые в ФОТ','—','<strong>'+rub(v.details.creditIn)+'</strong>']]:[]),...(v.details.creditOut?[['—','Поступления, перенесённые в другие месяцы','—','<strong>−'+rub(v.details.creditOut)+'</strong>']]:[])];
 const rows=[...sourceRows,['—','Приход для расчёта ЧП',input('income')+' ₽ '+(v.manualIncome?'<button type="button" data-profit-auto-income>Из CRM</button>':''),'<strong data-profit-result="income">—</strong>'],row('ФОТ','fot','useFot','₽'),row('Взносы от ФОТ','contrib','useContrib','%'),row('Маркетинг от прихода','marketing','useMarketing','%'),row('Хозрасходы от прихода','house','useHouse','%'),row('Фактические прочие расходы','actual','useActual','₽'),row('Возвраты','refund','useRefund','₽'),row('Всего расходы'),row('Прибыль до налога'),row('УСН от прибыли','tax','useTax','%'),row('Чистая прибыль'),row('Премия руководителя','leader','useLeader','%')];
 return sect('Калькулятор ЧП · настраиваемый','<div data-profit-scenario="'+month+'"><p class="report-note">Приход для ЧП учитывает переносы первых оплат по ФОТ; фактические даты и кассовые отчёты не меняются. Галочки включают статьи; суммы и ставки можно менять. Нажмите «Применить к ФОТ», чтобы пересчитать неподтверждённую премию руководителя за этот месяц. Подтверждённые ведомости не изменятся.</p><div class="actions"><button type="button" data-profit-reset>Данные CRM / сброс</button><button type="button" data-profit-apply '+(info?.projectScenarioApply===true?'':'disabled')+'>Применить к ФОТ</button><small data-profit-status role="status">'+(dirty?'Есть неприменённые изменения':v.settingsApplied?'Настройки применены для этого месяца':'Исходные настройки CRM')+'</small></div>'+table(['Учесть','Показатель','Сумма / ставка','Расчёт'],rows)+'<div class="actions"><button type="button" data-profit-apply '+(info?.projectScenarioApply===true?'':'disabled')+'>Применить к ФОТ</button></div></div>');
}
function updateProfitScenario(){
 const el=root.querySelector('[data-profit-scenario]');if(!el)return;
 const v=scenarioValues(el.dataset.profitScenario),results=scenarioTotals(v);
 el.querySelectorAll('[data-profit-result]').forEach(x=>{const next=rub(Math.round(results[x.dataset.profitResult]*100));if(x.textContent!==next)x.textContent=next;});
 const status=el.querySelector('[data-profit-status]'),next=profitScenarioStates.has(el.dataset.profitScenario)?'Есть неприменённые изменения':v.settingsApplied?'Настройки применены для этого месяца':'Исходные настройки CRM';if(status&&status.textContent!==next)status.textContent=next;
}
document.addEventListener('input',e=>{
 const el=e.target.closest('[data-profit-scenario]'),key=e.target.dataset.profitField;if(!el||!key)return;
 const month=el.dataset.profitScenario,v=scenarioValues(month);
 v[key]=e.target.type==='checkbox'?e.target.checked:e.target.value;
 if(['income','fot','actual','refund'].includes(key))v['manual'+key[0].toUpperCase()+key.slice(1)]=true;
 profitScenarioStates.set(month,v);updateProfitScenario();
});
let applyingProfitScenario=false;
document.addEventListener('click',async e=>{
 const reset=e.target.closest('[data-profit-reset]'),apply=e.target.closest('[data-profit-apply]'),auto=e.target.closest('[data-profit-auto-income]');if(!reset&&!apply&&!auto)return;
 const el=(reset||apply||auto).closest('[data-profit-scenario]'),month=el?.dataset.profitScenario;if(!month||applyingProfitScenario)return;
 if(auto){const v=scenarioValues(month);v.manualIncome=false;v.income=projectScenarioDefaults(S,month,premiumSelected()?.id,false).income;profitScenarioStates.set(month,v);draw('filters');return;}
 if(reset){profitScenarioStates.set(month,projectScenarioDefaults(S,month,premiumSelected()?.id,false));draw('filters');return;}
 if(info?.projectScenarioApply!==true){toast('Обновление сервера ещё не доступно');return;}
 applyingProfitScenario=true;el.querySelectorAll('button,input').forEach(b=>b.disabled=true);
 try{
  const v=scenarioValues(month),settings=scenarioPayload(v);
  await api('management',{op:'salaryProjectScenario',month,revision:v.settingsRevision,settings});
  profitScenarioStates.delete(month);premiumInputs.clear();await refresh();
  toast('Настройки ЧП применены к ФОТ за '+month);
 }catch(error){toast(error.message||'Не удалось применить настройки');}
 finally{applyingProfitScenario=false;el.querySelectorAll('button,input').forEach(b=>b.disabled=false);}
});
new MutationObserver(()=>updateProfitScenario()).observe(root,{childList:true});
function profitPayrollBreakdown(month){
 const v=projectScenarioDefaults(S,month,premiumSelected()?.id,false),sums=new Map();
 for(const x of v.details.stages)sums.set(x.scheme,(sums.get(x.scheme)||0)+x.gross);
 const rows=[...Array.from(sums,([k,n])=>[esc(salarySchemes[k]),rub(n)]),['Оклад руководителя',rub(v.details.fixed)],...(v.details.otherPaid?[['Другие выбранные выплаты',rub(v.details.otherPaid)]]:[]),['Итого ФОТ до премии руководителя',rub(Math.round(v.fot*100))]];
 return sect('Состав предварительного ФОТ', '<p class="report-note">Суммы из CRM уже включены в строку ФОТ калькулятора, повторно не вычитаются.</p>'+table(['Начисление','Сумма'],rows));
}
function monthlyProfitContent(month){
 const P=monthlyProfitReport(S,month),money=n=>n==null?'—':rub(n),pct=n=>n==null?'—':n.toLocaleString('ru-RU',{maximumFractionDigits:1})+'%';
 const warnings=[];
 if(!P.monthly)warnings.push('Период ещё не наступил.');
 if(!P.closed&&P.monthly)warnings.push('Текущий месяц не завершён: отражены операции на '+dt(S.date)+'.');
 if(P.missing.length)warnings.push('Не рассчитан ФОТ: '+P.missing.length+' сотрудников. Прибыль может быть завышена.');
 if(P.drafts.length)warnings.push('В расчёт включены неподтверждённые начисления ФОТ: '+P.drafts.length+'.');
 if(!P.expenseCount)warnings.push('Нет внесённых прочих расходов. Проверьте полноту учёта.');
 if(P.excludedPayrollExpenses)warnings.push('Записи расходов категории ФОТ на '+rub(P.excludedPayrollExpenses)+' исключены: зарплата берётся из отдельного журнала ФОТ. Сверьте эти записи с выплатами.');
 const transfers=projectScenarioDefaults(S,month,premiumSelected()?.id,false).details.transferred;
 const transferSection=transfers.length?sect('Поступления прошлых месяцев, учтённые в ЧП',table(['Клиент / договор','Дата фактической оплаты','Сумма'],transfers.map(x=>[esc(cname(S.contracts.find(c=>c.id===x.contract)?.client)),dt(x.paid),rub(x.cents)]))):'';
 return profitScenario(P,month)+transferSection+profitPayrollBreakdown(month)+sect('Чистая прибыль · '+monthName(month),
 statsCards([['Фактические поступления',rub(P.received),'mint'],['Расходы с начисленным ФОТ',money(P.totalExpense),'sand'],['Расчётная чистая прибыль',money(P.profit),P.profit<0?'rose':'lime'],['Рентабельность продаж',pct(P.profitMargin),'slate'],['Фактические денежные расходы',rub(P.cashExpense),'sand'],['Денежный результат',rub(P.cashResult),P.cashResult<0?'rose':'mint']])+
 '<p class="report-note">ЧП = фактический приход − прочие расходы − начисленный ФОТ до удержаний − возвраты клиентам. Денежный результат вместо начислений использует реальные выплаты сотрудникам. Налоги и другие затраты учитываются по внесённым расходам. Это управленческий расчёт, не бухгалтерская отчётность.</p>'+
 warnings.map(w=>'<p class="report-note">'+esc(w)+'</p>').join('')+
 '<div class="actions">'+button('+ Расход','mgExpense','','primary')+button('Расчёт премий','mgTab','premiums')+button('Открыть ФОТ','mgTab','payroll')+button('Возвраты и мотивация','mgTab','motivation')+'</div>'+
 table(['Показатель','Начисления','Денежный факт'],[['Поступления',rub(P.received),rub(P.received)],['Прочие расходы',rub(P.expenses),rub(P.expenses)],['ФОТ',money(P.payroll),rub(P.paidPayroll)],['Возвраты клиентам',rub(P.refunds||0),rub(P.refunds||0)],['Всего расходов',money(P.totalExpense),rub(P.cashExpense)],['Итог',money(P.profit),rub(P.cashResult)]]))+
 sect('Расходы по категориям',table(['Категория','Операций','Сумма'],P.expenseGroups.map(g=>[esc(g.category),g.count,rub(g.cents)]),'Нет внесённых расходов'))+
 sect('ФОТ по сотрудникам',table(['Сотрудник','Должность','Начислено до удержаний','Статус'],P.salaries.map(v=>[esc(v.name),esc(salarySchemes[v.scheme]||'Должность не назначена'),money(v.gross),v.confirmed?'Подтверждено':v.gross!==null?'Предварительно':v.provisional?'Подтвердить ОЮУ':'Не рассчитано']),'Нет начислений'))+
 sect('Фактические возвраты',table(['Дата','Договор','Сумма'],P.refundRows.map(r=>[dt(r.paid),esc(cname(S.contracts.find(c=>c.id===r.contract)?.client)),rub(r.cents)]),'Нет зарегистрированных возвратов'));
}
function managementContent(){
 if(!can('admin','lead')||!S.management)return none('Доступ ограничен');
 const {month,start,end}=managementPeriod(),M=S.management,personnel=new Map(M.personnel.map(p=>[p.uid,p])),payroll=M.payroll.filter(p=>p.month===month),goals=M.goals.filter(g=>g.month===month),expenses=M.expenses.filter(p=>p.paid>=start&&p.paid<end);
 const profit=monthlyProfitReport(S,month),moneyProfit=()=>profit.profit===null?'—':rub(profit.profit);
 const views=payrollView(S,month),payrollTotal=views.reduce((n,p)=>n+(p.net??0),0),paid=sum(M.payments.filter(p=>p.month===month),'cents'),gross=views.reduce((n,p)=>n+(p.net===null?0:p.net+p.deduction),0),receipts=financePeriod(S,start,end).received,expenseTotal=sum(expenses,'cents');
 const soon=shiftDays(S.date,30),alerts=M.personnel.filter(p=>p.employment!=='Уволен').flatMap(p=>[['Окончание договора',p.contract_end],['Окончание испытательного срока',p.probation_end]].filter(([,date])=>date&&date<=soon).map(([label,date])=>({uid:p.uid,label,date}))).sort((a,b)=>a.date.localeCompare(b.date));
 const pct=g=>Math.round(g.actual/g.target*100),reached=goals.filter(g=>g.actual>=g.target).length,fmt=(g,n)=>g.kind==='receipts'?rub(n):String(n)+(g.unit?' '+g.unit:'');
 const head=`<section class="mg-toolbar"><div class="line"><div><h2>Рабочее пространство руководителя</h2><small>Конфиденциально · доступ только руководителю и администратору</small></div><div class="calendar-tools">${button('‹','mgShift',-1)}<b>${esc(monthName(month))}</b>${button('›','mgShift',1)}${button('Сегодня','mgToday')}</div></div>${managementNavigation(managementTab)}</section>`;
 const goalCards=goals.map(g=>`<div class="mg-goal"><div class="line"><b>${esc(g.title)}</b><span class="pill ${g.actual>=g.target?'service-completed':''}">${g.closed?'Итог зафиксирован':g.actual>=g.target?'Цель достигнута':g.due<S.date?'Просрочена':'В работе'}</span></div><small>${esc(managementGoalKinds[g.kind])} · ${esc(uname(g.owner))} · до ${dt(g.due)}</small><div class="line"><strong>${esc(fmt(g,g.actual))} / ${esc(fmt(g,g.target))}</strong><b>${pct(g)}%</b></div><progress max="100" value="${Math.min(100,pct(g))}"></progress>${g.milestones?'<p class="mg-note">Этапы: '+esc(g.milestones)+'</p>':''}${g.note?'<p class="mg-note">'+esc(g.note)+'</p>':''}<div class="actions">${!g.closed?button('Изменить','mgGoal',g.id)+button('Зафиксировать итог','mgGoalClose',g.id):''}</div></div>`).join('');
 const reminders=alerts.length?table(['Сотрудник','Событие','Дата','Статус'],alerts.map(a=>[esc(uname(a.uid)),esc(a.label),dt(a.date),a.date<S.date?'Просрочено':'В ближайшие 30 дней'])):none('Нет кадровых сроков на ближайшие 30 дней');
 if(managementTab==='premiums')return head+premiumContent(month);
 if(managementTab==='profit')return head+monthlyProfitContent(month);
 if(managementTab==='assistant')return head+assistantContent(month);
 if(['kpi','funnel','economics','cash'].includes(managementTab))return head+mgAnalyticsContent(start,end,month);
 if(managementTab==='products'){
  const E=productEconomics(S,start,end),T=E.totals,ratio=(a,b)=>b>0?Math.round(a/b*1000)/10+'%':'—',moneyOrNull=n=>n===null?'Нет данных':rub(n),type=k=>({court:'Судебное',pretrial:'Досудебное',other:'Другое'})[k]||'Не указан';
  return head+sect('Экономика заключённых договоров',statsCards([['Сумма продаж',rub(T.revenue),'lime'],['Получено по этим договорам',rub(T.received),'mint'],['Остаток к получению',rub(T.balance),'sand'],['Маржа по известной себестоимости',T.known?rub(T.margin):'Нет данных','rose'],['Маржинальность',T.known?ratio(T.margin,T.coveredRevenue):'Нет данных','mint'],['Покрытие себестоимостью',T.known+' / '+T.count,'sand']])+'<p class="report-note">Продажи — договоры выбранного месяца по текущим суммам графиков. Оплаты — факт по этим договорам на сегодня, включая поздние платежи. Маржа = сумма договора минус прямая себестоимость, без окладов и общехозяйственных расходов. Неизвестная себестоимость не считается нулевой.</p>'+
   table(['Услуга','Договоров','Продажи','Получено','Собираемость','Себестоимость известна','Маржа','Маржинальность','Остаток после мотивации (сценарий)'],E.groups.map(g=>[esc(g.name),g.count,rub(g.revenue),rub(g.received),ratio(g.received,g.revenue),g.known+' / '+g.count,g.known?rub(g.margin):'—',g.known?ratio(g.margin,g.coveredRevenue):'—',g.scenarioKnown?rub(g.estimateLow)+' — '+rub(g.estimateHigh)+' · '+g.scenarioKnown+'/'+g.count:'—']))+
   '<p class="report-note">Сценарные премии не показываются: по утверждённой мотивации нужны фактические первые оплаты, принадлежность договоров, гонорары успеха и ступени месячных поступлений.</p>')+
   sect('Справочник услуг',button('+ Услуга','mgProduct','','primary')+table(['Услуга','Тип','Прямая себестоимость','Действие'],(M.products||[]).map(p=>[esc(p.name),type(p.kind),moneyOrNull(p.cost_cents),button('Изменить','mgProduct',p.id)])))+
   sect('Проданные услуги за месяц',table(['Клиент','Услуга','Продажа','Получено','Остаток','Себестоимость','Маржа','Действие'],E.rows.map(r=>[esc(cname(r.client)),esc(r.name),rub(r.revenue),rub(r.received),rub(r.balance),moneyOrNull(r.cost)+(r.costEstimated?' · текущая оценка':''),moneyOrNull(r.directMargin),button('Назначить услугу','mgContractProduct',r.contract)])));
 }
 if(managementTab==='liquidity'){
  const L=liquidityMetrics(S),num=x=>x===null?'Нет данных':rub(x),ratio=x=>x===null?'—':(x*100).toLocaleString('ru-RU',{maximumFractionDigits:1})+'%';
  return head+sect('Ликвидность · ближайшие 30 дней',statsCards([['Деньги на сегодня',num(L.opening),'lime'],['Ожидаемые платежи',rub(L.expected),'mint'],['Обязательства + резерв ФОТ',rub(L.obligations),'sand'],['Остаток по прогнозу',num(L.forecastEnd),'rose'],['Без новых поступлений',num(L.stressEnd),'sand'],['Покрытие деньгами',ratio(L.coverage),'mint']])+
   '<div class="actions">'+button('Указать фактический остаток','mgCashBalance','','primary')+button('Плановые обязательства','mgTab','cash')+'</div>'+
   table(['Показатель','Значение'],[['По графику обязательств',rub(L.scheduled)],['Невыплаченный расчётный ФОТ',rub(L.reserve)],['Из него уже учтено в графике ФОТ',rub(Math.min(L.reserve,L.plannedPayroll))],['Дополнительный резерв ФОТ',rub(L.unplannedPayroll)],['Покрытие с ожидаемыми поступлениями',ratio(L.forecastCoverage)],['Просроченная дебиторка (не в прогнозе)',rub(L.overdue)],['Долг без даты платежа (не в прогнозе)',rub(L.undated)],['Активные учётные записи без расчёта ФОТ',L.unconfigured]])+
   '<p class="report-note">Расчёт на сегодня независимо от выбранного месяца. Фактический остаток нужно подтвердить на сегодняшнюю дату. Ожидаемые оплаты не гарантированы. Резерв ФОТ включает текущий расчёт и сохранённые остатки прежних месяцев; предполагается, что внесённые обязательства ФОТ покрывают тот же фонд, чтобы избежать двойного учёта. Не включает незаведённые расходы, налоги и взносы. Это покрытие денежных обязательств, а не бухгалтерский коэффициент текущей ликвидности.</p>');
 }
 if(managementTab==='summary')return head+sect('Показатели месяца',statsCards([['Сотрудники в кадровом учёте',M.personnel.filter(p=>p.employment==='Работает').length,'lime'],['Начислено к выплате',rub(payrollTotal),'mint'],['Осталось выплатить',rub(payrollTotal-paid),'sand'],['Достигнуто целей',reached+' / '+goals.length,'rose'],['Выполнено услуг',S.clients.filter(c=>c.completed_on>=start&&c.completed_on<end).length,'lime'],['Расчётная чистая прибыль',moneyProfit(),'mint']])+ '<p class="report-note">ЧП = поступления − начисленный ФОТ − прочие расходы − возвраты. Проверьте полноту учёта.</p>')+sect('Кадровые сроки',reminders)+sect('Цели месяца',goalCards||none('Цели пока не добавлены'));
 if(managementTab==='personnel')return head+sect('Кадровый учёт',table(['Сотрудник','Должности за месяц','Начало работы','Стаж','Оформление','Период договора','Статус','Условия','Действие'],S.users.map(u=>{const p=personnel.get(u.id),months=p?.started?Math.max(0,(Number(S.date.slice(0,4))-Number(p.started.slice(0,4)))*12+Number(S.date.slice(5,7))-Number(p.started.slice(5,7))-(S.date.slice(8)<p.started.slice(8)?1:0)):0;return [esc(u.name),salaryRoleBadges(inferredSalaryScheme(salaryProfile(S,u.id,month))),dt(p?.started),p?.started?Math.floor(months/12)+' г. '+months%12+' мес.':'—',esc(p?.engagement||'Не заполнено'),p?dt(p.contract_start)+' — '+dt(p.contract_end):'—',esc(p?.employment||'—'),esc(salarySchemes[inferredSalaryScheme(salaryProfile(S,u.id,month))]),'<div class="actions">'+(u.active?button('Должности','mgSalaryRole',u.id):'')+button(p?'Карточка':'Заполнить','mgPersonnel',u.id)+'</div>']})))+sect('Сроки договоров и испытаний',reminders);
 if(managementTab==='motivation')return head+sect('Правила мотивации',button('Распознать должности автоматически','mgAutoRoles','','primary')+table(['Должность','Оклад','Премиальная часть'],[
 ['Менеджер по продажам',rub(5000000),'Только первые оплаты новых договоров текущего месяца; 10%, 11%, 12%, 13% по отдельным ступеням до 600 тыс., 1 млн, 1,4 млн и выше. При возврате — удержание первоначальной премии.'],
 ['Колл-менеджер','Без оклада','1 000 ₽ до 40 000 ₽; 1 500 ₽ от 40 000 до 80 000 ₽; 2 000 ₽ свыше 80 000 ₽. За договор с первой оплатой.'],
 ['Юрист',rub(6000000),'5% от прихода по взятым делам, включая рассрочку. Предоплаты учитываются с даты фактического взятия дела; последующие платежи — по факту. Завершения работы ждать не нужно. 10% от фактически оплаченного гонорара успеха при подтверждённой победе в суде (отдельная база).'],
 ['Руководитель колл-центра','—','500 ₽ за каждый заключённый договор с КЦ.'],
 ['Руководитель проекта ОЮУ',rub(4000000),'20% от чистой прибыли проекта (фактический приход минус расход).']
 ])+'<p class="report-note">Данные берутся из договоров, реальных платежей и расходов. Подтверждённые ведомости фиксируют расчёт.</p>')+
 sect('Распределение договоров и юридических этапов',`<label>Поиск по клиенту или договору<input id="salarySearch" placeholder="Начните вводить имя клиента"></label><p class="report-note">Для премии подтвердите ответственного и фактическую дату взятия дела.</p><div id="salaryContractsTable">${salaryContractsTable('')}</div>`)+salaryFactSection(M,month);
 if(managementTab==='payroll'){
  const views=payrollView(S,month),detail=views.find(v=>v.u.id===payrollDetailUid),pending=views.some(v=>!v.saved?.confirmed&&sequentialPending(v.u.id,month));
  const calculated=views.filter(v=>v.net!==null),totalNet=calculated.reduce((n,v)=>n+v.net,0),totalGross=calculated.reduce((n,v)=>n+v.net+v.deduction,0);
  return head+sect('Фонд оплаты труда · автоматический расчёт',statsCards([['Расчётное начисление',rub(totalGross),'lime'],['Расчёт к выплате',rub(totalNet),'mint'],['Выплачено',rub(paid),'sand'],['Остаток к выплате',rub(totalNet-paid),'rose']])+
   '<p class="report-note">Неподтверждённые суммы пересчитываются по данным CRM. Предварительные суммы ОЮУ до подтверждения состава не входят в общий итог ФОТ. Для выплаты сохраните черновик. Подтверждённые начисления не меняются. Оклады указаны за полный месяц; НДФЛ, взносы и неполное рабочее время автоматически не рассчитываются.</p>'+
   '<div class="payroll-period"><label>Расчётный месяц<input type="month" id="payrollMonth" value="'+esc(month)+'"></label><label>Расшифровка сотрудника<select id="payrollPerson"><option value="0">Выберите сотрудника</option>'+views.map(v=>'<option value="'+v.u.id+'" '+(v.u.id===payrollDetailUid?'selected':'')+'>'+esc(v.u.name)+'</option>').join('')+'</select></label><small>Период: '+dt(start)+' — '+dt(shiftDays(end,-1))+'</small></div>'+
   (pending?'<p class="report-note">Для совмещения МП и руководителя действует прежняя серверная формула. Новый расчёт доступен во вкладке «Премии»; массовое сохранение временно ограничено.</p>':'')+'<div class="actions">'+button('Рассчитать и сохранить черновики','mgPayrollAuto','','primary')+button('Скачать расчёт Excel','mgExport')+button('Правила и договоры','mgTab','motivation')+'</div>'+
   table(['Сотрудник / схема','Оклад','Ставка МП','Приход ДС','Премия','Доплаты','Удержания','К выплате','Выплачено','Остаток','Статус','Действие'],views.map(v=>{
    const {u,saved,preview,live,net}=v,scheme=saved?.confirmed?saved.scheme:preview?.scheme||saved?.scheme||'manual';
    const warnings=live?preview.warnings:preview&&!preview.eligible?preview.warnings:[];
    const provisional=!!(preview?.provisional&&!saved?.confirmed),shownNet=provisional?preview.gross+v.bonus-v.deduction:net;
    let parts=!saved?.confirmed?preview?.parts:null;
    if(saved?.confirmed&&saved.calculation){try{parts=JSON.parse(saved.calculation).parts}catch{}}
    const breakdown=parts?.map(p=>'<small style="display:block">'+esc(salarySchemes[p.scheme])+': '+rub(p.gross)+(p.eligible===false?' · предварительно':'')+'</small>').join('')||'';

    return [esc(u.name)+'<small class="muted"> · '+esc(salarySchemes[scheme]||'Должность не назначена')+'</small>'+breakdown,provisional?rub(preview.base):v.base===null?'—':rub(v.base),saved?.confirmed&&v.rate?v.rate/100+'%':salaryRoleKeys(scheme).includes('mp')?'10–13% по ступеням':'—',provisional?rub(preview.receipts):v.receipts!=null?rub(v.receipts):'—',provisional?rub(preview.autoBonus):v.auto===null?'—':rub(v.auto),rub(v.bonus),rub(v.deduction),shownNet===null?'—':rub(shownNet),rub(v.paid),shownNet===null?'—':rub(shownNet-v.paid),saved?.confirmed?'Подтверждено':provisional?'Предварительно · подтвердить ОЮУ':live?(saved?'Авторасчёт · черновик':'Предварительно'):(saved?'Требуется пересчёт':'Не рассчитано'),
     '<div class="actions">'+button('Расшифровка','mgPayrollDetails',u.id)+button('Должности','mgSalaryRole',u.id)+(saved?.confirmed?button('Корректировать','mgPayrollReopen',u.id):(provisional?button('Подтвердить ОЮУ','mgSalaryProject','','primary'):button(saved?'Изменить':'Рассчитать','mgPayroll',u.id)))+(saved&&net!==null&&saved.net>v.paid&&(saved.confirmed||live&&saved.net===net)?button('Выплата','mgPayment',u.id,'primary'):'')+'</div>'+(warnings.length?'<details class="payroll-warnings"><summary>Примечания к расчёту ('+warnings.length+')</summary><ul>'+warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></details>':'')];
   })))+(detail?payrollDetailContent(detail,month,start,end):'')+sect('История выплат за расчётный месяц',table(['Дата выплаты','Сотрудник','Тип','Сумма','Комментарий','Действие'],M.payments.filter(p=>p.month===month).map(p=>[dt(p.paid),esc(uname(p.uid)),esc(p.kind),rub(p.cents),esc(p.note),button('Удалить','mgPaymentDelete',p.id)])));
 }

 if(managementTab==='goals')return head+`<section><div class="line"><h2>Цели и планы месяца</h2>${button('+ Цель','mgGoal','','primary')}</div><div class="mg-goals">${goalCards||none('Добавьте первую цель')}</div></section>`;
 if(managementTab==='expenses')return head+sect('Управленческие расходы',statsCards([['Поступления',rub(receipts),'mint'],['ФОТ до удержаний',rub(gross),'sand'],['Прочие расходы',rub(profit.expenses),'rose'],['Расчётная чистая прибыль',moneyProfit(),'lime']])+button('+ Расход','mgExpense','','primary')+table(['Дата','Категория','Сумма','Комментарий'],expenses.map(e=>[dt(e.paid),esc(e.category),rub(e.cents),esc(e.note)])));
 return head+mgAnalyticsContent(start,end,month)+sect('Контроль руководителя',managerControl())+sect('Кадровые сроки',reminders);
}
function content(k,id){
if(k==='management')return managementContent();
if(k==='home')return overviewContent();
if(k==='clients')return clientContent();
if(k==='client'){const c=S.clients.find(x=>x.id===id);if(!c)return none('Клиент не найден');const dues=S.dues.filter(x=>x.client===id);return `<section class="client-summary"><div class="line client-summary-line"><div class="client-summary-main"><div class="actions"><span class="pill ${c.status==='Услуга выполнена'?'service-completed':''}">${esc(c.status)}</span>${c.label?stage(c):''}${debtBadge(debtsByClient().get(c.id))}</div>${clientContact(c)}${c.completed_on?'<p class="completed-note">Услуга выполнена '+dt(c.completed_on)+' · '+esc(uname(c.completed_by))+'</p>':''}</div><div><small>Остаток по договорам</small><h2>${rub(sum(dues,'balance'))}</h2></div></div></section>`+`<section class="client-links-panel"><div class="line"><h2>Ссылки</h2>${can('admin','lead','staff')?button('Изменить ссылки','editLinks',id):''}</div><div class="client-links">${clientLinkList(c)||none('Ссылок пока нет')}</div></section>`+contractsBlock(id)+clientComments(id)+taskSection('Задачи',S.tasks.filter(t=>t.client===id),id)+sect('История Клиента',clientTimeline(S.history.filter(a=>a.client===id)))}
if(k==='finance')return paymentContent();
if(k==='debt')return (can('admin','lead')?sect('Контроль руководителя',managerControl()):'')+debtContent();
if(k==='planner')return plannerContent();
if(k==='tasks'){const matches=t=>(!onlyMine||t.owner===S.me.id)&&(!taskOwner||String(t.owner)===taskOwner);return '<section>'+filterPanel('tasks','',`<label class="filter task-mine"><span><input type="checkbox" id="mine" ${onlyMine?'checked':''}> Только мои</span></label>${can('admin','lead')?selectFilter('taskOwner','Исполнитель',[['','Все сотрудники'],...taskMembers()],taskOwner):''}`,'','clearTasks')+'</section>'+sect('Напоминания по платежам',visibleNotices(onlyMine).filter(matches).map(reminderRow).join('')||none('Напоминаний по платежам нет'))+taskSection('Поручения',S.tasks.filter(matches));}
if(k==='team'){
 const managers=can('admin','lead')&&!!S.management;
 return sect('Команда',table(['Сотрудник','Роль доступа',...(managers?['Должности']:[]),'Доступ','Открытые задачи',''],S.users.map(u=>[esc(u.name),esc(S.roles[u.role]),...(managers?[salaryRoleBadges(inferredSalaryScheme(salaryProfile(S,u.id,S.date.slice(0,7))))]:[]),u.active?'Активен':'Отключён',S.tasks.filter(t=>t.owner===u.id&&!t.done).length,'<div class="actions">'+(managers&&(u.active||S.management?.personnel?.some(p=>p.uid===u.id&&p.employment!=='Уволен'))?button('Должности','mgTeamRoles',u.id):'')+(can('admin')?button('Изменить данные','editUser',u.id)+(u.id!==S.me.id?button('Изменить доступ','access',u.id):''):'')+'</div>'])));
}
if(k==='reports')return reports()+sect('График и факт за шесть месяцев',chart(financeScope(S,reportOwner)))+sect('Нагрузка и задолженность по ответственным',table(['Ответственный','Клиенты','Задачи выполнены','Остаток','Просрочено'],S.users.filter(u=>!reportOwner||String(u.id)===reportOwner).map(u=>{const dues=S.dues.filter(d=>d.owner===u.id);return [esc(u.name),S.clients.filter(c=>c.owner===u.id).length,S.tasks.filter(t=>t.owner===u.id&&t.done).length,rub(sum(dues,'balance')),rub(sum(dues.filter(d=>d.due&&d.due<S.date),'balance'))]})));
return can('admin','lead')?sect('События',journal(S.journal)):none('Доступ ограничен');
}
function clientContent(){
 const current=S.date.slice(0,7),selected=clientMonth??current,months=new Map();
 for(const c of uniqueClientRecords(S.clients)){
  if(!c.created_on)continue;
  const month=c.created_on.slice(0,7);months.set(month,(months.get(month)||0)+1);
 }
 const anchor=selected||current,visible=Array.from({length:6},(_,i)=>shiftMonth(anchor,i-5).slice(0,7)),max=Math.max(1,...visible.map(m=>months.get(m)||0));
 const count=selected?months.get(selected)||0:uniqueClientRecords(S.clients).length;
 const cards=visible.map((month,i)=>{
 const n=months.get(month)||0,label=new Intl.DateTimeFormat('ru-RU',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01'));
 return `<button class="month-tile acquisition-tile ${selected===month?'chosen':''}" aria-pressed="${selected===month}" data-act="clientPeriod" data-id="${month}" aria-label="${esc(monthName(month))}: ${n} клиентов" style="--i:${i}"><span>${esc(label)}</span><div class="acquisition-track"><i style="height:${n?Math.max(7,n/max*100):4}%"></i></div><b>${n}</b></button>`;
 }).join('');
 return `<section class="period-panel acquisition-panel" ${normalizeClientSearch(search)?'hidden style="display:none"':''}><div class="acquisition-head"><div class="acquisition-summary"><small>Новые клиенты</small><div><strong data-acquisition-count="${count}">${count}</strong><span>${selected?esc(monthName(selected)):'За всё время'}</span></div></div><div class="segmented acquisition-switch">${button('Текущий месяц','clientPeriod',current,selected===current?'active':'ghost')}${button('Все месяцы','clientPeriod','',!selected?'active':'ghost')}</div></div><div class="acquisition-nav"><button class="ghost acquisition-arrow" data-act="clientShift" data-id="-1" aria-label="Предыдущий месяц">‹</button><div class="months acquisition-months">${cards}</div><button class="ghost acquisition-arrow" data-act="clientShift" data-id="1" aria-label="Следующий месяц">›</button></div><small class="acquisition-caption">Выберите месяц для фильтрации клиентов · количество по дате добавления</small></section>
 <section>${filterPanel('clients',`<label class="filter filter-search"><span class="sr-only">Поиск</span><input id="search" placeholder="Имя, телефон или ссылка" value="${esc(search)}"></label>`,` ${selectFilter('status','Статус',[['','Все статусы'],...['Активный','Потенциальный','Услуга выполнена','Архив'].map(x=>[x,x])],status)}
 ${selectFilter('clientOwner','Ответственный',usersFilter(),clientOwner)}
 ${selectFilter('clientLabel','Ярлык',[['','Все ярлыки'],...Object.entries(S.clientLabels),['none','Без ярлыка']],clientLabel)}
 ${selectFilter('clientDebt','Платежи',[['','Любые'],['due','Есть остаток'],['late','Есть просрочка'],['soon','Сегодня и ближайшие 3 дня'],['undated','Долг без срока'],['clear','Без задолженности']],clientDebt)}
 ${selectFilter('legalFilter','Работа юриста',[['','Все дела'],['done','Выполнено'],['progress','В процессе'],['unassigned','Не выполнено']],legalFilter)}
 ${selectFilter('clientLawyer','Юрист',lawyerFilterOptions(),clientLawyer)}
 ${selectFilter('clientContract','Договоры',[['','Любые'],['yes','Есть договор'],['no','Без договора']],clientContract)}
 ${selectFilter('clientLinks','Ссылки',[['','Все Клиенты'],['yes','Есть ссылки'],['no','Без ссылок']],clientLinks)}
`,` ${selectFilter('clientSort','Сортировка',[['','По дате или имени'],['latest','Сначала новые'],['name','По имени'],['balance','Сначала с большим долгом']],clientSort)}`,'clearClients')}<div id="clientRows">${clientRows()}</div></section>`;
}
function uniqueClientRecords(rows){return [...new Map(rows.map(c=>[String(c.id),c])).values()];}
function clientRows(){
 const q=normalizeClientSearch(search),month=clientMonth??S.date.slice(0,7);
 const debts=debtsByClient(),contracts=new Map();
 for(const c of S.contracts)contracts.set(c.client,[...(contracts.get(c.client)||[]),c.num]);
 const clients=uniqueClientRecords(S.clients).filter(c=>{
  const debt=debts.get(c.id)||{},nums=contracts.get(c.id)||[],links=c.links||[];
  const inSearch=[c.name,contactText(c),...links].join(' ').toLocaleLowerCase('ru').replace(/ё/g,'е').includes(q);
  const paymentMatch=clientDebt==='due'?debt.balance:clientDebt==='late'?debt.late:clientDebt==='soon'?debt.soon:clientDebt==='undated'?debt.undated:clientDebt==='clear'?!debt.balance:true;
  return inSearch&&(!status||c.status===status)&&(q||!month||c.created_on?.slice(0,7)===month)
   &&(!clientOwner||String(c.owner)===clientOwner)&&(!clientLabel||(c.label||'none')===clientLabel)&&paymentMatch
   &&(!clientLawyer||legalClientStatus(c.id,clientLawyer).count>0)&&(!legalFilter||legalClientStatus(c.id,clientLawyer).status===legalFilter)&&(!clientContract||(nums.length?'yes':'no')===clientContract)&&(!clientLinks||(links.length?'yes':'no')===clientLinks);
 });
 if(clientSort==='balance')clients.sort((a,b)=>(debts.get(b.id)?.balance||0)-(debts.get(a.id)?.balance||0));
 else if(clientSort==='latest'||(!clientSort&&month))clients.sort((a,b)=>(b.created_on||'').localeCompare(a.created_on||'')||b.id-a.id);
 else if(clientSort==='name')clients.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
 return `<p class="muted list-count" aria-live="polite">${q?'Поиск за все месяцы':month?esc(monthName(month)):'Все месяцы'} · Клиентов по фильтрам: ${clients.length}</p>`+table(
 ['Клиент','Контакт','Ответственный','Статус','Юрист','Работа юриста','Ярлык','Добавлен','Долг'],
 clients.map(c=>{
  const debt=debts.get(c.id);
  return [`<div class="client-identity"><div class="client-name">${link(c.id)}${debtBadge(debt)}</div>${clientNotes(c.id)}</div>`,esc(contactText(c))||(c.links?.length?'Есть ссылки':'—'),esc(uname(c.owner)),esc(c.status),legalClientLawyers(c.id,clientLawyer),legalClientBadge(c.id,clientLawyer),stage(c),dt(c.created_on),debt?.balance?rub(debt.balance):'—'];
 }),
 'Клиентов по этим условиям нет');
}
function renderClientRows(animate=false){
 const results=$('#clientRows');
 results.innerHTML=clientRows();
 const acquisition=root.querySelector('.acquisition-panel');if(acquisition){acquisition.hidden=!!normalizeClientSearch(search);acquisition.style.display=acquisition.hidden?'none':'';}
 refreshFilterChips();if(animate)animateResults(results);
}
function animateResults(element){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 element.getAnimations().forEach(animation=>animation.cancel());
 element.animate([
  {opacity:.72,transform:'translateY(3px)'},
  {opacity:1,transform:'translateY(0)'}
 ],{duration:210,easing:'cubic-bezier(.16,1,.3,1)'});
}
function draw(motion=''){if(!S)return;const oldAcquisition=root.querySelector('[data-acquisition-count]')?.textContent;const oldSwitches=[...root.querySelectorAll('.overview-switch')].map(e=>e.style.getPropertyValue('--selected'));const previous=new Map([...root.querySelectorAll('[data-metric-value]')].map(el=>[el.dataset.metricKey,Number(el.dataset.metricValue)]));const {key:k,id}=route(),active=k==='client'?'clients':k,actions=[];
if(k==='home')actions.push(button('Настроить обзор','overview'));
if(k==='reports'&&can('admin','lead'))actions.push(button('Скачать Excel','exportReport','','primary'));
actions.unshift(button('Поиск · ⌘ K','quickSearch'));
if(['home','clients'].includes(k)&&can('staff','admin','lead'))actions.push(button('+ Клиент','createClient','',''));
if(k==='client'&&can('admin','lead','staff'))actions.push(button('Редактировать','editClient',id));
if(['client','finance'].includes(k)&&can('admin','finance','lead')&&S.clients.length)actions.push(button('+ Договор','contract',id||'',''));
if(k==='tasks'&&S.clients.length)actions.push(button('+ Задача','task','',''));
if(k==='tasks'&&can('admin','lead'))actions.push(button('Сроки напоминаний','settings'));
if(k==='team'&&can('admin'))actions.push(button('+ Сотрудник','user','',''));
root.innerHTML=`<div class="layout"><aside><div class="brand"><img class="mark" src="./avocado.svg" width="44" height="44" alt="">Своя <small>CRM</small></div><nav>${Object.entries(tabs).filter(([key])=>!['audit','management'].includes(key)||can('admin','lead')).map(([key,title])=>key==='debt'&&can('admin','lead')?button(title+' · '+new Set(criticalDebts().map(d=>d.client)).size,'nav',key,key===active?'active':''):button(title,'nav',key,key===active?'active':'')).join('')}</nav><div class="profile"><b>${esc(S.me.name)}</b><small>${esc(S.roles[S.me.role])}</small>${button('Сменить пароль','password')}${button('Выйти','logout')}</div></aside><article class="view-${k}${motion?' motion-'+motion:''}"><div class="top"><span>${k==='client'?button('← Клиенты','nav','clients','link'):'Рабочее пространство'}</span><div class="top-side">${notificationArea()}<span>${info.demo?'<span class="pill">Демонстрационная база</span> · ':''}${dt(S.date)}</span></div></div><p id="connection" class="connection" role="status">${offline?connectionMessage:''}</p><header><h1>${esc(k==='client'?cname(id):tabs[k])}</h1><div class="actions">${actions.join('')}</div></header>${content(k,id)}</article></div>`;refreshFilterChips();if(k==='clients'&&motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const el=root.querySelector('[data-acquisition-count]');if(el){const target=Number(el.dataset.acquisitionCount),from=Number(oldAcquisition??0),start=performance.now();function tick(t){if(!el.isConnected)return;const p=Math.min(1,(t-start)/420);el.textContent=Math.round(from+(target-from)*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(tick)}requestAnimationFrame(tick)}}if(k==='home'&&motion){animateMetricNumbers(previous);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)root.querySelectorAll('.overview-switch').forEach((el,i)=>{const end=el.style.getPropertyValue('--selected'),start=oldSwitches[i];if(start==null||start===end)return;const slider=el.querySelector('.overview-slider');slider.animate([{transform:'translateX(calc('+start+' * 100%))'},{transform:'translateX(calc('+end+' * 100%))'}],{duration:280,easing:'cubic-bezier(.16,1,.3,1)'})})}}
const field=(label,key,type='text',value='',extra='',required=true)=>`<label>${label}<input ${required?'required':''} type="${type}" name="${key}" value="${esc(value)}" ${extra}></label>`;
const options=(label,key,pairs,selected,required=true)=>`<label>${label}<select name="${key}" ${required?'required':''}>${optionList(pairs,selected)}</select></label>`;
// Preserve the existing storage enum; choose the two supported roles separately in the UI.
function salaryRoleBadges(scheme){
 const roles=salaryRoleKeys(scheme);
 return roles.length?'<div class="role-badges">'+roles.map(k=>'<span class="role-chip">'+esc(motivationRoles[k])+'</span>').join('')+'</div>':'<small class="muted">Должности не назначены</small>';
}
function salaryRoleFields(label,key,current,allowAuto=false){
 const selected=salaryRoleKeys(current);
 return '<fieldset class="salary-role-picker"><legend>'+esc(label)+'</legend><p class="role-picker-note">Отметьте все должности сотрудника. Можно выбрать сразу несколько.</p>'+Object.entries(motivationRoles).map(([k,v])=>'<label class="salary-role-option"><input type="checkbox" name="salary_role" value="'+k+'" '+(selected.includes(k)?'checked':'')+'><span>'+esc(v)+'</span></label>').join('')+'<p class="role-picker-count" id="salaryRoleCount" aria-live="polite">Выбрано должностей: '+selected.length+'</p></fieldset><p class="report-note">Каждая должность рассчитывается по своей утверждённой мотивации. '+(allowAuto?'Если должность не выбрана, расчёт не выполняется.':'')+'</p>';
}
function salaryFactSection(M,month){
 const facts=new Map((M.salaryPaymentFacts||[]).map(x=>[x.payment,x])),refunds=M.salaryRefunds||[],assignment=new Map((M.salaryContracts||[]).map(x=>[x.contract,x]));
 const payments=S.payments.filter(x=>x.paid.slice(0,7)===month||refunds.some(r=>r.payment===x.id&&(r.paid.slice(0,7)===month||r.withhold_month===month)));
 return sect('Фактические основания премий',button('Состав прибыли ОЮУ','mgSalaryProject','','primary')+'<p class="report-note">Гонорар успеха отмечается в уже полученном платеже; возврат фиксируется отдельно, не как удаление оплаты. Для старого возврата без подтверждённой исходной премии расчёт блокируется.</p>'+
 table(['Клиент / договор','Дата оплаты','Поступление','Гонорар успеха','Возвраты','Действие'],payments.map(x=>{const f=facts.get(x.id),a=assignment.get(x.contract),ret=refunds.filter(r=>r.payment===x.id).reduce((n,r)=>n+r.cents,0);return [esc(cname(x.client))+' · '+esc(x.num),dt(x.paid),rub(x.cents),f?rub(f.success_cents):a?.lawyer_uid?'Не подтверждён':'—',rub(ret),'<div class="actions">'+button('Вид оплаты','mgSalaryPaymentFact',x.id)+button('Возврат','mgSalaryRefund',x.id)+'</div>']}),'Нет поступлений за период')+
 table(['Дата возврата','Договор','Возвращено','Удержание премии','Расчётный месяц','Действие'],refunds.filter(x=>x.paid.slice(0,7)===month||x.withhold_month===month).map(x=>[dt(x.paid),esc(cname(S.contracts.find(c=>c.id===x.contract)?.client)),rub(x.cents),x.premium_cents==null?'Требует подтверждения':rub(x.premium_cents),esc(x.withhold_month||x.paid.slice(0,7)),x.premium_cents==null?button('Подтвердить исходную премию','mgSalaryRefundResolve',x.id):'—']),'Нет возвратов за период'));
}
const lawyerFilterOptions=()=>{const assigned=new Set((S.legalCases||S.management?.salaryContracts||[]).map(a=>String(a.lawyer_uid)));return [['','Все юристы'],...S.users.filter(u=>assigned.has(String(u.id))||(S.management&&salaryHasRole(S,u.id,S.date.slice(0,7),'lawyer'))).map(u=>[u.id,u.name]),['none','Не назначен']]};
const taskMembers=()=>S.users.filter(x=>{const p=S.management?.personnel?.find(p=>Number(p.uid)===Number(x.id));return (x.active||p)&&p?.employment!=='Уволен'}).map(x=>[x.id,x.name]);
const members=()=>S.users.filter(x=>x.active).map(x=>[x.id,x.name]);
const customers=id=>clientSearchControl('formClient','Клиент',id,true);
const scheduleCents=value=>{const v=String(value).replace(',','.');if(!/^\d{1,9}(\.\d{1,2})?$/.test(v))return 0;const [r,k='']=v.split('.');return Number(r)*100+Number(k.padEnd(2,'0'))};
const line=(date=S.date,amount='',d=null,locked=false)=>`<div class="schedule" data-id="${d?.id||''}" data-locked="${locked?'1':'0'}" data-paid="${d?d.cents-d.balance:0}" data-original-due="${esc(d?.due||'')}"><span class="schedule-index"></span>${field('Дата платежа','due','date',date,'',!!date||!d)}${field(d&&d.cents>d.balance?'Сумма, ₽ · оплачено '+rub(d.cents-d.balance):'Сумма, ₽','amount','number',amount,'min="'+Math.max(.01,d?(d.cents-d.balance)/100:0)+'" max="999999999.99" step="0.01"')}<button type="button" class="ghost schedule-remove" aria-label="Удалить строку">×</button></div>`;
function contractSchedule(dues=[],contract=null){
 return field('Общая сумма договора, ₽','total','number',contract?sum(dues,'cents')/100:'','min="0.01" max="999999999.99" step="0.01"')+`<div class="schedule-editor"><h3>График платежей клиента</h3><p class="muted">Укажите даты и суммы вручную или сформируйте ежемесячный график. Плановые взносы не считаются полученной оплатой.</p><details class="schedule-auto"><summary>${contract?'Умное изменение графика':'Распределить сумму автоматически'}</summary><p class="report-note">Уже полученные оплаты сохраняются. Изменение плановых дат меняет сроки задолженности; будущие поступления не считаются оплатой.</p><div class="schedule-auto-fields">${contract?'<label>Что распределить<select id="scheduleTarget"><option value="all">Весь неоплаченный остаток</option></select></label>':''}<label>Периодичность<select id="scheduleInterval"><option value="month">Каждый месяц</option><option value="monthEnd">Конец месяца (после первого)</option><option value="week">Каждую неделю</option><option value="fortnight">Каждые 2 недели</option></select></label><label>Количество взносов<input id="scheduleCount" type="number" min="1" max="240" step="1" value="4"></label><label>Дата первого взноса<input id="scheduleStart" type="date" value="${S.date}"></label><button type="button" id="scheduleGenerate">Сформировать</button></div></details><div id="schedule">${dues.length?dues.map(d=>line(d.due||'',d.cents/100,d,d.cents!==d.balance||d.has_payment_history||S.clientValues.some(v=>v.inst===d.id))).join(''):line()}</div><button type="button" class="ghost" id="another">+ Добавить платёж</button><div class="schedule-summary" aria-live="polite"><div><span>Распределено по графику</span><strong id="scheduleSum">0 ₽</strong></div><div><span id="scheduleRemainingLabel">Осталось распределить</span><strong id="scheduleRemaining">0 ₽</strong></div><progress id="scheduleProgress" max="100" value="0"></progress><p id="scheduleStatus">Введите сумму договора и график.</p></div></div>`;
}
function updateSchedule(){
 const list=$('#schedule');if(!list)return;
 const rows=[...list.querySelectorAll('.schedule')],total=scheduleCents($('#fields [name=total]').value);
 const distributed=rows.reduce((n,r)=>n+scheduleCents(r.querySelector('[name=amount]').value),0),diff=total-distributed;
 rows.forEach((r,i)=>{r.querySelector('.schedule-index').textContent=String(i+1).padStart(2,'0');r.querySelector('.schedule-remove').disabled=rows.length===1||r.dataset.locked==='1'});
 $('#another').disabled=rows.length>=240;
 $('#scheduleSum').textContent=rub(distributed);
 $('#scheduleRemainingLabel').textContent=diff<0?'Превышение суммы':'Осталось распределить';
 $('#scheduleRemaining').textContent=rub(Math.abs(diff));
 $('#scheduleProgress').value=total?Math.min(100,distributed/total*100):0;
 const target=$('#scheduleTarget');if(target){const selected=target.value;target.innerHTML='<option value="all">Весь неоплаченный остаток</option>'+rows.map((r,i)=>{const amount=scheduleCents(r.querySelector('[name=amount]').value)-Number(r.dataset.paid||0);return amount>0?`<option value="${i}">Взнос ${i+1} · ${dt(r.querySelector('[name=due]').value)} · ${rub(amount)}</option>`:''}).join('');if([...target.options].some(o=>o.value===selected))target.value=selected;}
 const signed=$('#fields [name=signed]')?.value||'';
 const invalidDate=rows.some(r=>{const due=r.querySelector('[name=due]').value;return signed&&due&&due<signed&&(!r.dataset.id||r.dataset.originalDue!==due)});
 const valid=total>0&&diff===0&&!invalidDate&&rows.every(r=>(r.querySelector('[name=due]').value||!r.querySelector('[name=due]').required)&&scheduleCents(r.querySelector('[name=amount]').value)>0);
 const summary=$('.schedule-summary');summary.dataset.ready=String(valid);summary.dataset.excess=String(diff<0);
 $('#scheduleStatus').textContent=valid?'График полностью сформирован':invalidDate?'Дата платежа не может быть раньше даты договора':diff<0?'Сумма графика превышает сумму договора':!total?'Введите общую сумму договора':diff?'Распределите оставшуюся сумму':'Заполните даты и суммы всех взносов';
}
function generateSchedule(){
 const total=scheduleCents($('#fields [name=total]').value),count=Number($('#scheduleCount').value),start=$('#scheduleStart').value,interval=$('#scheduleInterval').value;
 const list=$('#schedule'),rows=[...list.querySelectorAll('.schedule')],target=$('#scheduleTarget')?.value||'all',signed=$('#fields [name=signed]')?.value||S.date;
 try{
  if(!start||start<signed)throw Error('Дата первого платежа не может быть раньше даты договора');
  const selected=target==='all'?rows:[rows[Number(target)]],preserved=rows.filter(r=>!selected.includes(r)),paid=r=>Number(r.dataset.paid||0),value=r=>scheduleCents(r.querySelector('[name=amount]').value);
  if(selected.some(r=>!r))throw Error('Выберите взнос');
  const amount=target==='all'?total-preserved.reduce((n,r)=>n+value(r),0)-selected.reduce((n,r)=>n+paid(r),0):value(selected[0])-paid(selected[0]);
  const plan=installmentPlan(amount,count,start,interval);
  const fixed=selected.filter(r=>paid(r)>0),reusable=selected.filter(r=>!paid(r)&&r.dataset.id),mustKeep=reusable.filter(r=>r.dataset.locked==='1');
  if(mustKeep.length>count)throw Error('Недостаточно новых взносов: сохраните строки с историей оплаты');
  if(preserved.length+fixed.length+count>240)throw Error('Максимум 240 строк графика');
  if(saving.act==='editContract'&&!confirm('Перераспределить выбранный остаток? Оплаты сохранятся, плановые сроки изменятся.'))return;
  const pool=[...mustKeep,...reusable.filter(r=>!mustKeep.includes(r))];
  fixed.forEach(r=>{r.querySelector('[name=amount]').value=(paid(r)/100).toFixed(2);r.querySelector('[name=due]').value=r.dataset.originalDue||r.querySelector('[name=due]').value;});
  const generated=plan.map((item,i)=>{const r=pool[i];if(r){r.querySelector('[name=due]').value=item.due;r.querySelector('[name=amount]').value=(item.cents/100).toFixed(2);return r}const tmp=document.createElement('div');tmp.innerHTML=line(item.due,(item.cents/100).toFixed(2));return tmp.firstElementChild});
  if(interval==='month'||interval==='monthEnd')generated.forEach((r,i)=>{r.dataset.monthAnchor=String(interval==='monthEnd'&&i>0?31:Number(start.slice(8)));r.dataset.autoDue=plan[i].due});
  list.replaceChildren(...[...preserved,...fixed,...generated].sort((a,b)=>a.querySelector('[name=due]').value.localeCompare(b.querySelector('[name=due]').value)));
  $('#error').textContent='';updateSchedule();
 }catch(e){$('#error').textContent=e.message}
}

function overviewWidgetList(group,items,labels){
 return `<div id="overview-${group}" class="widget-list">${items.map((item,index)=>`<div class="widget-setting" data-widget-group="${group}" data-widget-index="${index}"><span class="widget-grip" draggable="true" title="Перетащить" aria-hidden="true">⠿</span><label><input type="checkbox" data-overview-group="${group}" data-overview-key="${item.key}" ${item.shown?'checked':''}> ${labels[item.key]}</label>
 <div class="actions"><button type="button" class="ghost" data-order="${group}" data-index="${index}" data-step="-1" aria-label="Выше: ${labels[item.key]}" ${index===0?'disabled':''}>↑</button>
 <button type="button" class="ghost" data-order="${group}" data-index="${index}" data-step="1" aria-label="Ниже: ${labels[item.key]}" ${index===items.length-1?'disabled':''}>↓</button></div></div>`).join('')}</div>`;
}
function overviewWidgetFields(){
 return options('Период по умолчанию','period',Object.entries(overviewPeriods),overviewDraft.period)+
 options('Чьи показатели по умолчанию','scope',Object.entries(overviewScopes),overviewDraft.scope)+
 '<h3>Карточки показателей</h3>'+overviewWidgetList('metrics',overviewDraft.metrics,metricLabels)+
 '<h3>Разделы обзора</h3>'+overviewWidgetList('panels',overviewDraft.panels,panelLabels)+
 '<button type="button" class="ghost" id="overviewReset">Восстановить настройки по умолчанию</button>';
}
let saving=null;
function openForm(act,id){let fields='',extra={},title='';
if(act.startsWith('mg')){
 if(!can('admin','lead')||!S.management)return;
 const M=S.management,{month,end}=managementPeriod(),p=M.personnel.find(x=>x.uid===id),pay=M.payroll.find(x=>x.uid===id&&x.month===month),g=M.goals.find(x=>x.id===id);
 const textArea=(label,key,value='')=>`<label>${label}<textarea name="${key}" maxlength="4000">${esc(value||'')}</textarea></label>`;
 const num=(label,key,value=0,step='0.01',max='999999999.99')=>field(label,key,'number',value,'min="0" max="'+max+'" step="'+step+'"');
 const optional=(label,key,value='')=>field(label,key,'date',value||'','',false);
 if(act==='mgKpi'){
  const k=M.kpi.find(x=>x.uid===id&&x.month===month);
  title='Индивидуальный KPI · '+uname(id);extra={op:'kpi',uid:id,month,revision:k?.revision||0};
  fields=num('План поступлений, ₽','receipts',(k?.receipts||0)/100)+num('Договоры','contracts',k?.contracts||0,'1')+num('Первые консультации','consultations',k?.consultations||0,'1')+num('Выполненные услуги','services',k?.services||0,'1')+'<p class="report-note">0 — показатель не задан. Факт рассчитывается из CRM.</p>';
 }else if(act==='mgRecurring'){
  title='Регулярный расход';extra={op:'recurringExpense'};
  fields=field('Название','title','text','','maxlength="160"')+options('Категория','kind',['Аренда','Налоги и взносы','Прочее'].map(x=>[x,x]),'Аренда')+field('Сумма, ₽','amount','number','','min="0.01" step="0.01"')+field('День месяца','day_of_month','number',1,'min="1" max="31" step="1"')+field('Начало','starts','month',S.date.slice(0,7),'min="'+S.date.slice(0,7)+'"')+field('Окончание (необязательно)','ends','month','','',false)+'<p class="report-note">Создаёт плановые обязательства, не фактические расходы.</p>';
 }else if(act==='mgRecurringStop'){
  const t=(M.recurring||[]).find(x=>x.id===id);if(!t)return;
  title='Остановить регулярный расход';extra={op:'recurringStop',id,revision:t.revision};
  fields='<p>Остановить '+esc(t.title)+' со следующего месяца? Текущие и оплаченные записи сохранятся.</p>';
 }else if(act==='mgObligationPaid'){
  const o=M.obligations.find(x=>x.id===id);if(!o||o.settled||o.kind==='ФОТ')return;
  title='Учесть оплату · '+o.title;extra={op:'obligationPaid',id,revision:o.revision};
  const linked=new Set(M.obligations.map(x=>x.expense_id).filter(Boolean));
  fields=field('Фактическая дата оплаты','paid','date',S.date,'max="'+S.date+'"')+field('Фактическая сумма, ₽','amount','number',o.cents/100,'min="0.01" step="0.01"')+field('Категория расхода','category','text',o.kind==='Прочее'?o.title:o.kind)+options('Если расход уже внесён — выберите его','expense_id',[['','Создать новый расход'],...M.expenses.filter(e=>!linked.has(e.id)).map(e=>[e.id,dt(e.paid)+' · '+e.category+' · '+rub(e.cents)])],'',false)+textArea('Примечание','note',o.title)+'<p class="report-note">Если выбираете существующий расход, дата, сумма и категория должны совпадать. Не вводите оплату дважды. После подтверждения обновите фактический остаток денег.</p>';
 }else if(act==='mgCashBalance'){
  title='Денежный остаток на сегодня';extra={op:'cashBalance',as_of:S.date,revision:M.cash?.revision||0};
  fields=field('Фактический остаток денег, ₽','balance','number',(M.cash?.balance||0)/100,'step="0.01"')+'<p class="report-note">Укажите реальный остаток на счетах и в кассе. Не сумму договоров или задолженности.</p>';
 }else if(act==='mgCashObligation'){
  const o=M.obligations.find(x=>x.id===id);title=o?'Изменить обязательство':'Плановое обязательство';extra={op:'cashObligation',id:o?.id,revision:o?.revision};
  fields=field('Назначение','title','text',o?.title||'','maxlength="160"')+options('Категория','kind',['ФОТ','Аренда','Налоги и взносы','Прочее'].map(x=>[x,x]),o?.kind||'Прочее')+field('Сумма, ₽','amount','number',o?o.cents/100:'','min="0.01" step="0.01"')+field('Срок выплаты','due','date',o?.due||S.date)+`<label><input type="checkbox" name="settled" ${o?.settled?'checked':''}> Исполнено (учтено в денежном остатке)</label>`;
 }else if(act==='mgAutoRoles'){
  title='Распознать должности';extra={op:'salaryAutoRoles'};
  fields='<p>CRM распознает точные названия должностей МП, колл-менеджера и юриста в заполненных кадровых карточках. Индивидуальные ставки и оклады не меняются. Нераспознанные должности нужно указать отдельно.</p>';
 }else if(act==='mgProduct'){
  const product=(M.products||[]).find(p=>p.id===id);
  title=product?'Изменить услугу':'Добавить услугу';extra={op:'product',id:product?.id,revision:product?.revision};
  fields=field('Название услуги','name','text',product?.name||'','maxlength="160"')+options('Тип услуги','kind',[['','Не указан'],['court','Судебное'],['pretrial','Досудебное'],['other','Другое']],product?.kind||'',false)+field('Прямая себестоимость, ₽ (без премий)','cost','number',product?.cost_cents==null?'':product.cost_cents/100,'min="0" step="0.01"',false)+'<p class="report-note">Пусто — нет данных; 0 — подтверждённая нулевая прямая себестоимость. Уже зафиксированная себестоимость договоров не меняется.</p>';
 }else if(act==='mgContractProduct'){
  const c=S.contracts.find(c=>c.id===id);if(!c)return;
  const a=(M.contractProducts||[]).find(a=>a.contract===id);
  title='Услуга · '+cname(c.client);extra={op:'contractProduct',contract:id,revision:a?.revision||0};
  fields='<p>Сумма продажи автоматически из договора: <b>'+rub(sum(S.dues.filter(d=>d.contract===id),'cents'))+'</b></p>'+options('Услуга','product',[['','Не классифицировано'],...(M.products||[]).map(p=>[p.id,p.name])],a?.product||'',false)+'<label><input type="checkbox" name="refreshCost"> Обновить ранее зафиксированную себестоимость из справочника</label><p class="report-note">Один договор — одна услуга. Сумму продажи повторно вводить не нужно.</p>';
 }else if(act==='mgSalaryRole'){
  const role=(M.salaryRoles||[]).find(r=>r.uid===id&&r.month===month);
  title='Должности и совмещение · '+uname(id);extra={op:'salaryRole',uid:id,month,revision:role?.revision||0};
  fields=salaryRoleFields('Все должности с '+month,'scheme',inferredSalaryScheme(salaryProfile(S,id,month)))+'<fieldset class="salary-role-picker"><legend>Оклад за '+month+'</legend>'+[['mp',50000],['lawyer',60000]].map(([k,n])=>'<label class="salary-role-option"><input type="checkbox" name="base_role" value="'+k+'" '+((role?.base_roles!=null?role.base_roles.split(',').includes(k):salaryPreview(S,id,month,k)?.base>0)?'checked':'')+'><span>'+esc(motivationRoles[k])+' · '+n.toLocaleString('ru-RU')+' ₽</span></label>').join('')+('<label class="salary-role-option"><input type="checkbox" name="head_fixed" '+(role?.separate_base?'checked':'')+'><span>Оклад руководителя · 40 000 ₽</span></label>')+'<p class="report-note">Снимите отметку, чтобы убрать оклад. Премии сохраняются. Настройка только на выбранный месяц.</p></fieldset>'+'<p class="report-note">Схема действует с выбранного месяца. Подтверждённые ведомости не изменяются.</p>';
 }else if(act==='mgSalaryPaymentFact'){
  const pay=S.payments.find(p=>p.id===id);if(!pay)return;
  const fact=(M.salaryPaymentFacts||[]).find(x=>x.payment===id);
  title='Вид фактической оплаты';extra={op:'salaryPaymentFact',payment:id,revision:fact?.revision||0};
  fields='<p>'+esc(cname(pay.client))+' · '+dt(pay.paid)+' · '+rub(pay.cents)+'</p>'+num('Из полученной суммы — гонорар успеха, ₽','success',fact?fact.success_cents/100:'','0.01',String(pay.cents/100))+'<p class="report-note">Для обычного платежа укажите 0; для гонорара — фактически полученную часть. Сумма платежа не меняется.</p>';
 }else if(act==='mgSalaryRefund'){
  const pay=S.payments.find(p=>p.id===id);if(!pay)return;
  const refunded=(M.salaryRefunds||[]).filter(r=>r.payment===id).reduce((n,r)=>n+r.cents,0),remaining=pay.cents-refunded;
  if(remaining<=0){toast('Эта оплата уже полностью возвращена');return;}
  title='Фактический возврат клиенту';extra={op:'salaryRefund',payment:id,ref:newRequestId()};
  fields='<p>'+esc(cname(pay.client))+' · исходная оплата '+rub(pay.cents)+' · можно вернуть '+rub(remaining)+'</p>'+field('Дата фактического возврата','paid','date',S.date,'min="'+pay.paid+'" max="'+S.date+'"')+field('Фактически возвращено, ₽','amount','number','','min="0.01" max="'+remaining/100+'" step="0.01"')+textArea('Основание / подтверждение возврата','note')+'<p class="report-note">Учитывается для удержания премии и прибыли ОЮУ. Исходная оплата не удаляется; график обязательств автоматически не меняется.</p>';
 }else if(act==='mgSalaryRefundResolve'){
  const r=(M.salaryRefunds||[]).find(x=>x.id===id);if(!r)return;
  const pay=S.payments.find(p=>p.id===r.payment);if(!pay)return;
  title='Подтверждение первоначальной премии';extra={op:'salaryRefundResolve',id};
  fields='<p>Исходное поступление '+rub(pay.cents)+' · '+dt(pay.paid)+'. Укажите фактическую премию по этому поступлению из ранее подтверждённых документов, а не произвольную ставку.</p>'+num('Первоначально начисленная премия, ₽','original_premium','','0.01',String(pay.cents/100))+field('Источник подтверждения','source','text','','maxlength="1000"')+'<p class="report-note">Сумму удержания по каждому возврату система рассчитает автоматически. Подтверждённые ведомости не переписываются.</p>';
 }else if(act==='mgSalaryProject'){
  const scope=(M.salaryProjectScopes||[]).find(x=>x.month===month);
  const ids=k=>new Set(JSON.parse(scope?.[k]||'[]'));
  const check=(name,id,title,checked)=>'<label class="salary-role-option"><input type="checkbox" name="'+name+'" value="'+id+'" '+(checked?'checked':'')+'> '+esc(title)+'</label>';
  const inPeriod=x=>x.paid&&x.paid.slice(0,7)===month;
  const paidContracts=new Set(S.payments.filter(inPeriod).map(p=>p.contract));for(const a of M.salaryContracts||[])if(a.mp_credit_month===month)paidContracts.add(a.contract);for(const r of M.salaryRefunds||[])if(inPeriod(r))paidContracts.add(r.contract);
  title='Приход и расход ОЮУ · '+month;extra={op:'salaryProjectScope',month,revision:scope?.revision||0};
  fields=options('Состав проекта','mode',[['','Выберите вариант'],['all','Вся эта CRM относится к ОЮУ'],['selected','Только выбранные договоры и расходы']],scope?.mode||'all')+
  '<p class="report-note">Суммы берутся из фактических платежей. В режиме всей CRM ФОТ берётся из предварительных начислений, включая отдельный оклад руководителя; премия за ЧП не входит в собственную базу. Если это не подходит, выберите конкретные записи.</p>'+
  '<details><summary>Договоры с оплатами / возвратами</summary>'+S.contracts.filter(c=>paidContracts.has(c.id)||ids('contracts_json').has(c.id)).map(c=>check('contracts',c.id,cname(c.client)+' · '+c.num,ids('contracts_json').has(c.id))).join('')+'</details>'+
  '<details><summary>Фактические расходы</summary>'+(M.expenses||[]).filter(inPeriod).map(x=>check('expenses',x.id,dt(x.paid)+' · '+x.category+' · '+rub(x.cents),ids('expenses_json').has(x.id))).join('')+'</details>'+
  '<details><summary>Фактические выплаты сотрудникам</summary>'+(M.payments||[]).filter(inPeriod).map(x=>check('payroll',x.id,dt(x.paid)+' · '+uname(x.uid)+' · '+rub(x.cents),ids('payroll_json').has(x.id))).join('')+'</details>'+
  '<label><input type="checkbox" name="confirmed" required> Подтверждаю полный состав фактических приходов и расходов проекта за месяц</label>';
 }else if(act==='mgPayrollAuto'){
  if(S.users.some(u=>u.active&&sequentialPending(u.id,month)&&!M.payroll.some(x=>x.uid===u.id&&x.month===month&&x.confirmed))){toast('Новый порядок расчёта ожидает активации на сервере. Используйте предварительный расчёт в «Премиях».');return;}
  title='Автоматический расчёт ФОТ';extra={op:'payrollAuto',month};
  fields='<p>Сохранить или пересчитать черновики для всех сотрудников с настроенной мотивацией за '+esc(month)+'? Подтверждённые начисления, доплаты, удержания и выплаты сохранятся. Выплаты не производятся.</p>';
 }else if(act==='mgLegalComplete'){
  const c=S.contracts.find(c=>c.id===id);if(!c)return;
  const a=legalCase(c).a,cl=S.clients.find(x=>x.id===c.client);
  const people=S.users.filter(u=>can('admin','lead')?(u.active||S.management?.personnel?.some(p=>p.uid===u.id&&p.employment!=='Уволен')):u.id===S.me.id);
  const selected=a?.lawyer_uid||(people.some(u=>u.id===cl?.owner)?cl.owner:people.length===1?people[0].id:'');
  title='Юрист выполнил · '+cname(c.client);extra={op:'legalComplete',contract:id,revision:a?.revision||0};
  fields=options('Юрист','lawyer_uid',[['','Выберите юриста'],...people.map(u=>[u.id,u.name])],selected)+options('Тип дела','kind',[['','Выберите тип'],['court','Судебное'],['pretrial','Досудебное']],a?.kind||'')+field('Фактическая дата взятия дела','taken_on','date',a?.taken_on||a?.accepted_on||'','max="'+S.date+'"')+field('Дата выполнения','completed_on','date',S.date,'max="'+S.date+'"')
 }else if(act==='mgLegalCase'){
  const c=S.contracts.find(c=>c.id===id);if(!c)return;
  const a=legalCase(c).a,cl=S.clients.find(x=>x.id===c.client);
  const people=S.users.filter(u=>u.active||S.management?.personnel?.some(p=>p.uid===u.id&&p.employment!=='Уволен'));
  const selected=a?.lawyer_uid||(people.some(u=>u.id===cl?.owner)?cl.owner:'');
  title='Получатель юридической премии · '+cname(c.client);extra={op:'legalCase',contract:id,revision:a?.revision||0};
  fields='<p>Договор от '+dt(c.signed_on)+' · '+rub(sum(S.dues.filter(d=>d.contract===id),'cents'))+'</p>'+options('Получатель премии / юрист','lawyer_uid',[['','Не назначен'],...people.map(u=>[u.id,u.name])],selected,false)+options('Тип дела','kind',[['','Не указан'],['court','Судебное'],['pretrial','Досудебное']],a?.kind||'',false)+optional('Дата взятия дела юристом','taken_on',a?.taken_on||a?.accepted_on)+optional('Судебное: дата взятия дела', 'accepted_on',a?.accepted_on)+optional('Судебное: дата достижения результата', 'result_on',a?.result_on)+options('Исход судебного дела','court_outcome',[['','Не подтверждён'],['won','Победа в суде'],['lost','Проигрыш'],['other','Иной результат']],a?.court_outcome||'',false)+optional('Досудебное: дата выполнения работы', 'pretrial_on',a?.pretrial_on)+'<p class="report-note">Дата результата или выполнения отмечает дело завершённым. Указывайте только подтверждённые этапы; премия рассчитывается по фактическим поступлениям, а не по дате завершения. Ранние оплаты относятся к месяцу взятия дела, последующие — к месяцу поступления. Суммы повторно вводить не нужно.</p>';
 }else if(act==='mgSalaryContract'){
  const c=S.contracts.find(c=>c.id===id);if(!c)return;
  const a=(M.salaryContracts||[]).find(a=>a.contract===id);
  const people=scheme=>[['','Не назначен'],...S.users.filter(u=>salaryHasRole(S,u.id,S.date.slice(0,7),scheme)).map(u=>[u.id,u.name])];
  title='Мотивация по договору · '+cname(c.client);extra={op:'salaryContract',contract:id,revision:a?.revision||0};
  fields='<p>Дата договора: '+dt(c.signed_on)+' · сумма: '+rub(sum(S.dues.filter(d=>d.contract===id),'cents'))+'</p>'+options('МП (если не назначен — текущий ответственный)','mp_uid',people('mp'),a?.mp_uid||'',false)+options('Колл-менеджер','call_uid',people('call'),a?.call_uid||'',false)+options('Юрист','lawyer_uid',people('lawyer'),a?.lawyer_uid||'',false)+options('Тип дела','kind',[['','Не указано'],['court','Судебное'],['pretrial','Досудебное']],a?.kind||'',false)+optional('Дата взятия дела юристом','taken_on',a?.taken_on||a?.accepted_on)+optional('Судебное: дата взятия дела','accepted_on',a?.accepted_on)+optional('Судебное: дата результата','result_on',a?.result_on)+options('Исход судебного дела','court_outcome',[['','Не подтверждён'],['won','Победа в суде'],['lost','Проигрыш'],['other','Иной результат']],a?.court_outcome||'',false)+optional('Досудебное: дата выполнения работы','pretrial_on',a?.pretrial_on)+'<p class="report-note">Заполняйте только фактически подтверждённые этапы для выбранного типа дела.</p>';
 }else if(act==='mgPersonnel'){
  title='Кадровая карточка · '+uname(id);extra={op:'personnel',uid:id,revision:p?.revision||0,base:(p?.base||0)/100,rate:(p?.rate||0)/100};
  fields=field('Должность','position','text',p?.position||'','maxlength="160"',false)+field('Дата начала работы','started','date',p?.started||S.date,'max="'+S.date+'"')+options('Тип оформления','engagement',['Трудовой договор','ГПХ','ИП','Самозанятый','Другое'].map(x=>[x,x]),p?.engagement||'Трудовой договор')+optional('Начало договора','contract_start',p?.contract_start)+optional('Окончание договора (для ГПХ обязательно)','contract_end',p?.contract_end)+optional('Окончание испытательного срока','probation_end',p?.probation_end)+options('Статус','employment',['Работает','Отсутствует','Уволен'].map(x=>[x,x]),p?.employment||'Работает')+salaryRoleFields('Базовые должности','pay_scheme',inferredSalaryScheme(p),true)+'<p class="report-note">Назначения за конкретный месяц имеют приоритет. Для их изменения используйте кнопку «Должности» в списке сотрудников или ФОТ.</p>'+textArea('Ссылки на документы (закрытое хранилище)','docs',p?.docs)+textArea('Конфиденциальные заметки','notes',p?.notes);
 }else if(act==='mgPayroll'){
  if(sequentialPending(id,month)){toast('Новый порядок расчёта ожидает активации на сервере. Откройте «Премии».');return;}
  title='Начисление · '+uname(id);extra={op:'payroll',uid:id,month,revision:pay?.revision||0};
  const preview=salaryPreview(S,id,month);
  if(preview){
   if(!preview.eligible){toast(preview.warnings.join(' '));return}
   fields='<p><b>'+esc(salarySchemes[preview.scheme])+' · '+esc(month)+'</b></p>'+(preview.parts?table(['Должность','Оклад','Премия','Итого'],preview.parts.map(p=>[esc(salarySchemes[p.scheme]),rub(p.base),rub(p.autoBonus),rub(p.gross)])):'')+statsCards([['Оклад',rub(preview.base),'lime'],['Премия',rub(preview.autoBonus),'mint'],['До корректировок',rub(preview.gross),'sand']])+preview.warnings.map(w=>'<p class="report-note">'+esc(w)+'</p>').join('')+table(['Договор / клиент','Основание','Дата','Сумма фактических поступлений за месяц','Премия'],preview.items.map(item=>[esc(cname(S.contracts.find(c=>c.id===item.contract)?.client)),esc((item.role?item.role+' · ':'')+item.label),dt(item.date),rub(item.basis),rub(item.cents)]),'Нет начисленных премиальных событий за период')+num('Дополнительные премии, ₽','bonus',(pay?.bonus||0)/100)+num('Удержания / корректировки, ₽','deduction',(pay?.deduction||0)/100)+textArea('Примечание','note',pay?.note)+'<label><input type="checkbox" name="confirmed"> Подтвердить расчёт</label>';
  }else{toast('Назначьте должность из утверждённой мотивации');return;
  }

 }else if(act==='mgPayrollReopen'){
  if(!pay)return;title='Открыть начисление для корректировки';extra={op:'payrollReopen',uid:id,month,revision:pay.revision};fields='<p>Выплаты сохранятся. После корректировки необходимо повторно подтвердить начисление.</p>';
 }else if(act==='mgPaymentDelete'){
  const payment=M.payments.find(p=>p.id===id);if(!payment)return;
  title='Удалить ошибочную выплату ЗП';extra={op:'payrollPaymentDelete',id:payment.id,ref:payment.ref};
  fields='<p><b>'+esc(uname(payment.uid))+'</b> · '+esc(payment.kind)+' · '+rub(payment.cents)+'<br>Дата выплаты: '+dt(payment.paid)+' · расчётный месяц: '+esc(payment.month)+'</p>'+field('Причина удаления','reason','text','','maxlength="500"')+'<p class="report-note">Отменяется только запись ошибочной выплаты. Начисление зарплаты сохраняется; остаток к выплате и денежные показатели пересчитываются. Реальный банковский перевод не отменяется. Действие останется в журнале.</p><label><input type="checkbox" name="confirm" required> Подтверждаю удаление ошибочной записи</label>';
 }else if(act==='mgPayment'){
  if(sequentialPending(id,month)&&!pay?.confirmed){toast('Сначала необходимо активировать новую серверную формулу.');return;}
  if(!pay)return;title='Учесть выплату · '+uname(id);extra={op:'payrollPayment',uid:id,month,ref:newRequestId()};
  fields='<p>Остаток к выплате: <b>'+rub(pay.net-payrollPaid(id,month))+'</b></p>'+options('Тип выплаты','kind',['Аванс','Зарплата','Прочая выплата'].map(x=>[x,x]),'Аванс')+field('Сумма, ₽','amount','number','','min="0.01" step="0.01" max="'+(pay.net-payrollPaid(id,month))/100+'"')+field('Фактическая дата','paid','date',S.date,'max="'+S.date+'"')+textArea('Комментарий','note');
 }else if(act==='mgGoal'){
  title=g?'Редактировать цель':'Новая цель месяца';extra={op:'goal',month,id:g?.id,revision:g?.revision};
  fields=field('Название цели','title','text',g?.title||'','maxlength="300"')+options('Ответственный','owner',members(),g?.owner||S.me.id)+options('Показатель','kind',Object.entries(managementGoalKinds),g?.kind||'manual')+num('Целевое значение (рубли для поступлений, иначе целое число)','target',g?(g.kind==='receipts'?g.target/100:g.target):1)+num('Факт (только для ручного показателя)','actual',g?.kind==='manual'?g.actual:0,'1')+field('Единица измерения','unit','text',g?.unit||'','maxlength="40"',false)+field('Срок','due','date',g?.due||shiftDays(end,-1),'min="'+month+'-01" max="'+shiftDays(end,-1)+'"')+textArea('Промежуточные этапы','milestones',g?.milestones)+textArea('Комментарий / результат','note',g?.note);
 }else if(act==='mgGoalClose'){
  if(!g)return;title='Зафиксировать итог цели';extra={op:'goalClose',id,revision:g.revision};fields='<p>Фактический результат будет сохранён как итог и больше не будет пересчитываться.</p>';
 }else if(act==='mgExpense'){
  title='Учесть расход';extra={op:'expense',ref:newRequestId()};fields=field('Категория','category','text','','maxlength="160"')+field('Сумма, ₽','amount','number','','min="0.01" step="0.01"')+field('Фактическая дата','paid','date',S.date,'max="'+S.date+'"')+textArea('Примечание','note');
 }else return;
 act='management';
}
if(act==='plannerInternal'||act==='plannerClient'){
 const internal=act==='plannerInternal',month=(plannerMonth||S.date).slice(0,7),date=plannerDay?.startsWith(month)?plannerDay:S.date.startsWith(month)?S.date:month+'-01';
 title=internal?'Новый планинг':'Новая задача клиенту';
 extra=internal?{internal:true}:{};
 fields=(internal?'':customers(''))+field('Что нужно сделать','title')+options('Исполнитель','owner',can('admin','lead')?taskMembers():[[S.me.id,S.me.name]],can('admin','lead')&&plannerOwner?Number(plannerOwner):S.me.id)+field('Дата','due','date',date)+field('Время (необязательно)','scheduled_time','time','','',false);
 act='task';
}

if(act==='reviewDebt'){
 const d=S.dues.find(x=>x.id===id);if(!d||!d.balance||!can('admin','lead'))return;
 const r=(S.debtReviews||[]).find(x=>x.inst===id);
 title='Контроль руководителя · '+cname(d.client);extra={id};
 fields='<p>Остаток: <b>'+rub(d.balance)+'</b></p>'+field('Причина неоплаты','reason','text',r?.reason||'','maxlength="1000"')+field('Следующее действие','next_action','text',r?.next_action||'','maxlength="1000"')+field('Дата следующей проверки','next_date','date',r?.next_date>S.date?r.next_date:shiftDays(S.date,1),'min="'+shiftDays(S.date,1)+'"');
}

if(act==='overview'){title='Мой обзор';overviewDraft=JSON.parse(JSON.stringify(S.overview||defaultOverview));fields=overviewWidgetFields()}
if(act==='createClient'||act==='editClient'){const c=S.clients.find(x=>x.id===id)||{};title=c.id?'Редактирование Клиента':'Новый Клиент';extra={id,version:c.version};fields=field('Название','name','text',c.name)+(!c.id&&can('admin','lead')?field('Дата добавления клиента','created_on','date',S.date,'max="'+S.date+'"')+'<small class="muted">Можно указать прошлую дату. Клиент попадёт в отчёт за соответствующий месяц.</small>':'')+`<label>Контакт<input name="contact" maxlength="500" value="${esc(contactText(c))}"></label><label>Ссылки <small class="muted">По одной ссылке на строку</small><textarea name="links" maxlength="4200">${esc(c.links?.join('\n')||'')}</textarea></label>`+options('Ответственный','owner',S.users.filter(u=>u.active||u.id===c.owner||S.management?.personnel?.some(p=>p.uid===u.id&&p.employment!=='Уволен')).map(u=>[u.id,u.name]),c.owner||S.me.id)+options('Статус','status',['Активный','Потенциальный','Услуга выполнена','Архив'].map(x=>[x,x]),c.status)+options('Ярлык','label',[['','Без ярлыка'],...Object.entries(S.clientLabels)],c.label||'',false)+field('Дата первой проведённой консультации','consulted_on','date',c.consulted_on||'','max="'+S.date+'"',false)+field('Источник клиента','lead_source','text',c.lead_source||'','maxlength="160"',false)+field('Причина отказа (если есть)','decline_reason','text',c.decline_reason||'','maxlength="300"',false)}
if(act==='contract'){title='Новый договор';fields=customers(id)+field('Дата договора','signed','date',S.date,`max="${S.date}"`)+contractSchedule()}
if(act==='clientAmounts'){
 const v=S.clientValues.find(row=>row.client===id);
 const c=S.clients.find(row=>row.id===id);
 const display=value=>value==null?'':value/100;
 const signed=v?.signed_on||c.created_on||S.date;
 title='Суммы договора';extra={client:id,revision:v?.revision??0};
 fields=field('Сумма договора, ₽','agreed','number',display(v?.agreed),'min="0.01" step="0.01"')
  +field('Дата договора','signed','date',signed,`max="${S.date}"`)
  +field('Первый платёж, ₽','advance','number',display(v?.advance),'min="0" step="0.01"',false)
  +field('Дата первого платежа','paid','date',v?.paid_on||signed,`max="${S.date}"`,false)
  +'<p class="muted">Первый платёж будет учтён в поступлениях. Остаток попадёт в дебиторку. Срок остатка можно назначить в графике платежей.</p>';
}
if(act==='deleteContract'||act==='deletePayment'){
 if(!can('admin'))return;
 const isContract=act==='deleteContract';
 const record=(isContract?S.contracts:S.payments).find(row=>row.id===id);
 if(!record)return;
 title=isContract?'Удаление договора':'Удаление платежа';
 extra={id,revision:record.revision};
 const dues=isContract?S.dues.filter(d=>d.contract===id):[];
 const payments=isContract?S.payments.filter(p=>p.contract===id):[];
 fields='<div class="delete-warning"><strong>'+ (isContract?'Договор от '+dt(record.signed_on):'Платёж '+rub(record.cents)+' от '+dt(record.paid))+'</strong><p>'+ (isContract?'Из учёта будут исключены '+dues.length+' взн. на '+rub(sum(dues,'cents'))+' и '+payments.length+' плат. на '+rub(sum(payments,'cents'))+'. Связанные напоминания закроются.':'Задолженность увеличится на '+rub(record.cents)+'.')+'</p><p>История операции сохранится. Восстановление через интерфейс недоступно.</p></div><label class="delete-confirm"><input type="checkbox" name="confirm" required> Подтверждаю удаление</label>';
}
if(act==='editContractDate'){const c=S.contracts.find(row=>row.id===id);title='Изменить дату договора';extra={id,revision:c.revision};fields=field('Дата договора','signed','date',c.signed_on||S.date,'max="'+S.date+'"');}
if(act==='editContract'){
 const c=S.contracts.find(row=>row.id===id);
 title='Изменить сумму и график';extra={id,revision:c.revision};
 fields=field('Дата договора','signed','date',c.signed_on||S.date,`max="${S.date}"`)+contractSchedule(S.dues.filter(d=>d.contract===c.id),c);extra.versions=S.dues.filter(d=>d.contract===c.id).map(d=>({id:d.id,revision:d.revision,balance:d.balance}));
}
if(act==='editPayment'){
 const p=S.payments.find(row=>row.id===id),d=S.dues.find(row=>row.id===p.inst);
 title='Исправить оплату';extra={id,revision:p.revision};
 fields=field('Фактическая дата','paid','date',p.paid,`max="${S.date}"`)
  +field('Сумма, ₽','amount','number',p.cents/100,`min="0.01" step="0.01" max="${(p.cents+d.balance)/100}"`)
  +'<p class="muted">Сумма изменит остаток по этому взносу. Исправление появится в истории.</p>';
}
if(act==='editTask'){
 const t=S.tasks.find(row=>row.id===id);
 title='Изменить задачу';extra={id,revision:t.revision};
 fields=field('Что нужно сделать','title','text',t.title)+options('Исполнитель','owner',taskMembers(),t.owner)
  +field('Срок','due','date',t.due)+field('Время (необязательно)','scheduled_time','time',t.scheduled_time||'','',false)+options('Статус','done',[[0,'Открыта'],[1,'Выполнена']],t.done);
}
if(act==='editUser'){
 const u=S.users.find(row=>row.id===id);
 title='Изменить данные сотрудника';extra={id,oldName:u.name,oldLogin:u.login};
 fields=field('Имя','name','text',u.name)+field('Логин (латиница)','login','text',u.login)
  +'<p class="muted">При смене логина сотруднику потребуется войти заново.</p>';
}
if(act==='editDue'||act==='addDue'){
 const d=S.dues.find(x=>x.id===id);
 const c=S.contracts.find(x=>x.id===id);
 const edit=act==='editDue';
 title=edit?'Изменить взнос':'Новый взнос';
 extra=edit?{inst:id,revision:d.revision}:{contract:id};
 fields=`<p>Договор клиента${edit?' · Уже оплачено '+rub(d.cents-d.balance):''}</p>`+
  field('Срок платежа','due','date',edit?d.due:S.date,'',!edit)+field('Сумма, ₽','amount','number',edit?d.cents/100:'','step="0.01" min="'+(edit?Math.max(.01,(d.cents-d.balance)/100):.01)+'"');
 if(edit&&d.promise)fields+='<p class="muted">При переносе срока дату следующего платежа нужно будет указать заново.</p>';
}
if(act==='plan'){
 const {start,label,plan}=periodValues(reportMode,reportDate||S.date);
 title='План команды';extra={period:reportMode,starts:start,revision:plan?.revision??0};
 fields=`<p>${esc(label)}</p>`+field('Цель по поступлениям, ₽','amount','number',plan?plan.cents/100:0,'min="0" step="0.01"')+field('Цель по новым Клиентам','clients','number',plan?.clients??0,'min="0" step="1"')+'<p class="muted">Общий план виден всем сотрудникам.</p>';
}
if(act==='payment'||act==='promise'){const d=S.dues.find(x=>x.id===id);extra={inst:id};title=act==='payment'?'Регистрация оплаты':'Следующий платёж';fields=`<p>${esc(cname(d.client))}<br>Остаток ${rub(d.balance)}</p>`;if(act==='payment'){extra.ref=newRequestId();fields+=field('Фактическая дата','paid','date',S.date,`max="${S.date}"`)+field('Сумма, ₽','amount','number','','step="0.01" min="0.01" max="'+d.balance/100+'"')+field('Из суммы — гонорар успеха, ₽','success','number','0','min="0" step="0.01" max="'+d.balance/100+'"')}else fields+=field('Дата следующего платежа','promise','date',S.date)}
if(act==='comment'||act==='editComment'){
 const c=act==='editComment'?S.comments.find(row=>row.id===id):null;
 title=c?'Изменить комментарий':'Комментарий';
 extra=c?{id,revision:c.revision}:{client:id};
 fields=`<label>Текст<textarea name="body" required maxlength="4000">${esc(c?.body||'')}</textarea></label>`;
}
if(act==='task'&&!title){title='Новая задача';fields=customers(id)+field('Что нужно сделать','title')+options('Исполнитель','owner',can('admin','lead')?taskMembers():[[S.me.id,S.me.name]],S.me.id)+field('Срок','due','date',S.date)+field('Время (необязательно)','scheduled_time','time','','',false)}
if(act==='user'){title='Новый сотрудник';fields=field('ФИО','name')+field('Должность','position')+options('Доступ к CRM','account',[['no','Без доступа'],['yes','С доступом']],'no')+'<div id="employeeCredentials" hidden>'+field('Логин (латиница)','login','text','','',false)+field('Пароль (от 12 символов)','password','password','','autocomplete="new-password"',false)+options('Роль доступа','role',Object.entries(S.roles),'staff')+'</div>'+salaryRoleFields('Должности для расчёта премий','scheme','manual',true)}
if(act==='access'){const u=S.users.find(x=>x.id===id);title='Доступ · '+u.name;extra.id=id;fields=options('Роль','role',Object.entries(S.roles),u.role)+options('Учётная запись','active',[[1,'Активна'],[0,'Отключена']],u.active)}
if(act==='settings'){title='Сроки напоминаний';fields=[['За сколько дней до платежа','early'],['Повтор при просрочке, дней','repeat'],['Контроль руководителя, дней','escalate']].map(([l,k])=>field(l,k,'number',S.settings[k],'min="1" max="90"')).join('')}
if(act==='password'){title='Смена пароля';fields=field('Текущий пароль','old','password')+field('Новый пароль','password','password','','minlength="12" autocomplete="new-password"')}
const destructive=act==='deleteContract'||act==='deletePayment';$('#submit').textContent=destructive?'Удалить':'Сохранить';$('#submit').classList.toggle('danger-solid',destructive);$('#modalTitle').textContent=title;$('#fields').innerHTML=fields;$('#error').textContent='';saving={act,extra};modal.showModal();modal.classList.toggle('schedule-dialog',['contract','editContract'].includes(act));if(['contract','editContract'].includes(act)){updateSchedule();$('#another').onclick=()=>{const list=$('#schedule');if(list.children.length>=240)return;const lastRow=list.lastElementChild,last=lastRow.querySelector('[name=due]').value||S.date;
const priorAnchor=lastRow.dataset.monthAnchor;
const anchor=priorAnchor&&last===lastRow.dataset.autoDue?Number(priorAnchor):Number(last.slice(8));
const nextMonth=shiftMonth(last,1),lastDay=new Date(Date.UTC(Number(nextMonth.slice(0,4)),Number(nextMonth.slice(5,7)),0)).getUTCDate();
const next=nextMonth.slice(0,7)+'-'+String(Math.min(anchor,lastDay)).padStart(2,'0');
list.insertAdjacentHTML('beforeend',line(next));list.lastElementChild.dataset.monthAnchor=String(anchor);list.lastElementChild.dataset.autoDue=next;updateSchedule();list.lastElementChild.querySelector('[name=due]').focus()};$('#scheduleGenerate').onclick=generateSchedule;}
}
$('#cancel').onclick=$('#close').onclick=()=>modal.close();
$('#form').onsubmit=async e=>{
 e.preventDefault();if(busy)return;
 busy=true;$('#submit').disabled=true;
 const {act,extra}=saving;
 try{
  const data={...Object.fromEntries(new FormData(e.target)),...extra};
  if(act==='user'){data.directory=data.account!=='yes';data.scheme=salaryRoleScheme(new FormData(e.target).getAll('salary_role'));delete data.salary_role;}
  if(act==='management'&&data.op==='payroll'&&sequentialPending(Number(data.uid),data.month))throw Error('Новая формула ещё не активирована на сервере');
  if(act==='management'&&['salaryRole','personnel'].includes(data.op)){
   const k=data.op==='salaryRole'?'scheme':'pay_scheme',roles=new FormData(e.target).getAll('salary_role');
   if(data.op==='salaryRole'&&!roles.length)throw new Error('Выберите должность из утверждённой мотивации');
   data[k]=salaryRoleScheme(roles);delete data.salary_role;if(data.op==='salaryRole'){data.base_roles=new FormData(e.target).getAll('base_role');delete data.base_role;data.separate_base=new FormData(e.target).has('head_fixed')?40000:0;delete data.head_fixed;}
  }
  if(act==='management'&&data.op==='salaryProjectScope'){
   const f=new FormData(e.target);
   for(const k of ['contracts','expenses','payroll'])data[k]=f.getAll(k);
   data.confirmed=data.confirmed==='on';
  }
  if(act==='management'&&data.op==='payroll')data.confirmed=data.confirmed==='on';
  if(act==='management'&&data.op==='payrollPaymentDelete')data.confirm=data.confirm==='on';
  if(act==='management'&&data.op==='contractProduct')data.refreshCost=data.refreshCost==='on';
  if(act==='management'&&data.op==='cashObligation')data.settled=data.settled==='on';
  if(['contract','task'].includes(act)&&!data.internal&&!S.clients.some(c=>String(c.id)===String(data.client)))throw new Error('Выберите клиента из результатов поиска');
  if(['contract','editContract'].includes(act)){data.rows=[...e.target.querySelectorAll('.schedule')].map(row=>({id:row.dataset.id||undefined,due:row.querySelector('[name=due]').value,amount:row.querySelector('[name=amount]').value}));if(data.signed&&data.rows.some((r,i)=>r.due&&r.due<data.signed&&(!r.id||$('#schedule').children[i].dataset.originalDue!==r.due)))throw new Error('Дата платежа не может быть раньше даты договора');if(!scheduleCents(data.total)||data.rows.reduce((n,r)=>n+scheduleCents(r.amount),0)!==scheduleCents(data.total))throw new Error('Сумма графика должна совпадать с суммой договора');delete data.due;delete data.amount;}
  if(act==='deleteContract'||act==='deletePayment')data.confirm=data.confirm==='on';
  if(act==='access')data.active=data.active==='1';
  if(act==='editTask')data.done=data.done==='1';
  if(act==='overview'){data.metrics=overviewDraft.metrics;data.panels=overviewDraft.panels;data.period=overviewDraft.period;data.scope=overviewDraft.scope;}
  let result;
  try{result=await api(act==='editContractDate'?'editContract':act,data)}
  catch(error){
   if(act!=='overview'||!error.temporary)throw error;
   const actual=await api('state');
   const wanted={period:data.period,scope:data.scope,metrics:data.metrics,panels:data.panels};
   if(JSON.stringify(actual.overview)!==JSON.stringify(wanted))throw error;
   result={client:null};S=actual;
  }
  modal.close();
  if(act==='password'){endSession();toast('Пароль изменён. Войдите снова.')}
  else{
   if(act==='overview'){homePeriod=homeScope=homeDate=''}
   toast(act==='deleteContract'||act==='deletePayment'?'Удалено · учёт обновлён':'Сохранено');
   await refreshAfterWrite(act==='createClient'?result.client:null);
  }
 }catch(error){if(modal.open)$('#error').textContent=error.message}
 finally{busy=false;$('#submit').disabled=false}
};
$('#fields').ondragstart=e=>{const row=e.target.closest('.widget-setting');if(saving?.act!=='overview'||!row)return;dragWidget={group:row.dataset.widgetGroup,index:Number(row.dataset.widgetIndex)};e.dataTransfer.setData('text/plain','widget');e.dataTransfer.effectAllowed='move';row.classList.add('widget-dragging')};
$('#fields').ondragover=e=>{const row=e.target.closest('.widget-setting');if(dragWidget&&row?.dataset.widgetGroup===dragWidget.group){e.preventDefault();e.dataTransfer.dropEffect='move'}};
$('#fields').ondrop=e=>{const row=e.target.closest('.widget-setting');if(!dragWidget||row?.dataset.widgetGroup!==dragWidget.group)return;e.preventDefault();const {group,index}=dragWidget,j=Number(row.dataset.widgetIndex),items=overviewDraft[group];items.splice(j,0,items.splice(index,1)[0]);dragWidget=null;$('#overview-'+group).outerHTML=overviewWidgetList(group,items,group==='metrics'?metricLabels:panelLabels);animateResults($('#overview-'+group))};
$('#fields').ondragend=()=>{dragWidget=null;$('#fields').querySelectorAll('.widget-dragging').forEach(e=>e.classList.remove('widget-dragging'))};
$('#fields').oninput=e=>{
 if(e.target.name==='account'&&saving?.act==='user'){const el=$('#employeeCredentials');el.hidden=e.target.value!=='yes';for(const input of el.querySelectorAll('input'))input.required=!el.hidden;return;}
 if(e.target.name==='salary_role'){const count=$('#salaryRoleCount');if(count)count.textContent='Выбрано должностей: '+$('#fields').querySelectorAll('[name=salary_role]:checked').length;return;}
 if(saving?.act==='management'&&saving.extra?.op==='obligationPaid'&&e.target.name==='expense_id'){
  const item=S.management.expenses.find(x=>x.id===Number(e.target.value));
  if(item){$('#fields [name=paid]').value=item.paid;$('#fields [name=amount]').value=item.cents/100;$('#fields [name=category]').value=item.category}
  return;
 }

 if(['contract','editContract'].includes(saving?.act)){updateSchedule();return}
 if(saving?.act!=='overview')return;
 const control=e.target,{overviewGroup,overviewKey}=control.dataset;
 if(overviewGroup)overviewDraft[overviewGroup].find(item=>item.key===overviewKey).shown=control.checked;
 else if(['period','scope'].includes(control.name))overviewDraft[control.name]=control.value;
};
$('#fields').onclick=e=>{
 if(['contract','editContract'].includes(saving?.act)){const remove=e.target.closest('.schedule-remove');if(remove&&!remove.disabled&&$('#schedule').children.length>1){remove.closest('.schedule').remove();updateSchedule()}return}
 if(saving?.act!=='overview')return;
 const b=e.target.closest('button');
 if(!b)return;
 if(b.id==='overviewReset'){overviewDraft=JSON.parse(JSON.stringify(defaultOverview));$('#fields').innerHTML=overviewWidgetFields();return}
 const group=b.dataset.order;
 if(!group)return;
 const items=overviewDraft[group],i=Number(b.dataset.index),j=i+Number(b.dataset.step);
 if(j<0||j>=items.length)return;
 [items[i],items[j]]=[items[j],items[i]];
 const labels=group==='metrics'?metricLabels:panelLabels;
  $('#overview-'+group).outerHTML=overviewWidgetList(group,items,labels);
 animateResults($('#overview-'+group).children[j]);
 $('#overview-'+group).querySelector(`[data-index="${j}"]:not(:disabled)`)?.focus();
};
root.onclick=async e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,id=Number(b.dataset.id);
 try{
  switch(a){
   case 'legalComplete':{
    if(busy||!can('admin','lead','staff'))return;
    const c=S.contracts.find(c=>c.id===id);if(!c)return;
    const {a,completed}=legalCase(c);if(completed)return;
    {openForm('mgLegalComplete',id);return}
    busy=true;b.disabled=true;
    try{await api('management',{op:'legalComplete',contract:id,revision:a.revision});toast('Юрист выполнил · ФОТ обновлён');await refreshAfterWrite();}
    finally{busy=false;b.disabled=false}
    return;
   }
   case 'quickSearch':quickSearch();return;
   case 'plannerDay':plannerDay=b.dataset.date;draw('filters');return;
   case 'plannerShift':plannerMonth=shiftMonth(plannerMonth||S.date,id);plannerDay='';draw('filters');return;
   case 'plannerToday':plannerMonth=plannerDay='';draw('filters');return;
   case 'calendarDay':calendarDay=b.dataset.date;draw('filters');return;
   case 'calendarShift':calendarMonth=shiftMonth(calendarMonth||S.date,id);calendarDay='';draw('filters');return;
   case 'calendarToday':calendarMonth=calendarDay='';draw('filters');return;
   case 'currentMonth':clientMonth=null;search=status=clientOwner=clientLabel=clientDebt=clientContract=clientLinks=clientSort=legalFilter=clientLawyer='';location.hash='clients';draw();return;
   case 'clientPeriod':clientMonth=b.dataset.id;draw('filters');return;
   case 'clientShift':clientMonth=shiftMonth(clientMonth||S.date,id).slice(0,7);draw('filters');return;
   case 'toggleFilters':{
    const key=b.dataset.id,panel=b.closest('.unified-filters'),options=panel.querySelector('.filter-options'),open=!expandedFilters.has(key);
    if(open)expandedFilters.add(key);else expandedFilters.delete(key);
    options.hidden=!open;panel.querySelector('.filter-toggle').setAttribute('aria-expanded',String(open));
    if(open)animateResults(options);return;
   }
   case 'removeFilter':{
    const el=document.getElementById(b.dataset.filterId);if(!el)return;
    if(el.type==='checkbox')el.checked=false;else el.value='';
    el.dispatchEvent(new Event('change',{bubbles:true}));return;
   }
   case 'clearTasks':onlyMine=false;taskOwner='';draw('filters');return;
   case 'clearReports':reportOwner=reportDate='';draw('metrics');return;
   case 'clearClients':search=status=clientOwner=clientLabel=clientDebt=clientContract=clientLinks=clientSort=legalFilter=clientLawyer='';draw('filters');return;
   case 'debtMenu':showDebtMenu(id);return;
   case 'clearDebt':debtOwner=debtMonth=debtClient=debtKind=debtMin='';draw('filters');return;
   case 'clearPayments':paymentOwner=paymentMonth=paymentClient='';draw('filters');return;
   case 'homePeriod':homePeriod=b.dataset.id;homeDate='';draw('metrics');return;
   case 'homeScope':homeScope=b.dataset.id;draw('metrics');return;
   case 'homeShift':{chartMonth='';
    const period=homePeriod||(S.overview||defaultOverview).period;
    const {start}=range(period,homeDate||S.date);
    homeDate=period==='month'?shiftMonth(start,id):shiftDays(start,id*7);draw('metrics');return;
   }
   case 'homeToday':homeDate=chartMonth='';draw('metrics');return;
   case 'notices':{
    noticesOpen=!noticesOpen;b.setAttribute('aria-expanded',String(noticesOpen));
    const panel=$('#noticePanel');panel.hidden=!noticesOpen;panel.classList.toggle('motion-popover',noticesOpen);return;
   }
   case 'trendPoint':{const detail=b.closest('.analytics-trend').querySelector('.analytics-detail');detail.textContent=b.dataset.title;animateResults(detail);return;}
   case 'chartMonth':selectChartMonth(b);return;
   case 'copyContact':{
    const c=S.clients.find(x=>x.id===id),raw=contactText(c).trim();if(!raw)return;
    const value=phoneDisplay(raw)?.copy||raw;
    if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(value);
    else{const tmp=document.createElement('textarea');tmp.value=value;tmp.style.position='fixed';tmp.style.opacity='0';document.body.append(tmp);tmp.select();const ok=document.execCommand('copy');tmp.remove();if(!ok)throw new Error('Не удалось скопировать контакт')}
    b.innerHTML=contactIcon('check');b.classList.add('copied');toast('Контакт скопирован');setTimeout(()=>{if(b.isConnected){b.innerHTML=contactIcon('copy');b.classList.remove('copied')}},1400);return;
   }
   case 'editLinks':openForm('editClient',id);$('#fields [name=links]')?.focus();return;
   case 'exportReport':{
    if(!can('admin','lead'))return;
    b.disabled=true;
    try{
     const period={...range(reportMode,reportDate||S.date),mode:reportMode},owner=reportOwner;
     const data=await api('state'),book=reportWorkbook(managementReport(data,period,owner));
     const url=URL.createObjectURL(book),a=document.createElement('a');a.href=url;a.download='Своя-CRM-отчёт-'+period.start+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
     toast('Отчёт выгружен');
    }catch(error){toast(error.message)}finally{b.disabled=false}
    return;
   }
   case 'agentTopic':agentTopic=b.dataset.id;draw('filters');return;
   case 'agentAsk':await askAssistant(false);return;
   case 'agentModel':await askAssistant(true);return;
   case 'agentClear':agentHistory=[];agentTopic='summary';draw('filters');return;
   case 'mgScenario':cashScenario=b.dataset.id;draw('filters');return;
   case 'overviewFinanceTab':if(!can('admin','lead'))return;managementTab=b.dataset.id;managementMonth=(homeDate||S.date).slice(0,7);location.hash='management';draw('filters');return;
   case 'mgTeamRoles':if(!can('admin','lead'))return;managementMonth=S.date.slice(0,7);openForm('mgSalaryRole',id);return;
   case 'mgTab':managementTab=b.dataset.id;draw('filters');return;
   case 'mgPremiumReset':premiumInputs.delete(premiumCalcKey(managementPeriod().month,id));draw('filters');return;
   case 'mgPayrollDetails':payrollDetailUid=id;draw('filters');return;
   case 'mgShift':managementMonth=shiftMonth((managementMonth||S.date.slice(0,7))+'-01',id).slice(0,7);draw('filters');return;
   case 'mgToday':managementMonth='';draw('filters');return;
   case 'mgExportDetail':{
    if(!can('admin','lead'))return;
    const d=payrollDetailExport;
    if(!d||d.uid!==id||d.month!==managementPeriod().month)throw Error('Откройте расшифровку расчёта');
    const blob=reportWorkbook(d.sheets),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='ЗП-'+d.name+'-'+d.month+'.xlsx';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
   }
   case 'mgExport':{
    if(!can('admin','lead'))return;
    const {month}=managementPeriod(),fresh=await api('state'),M=fresh.management;
    if(!M)throw Error('Доступ ограничен');
    const rows=payrollView(fresh,month).map(v=>[v.u.name,salarySchemes[v.scheme]||'Должность не назначена',v.base===null?'':v.base/100,v.rate==null?'':v.rate/100,v.receipts==null?'':v.receipts/100,v.auto===null?'':v.auto/100,v.bonus/100,v.deduction/100,v.net===null?'':v.net/100,v.paid/100,v.net===null?'':(v.net-v.paid)/100,v.saved?.confirmed?'Подтверждено':v.live?'Авторасчёт':v.saved?'Черновик':'Нет данных']);
    const details=payrollView(fresh,month).flatMap(v=>{
     let c=v.live?v.preview:null;
     if(v.saved?.confirmed&&v.saved.calculation){try{c=JSON.parse(v.saved.calculation)}catch{}}
     return (c?.parts||(v.net==null?[]:[{scheme:v.scheme,base:v.base,autoBonus:v.auto,gross:(v.base||0)+(v.auto||0)}])).map(p=>[v.u.name,month,salarySchemes[p.scheme]||'Должность не назначена',p.base/100,p.autoBonus/100,p.gross/100,v.saved?.confirmed?'Подтверждено':'Предварительно']);
    });
    const blob=reportWorkbook([{name:'По должностям',widths:[30,16,24,18,18,18,24],header:0,rows:[['Сотрудник','Расчётный месяц','Должность','Оклад, ₽','Премия, ₽','Итого, ₽','Статус'],...details]},{name:'Ведомость ФОТ',widths:[30,24,20,15,20,20,20,20,20,20,20,24],header:0,rows:[['Сотрудник','Схема','Оклад, ₽','Процент','Поступления, ₽','Премия, ₽','Доплаты, ₽','Удержания, ₽','К выплате, ₽','Выплачено, ₽','Остаток, ₽','Статус'],...rows]},{name:'Выплаты',widths:[30,18,20,20,45],header:0,rows:[['Сотрудник','Дата','Тип','Сумма, ₽','Комментарий'],...M.payments.filter(p=>p.month===month).map(p=>[uname(p.uid),dt(p.paid),p.kind,p.cents/100,p.note])]}]);
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ФОТ-'+month+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
   }
   case 'reportMode':reportMode=b.dataset.id;draw('metrics');return;
   case 'reportShift':{
    const {start}=range(reportMode,reportDate||S.date);
    reportDate=reportMode==='month'?shiftMonth(start,id):shiftDays(start,id*7);draw('metrics');return;
   }
   case 'reportToday':reportDate='';draw('metrics');return;
   case 'showContract':activeContract=id;draw('metrics');return;
   case 'nav':noticesOpen=false;location.hash=b.dataset.id;return;
   case 'open':noticesOpen=false;activeContract=0;location.hash='client/'+id;return;
   case 'logout':await api('logout',{});endSession();return;
   case 'done':await api('done',{id});await refreshAfterWrite();return;
   default:openForm(a,id);
  }
 }catch(x){toast(x.message)}
};
root.oninput=e=>{if(e.target.dataset.premiumValue){const u=premiumSelected(),month=managementPeriod().month,key=premiumCalcKey(month,u.id),v=premiumInputs.get(key)||premiumCalcDefaults(premiumReview(S,u.id,month));v[e.target.dataset.premiumValue]=e.target.value;premiumInputs.set(key,v);const r=profitPremiumCalculator(v);$('#premiumProfitValue').textContent=r?rub(r.profit):'—';$('#premiumBonusValue').textContent=r?rub(r.premium):'—';return}if(e.target.id==='premiumCaseSearch'){premiumSearch=e.target.value;$('#premiumCasesTable').innerHTML=premiumCaseRows(premiumReview(S,premiumSelected().id,managementPeriod().month));return}if(e.target.id==='search'){search=e.target.value;renderClientRows()}if(e.target.id==='salarySearch'&&$('#salaryContractsTable'))$('#salaryContractsTable').innerHTML=salaryContractsTable(e.target.value)};
function updateMonthFilter(id){
 draw('filters');
 document.getElementById(id)?.focus({preventScroll:true});
}
root.onchange=e=>{
 if(e.target.id==='premiumPerson'){premiumUid=Number(e.target.value);draw('filters');return}
 if(e.target.id==='premiumCaseFilter'){premiumCasesFilter=e.target.value;draw('filters');return}
 if(e.target.id==='premiumCalcMode'){const u=premiumSelected(),month=managementPeriod().month,key=premiumCalcKey(month,u.id),v=premiumInputs.get(key)||premiumCalcDefaults(premiumReview(S,u.id,month));v.mode=e.target.value;premiumInputs.set(key,v);draw('filters');return}
 const {id,value,checked}=e.target;
 switch(id){
  case 'payrollMonth':if(/^\d{4}-\d{2}$/.test(value)){managementMonth=value;draw('filters')}return;
  case 'payrollPerson':payrollDetailUid=Number(value)||0;draw('filters');return;
  case 'clientMonth':clientMonth=value;updateMonthFilter(id);return;
  case 'status':status=value;break;
  case 'clientOwner':clientOwner=value;break;
  case 'clientLabel':clientLabel=value;break;
  case 'clientDebt':clientDebt=value;break;
  case 'clientContract':clientContract=value;break;
  case 'clientLinks':clientLinks=value;break;
  case 'clientSort':clientSort=value;break;
  case 'legalFilter':legalFilter=value;break;
  case 'clientLawyer':clientLawyer=value;break;
  case 'taskOwner':taskOwner=value;onlyMine=false;draw('filters');return;
  case 'debtOwner':debtOwner=value;draw('filters');return;
  case 'debtClient':debtClient=value;draw('filters');return;
  case 'debtMonth':debtMonth=value;updateMonthFilter(id);return;
  case 'mine':onlyMine=checked;if(checked)taskOwner='';draw('filters');return;
  case 'debtKind':debtKind=value;draw('filters');return;
  case 'debtMin':debtMin=e.target.validity.valid?value:'';draw('filters');return;
  case 'paymentOwner':paymentOwner=value;draw('filters');return;
  case 'paymentClient':paymentClient=value;draw('filters');return;
  case 'paymentMonth':paymentMonth=value;updateMonthFilter(id);return;
  case 'plannerOwner':plannerOwner=value;draw('filters');return;
  case 'plannerKind':plannerKind=value;draw('filters');return;
  case 'homeEmployee':homeScope=value;draw('metrics');return;
  case 'reportOwner':reportOwner=value;draw('metrics');return;
  case 'reportDate':reportDate=/^\d{4}-\d{2}-\d{2}$/.test(value)?value:'';draw('metrics');return;
  default:return;
 }
 renderClientRows(true);
};
function dismissNotices(){
 if(!noticesOpen)return;
 noticesOpen=false;
 const panel=$('#noticePanel'),trigger=$('.notice-button');
 if(panel){panel.hidden=true;panel.classList.remove('motion-popover')}
 if(trigger)trigger.setAttribute('aria-expanded','false');
}
document.addEventListener('click',e=>{if(!e.target.closest?.('.notices'))dismissNotices()});
document.addEventListener('keydown',e=>{
 if(e.target?.id!=='agentQuestion'||e.key!=='Enter'||e.isComposing||e.keyCode===229)return;
 e.preventDefault();
 if(e.repeat||agentBusy||!S||!can('admin','lead')||!e.target.value.trim())return;
 void askAssistant(Boolean(e.ctrlKey||e.metaKey));
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')dismissNotices();if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&S){e.preventDefault();if(!document.querySelector('.quick-search[open]'))quickSearch()}});
window.onhashchange=()=>{noticesOpen=false;draw('page')};
window.addEventListener('online',()=>{
 if(S&&!loading)void backgroundRefresh();
 else if($('#retryStart')&&!$('#retryStart').disabled)$('#retryStart').click();
});
document.addEventListener('visibilitychange',()=>{
 if(offline&&!document.hidden)void backgroundRefresh();
});
void start();
