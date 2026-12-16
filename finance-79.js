const total=(rows,field)=>rows.reduce((sum,row)=>sum+row[field],0);

export function financeTotals({dues,payments,date}){
 return {
  agreed:total(dues,'cents'),
  received:total(payments,'cents'),
  balance:total(dues,'balance'),
  overdue:total(dues.filter(row=>row.due&&row.due<date),'balance'),
  undated:total(dues.filter(row=>!row.due),'balance')
 };
}

export function financePeriod(data,start,end){
 const within=date=>Boolean(date&&date>=start&&date<end);
 const signed=new Set(data.contracts.filter(contract=>within(contract.signed_on)).map(contract=>contract.id));
 const contracts=data.dues.filter(due=>signed.has(due.contract));
 const scheduled=data.dues.filter(due=>within(due.due));
 return {
  clients:data.clients.filter(client=>within(client.created_on)).length,
  agreed:total(contracts,'cents'),
  received:total(data.payments.filter(payment=>within(payment.paid)),'cents'),
  balance:total(contracts,'balance'),
  scheduled:total(scheduled,'cents')
 };
}

export function financeScope(data,owner){
 if(!owner)return data;
 const clients=data.clients.filter(client=>client.owner===Number(owner));
 const ids=new Set(clients.map(client=>client.id));
 return {...data,clients,contracts:data.contracts.filter(contract=>ids.has(contract.client)),
  dues:data.dues.filter(due=>ids.has(due.client)),payments:data.payments.filter(payment=>ids.has(payment.client))};
}

export function overviewNumbers(data,period){
 const totals=financeTotals(data);
 const within=date=>Boolean(!period||date&&date>=period.start&&date<period.end);
 const d=period?financePeriod(data,period.start,period.end):{
  clients:data.clients.length,agreed:totals.agreed,received:totals.received,balance:totals.balance,
  scheduled:total(data.dues.filter(row=>row.due),'cents')
 };
 const payments=data.payments.filter(row=>within(row.paid));
 const contractCount=data.contracts.filter(row=>within(row.signed_on)).length;
 const countClients=new Set(payments.map(row=>row.client)).size;
 const debtors=new Set(data.dues.filter(row=>row.balance>0).map(row=>row.client)).size;
 const average=(amount,count)=>count?Math.round(amount/count):null;
 return {
  signed:d.agreed,received:d.received,balance:d.balance,allSigned:totals.agreed,allReceived:totals.received,
  allBalance:totals.balance,overdue:totals.overdue,undated:totals.undated,scheduled:d.scheduled,newClients:d.clients,
  activeClients:data.clients.filter(client=>client.status==='Активный').length,contractCount,paymentCount:payments.length,
  averageDeal:average(d.agreed,contractCount),averagePayment:average(d.received,payments.length),
  averageClient:average(d.received,countClients),averageDebt:average(totals.balance,debtors)
 };
}


export function installmentPlan(cents,count,start,interval='month'){
 if(!Number.isSafeInteger(cents)||cents<1||!Number.isInteger(count)||count<1||count>240||count>cents||!/^\d{4}-\d{2}-\d{2}$/.test(start)||!['month','week','fortnight','monthEnd'].includes(interval))throw new Error('Проверьте сумму, дату и число платежей');
 const anchor=new Date(start+'T00:00:00Z');
 if(!Number.isFinite(anchor.getTime())||anchor.toISOString().slice(0,10)!==start)throw new Error('Некорректная дата');
 const y=anchor.getUTCFullYear(),m=anchor.getUTCMonth(),d=anchor.getUTCDate(),base=Math.floor(cents/count),rem=cents%count;
 return Array.from({length:count},(_,i)=>{
  let date;
  if(interval==='week'||interval==='fortnight')date=new Date(anchor.getTime()+i*(interval==='week'?7:14)*86400000);
  else{
   const first=new Date(Date.UTC(y,m+i,1)),last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
   first.setUTCDate(interval==='monthEnd'&&i>0?last:Math.min(d,last));date=first;
  }
  return {due:date.toISOString().slice(0,10),cents:base+(i<rem?1:0)};
 });
}

// Management report: data are taken from the authenticated CRM snapshot only.
export function managementReport(data,period,owner=''){
 if(!['admin','lead'].includes(data.me.role))throw new Error('Выгрузка доступна руководителю и администратору');
 const source=financeScope(data,owner),within=date=>Boolean(date&&date>=period.start&&date<period.end);
 const name=id=>data.users.find(u=>u.id===id)?.name||'—',client=id=>data.clients.find(c=>c.id===id)?.name||'—';
 const money=n=>n/100,fmt=d=>d?d.slice(0,10).split('-').reverse().join('.'):'—';
 const end=new Date(Date.parse(period.end)-86400000).toISOString().slice(0,10);
 const totals=overviewNumbers(source,period),metrics=financePeriod(source,period.start,period.end);
 const late=d=>d.due&&d.due<data.date,age=d=>d.due?Math.max(0,Math.round((Date.parse(data.date)-Date.parse(d.due))/86400000)):0;
 const critical=d=>d.balance>0&&d.due&&age(d)>=data.settings.escalate;
 const comments=new Map();for(const c of data.comments||[])if(!comments.has(c.client))comments.set(c.client,c);
 const reviews=new Map((data.debtReviews||[]).map(r=>[r.inst,r]));
 const people=data.users.filter(u=>!owner||u.id===Number(owner));
 const tasks=data.tasks.filter(t=>(!owner||t.owner===Number(owner))&&within(t.due));
 const plan=(data.plans||[]).find(p=>p.starts===period.start&&p.period===period.mode);
 const team=financePeriod(data,period.start,period.end);
 return [
 {name:'Сводка',widths:[49,29],header:0,rows:[
 ['Показатель','Значение'],
 ['Период с',fmt(period.start)],['Период по',fmt(end)],['Ответственный',owner?name(Number(owner)):'Вся команда'],['Состояние базы на',fmt(data.date)],
 ['Новые клиенты',metrics.clients],['Договоры за период',totals.contractCount],['Сумма договоров за период, ₽',money(metrics.agreed)],['Фактически поступило за период, ₽',money(metrics.received)],['Платежи за период',totals.paymentCount],
 ['К оплате по графику за период, ₽',money(metrics.scheduled)],['Текущий долг по договорам периода, ₽',money(metrics.balance)],
 ['Общая дебиторка на дату выгрузки, ₽',money(totals.allBalance)],['Просрочено на дату выгрузки, ₽',money(totals.overdue)],['Долг без срока, ₽',money(totals.undated)],['Критический долг, ₽',money(total(source.dues.filter(critical),'balance'))],
 ['Задачи со сроком в периоде',tasks.length],['Из них выполнены на дату выгрузки',tasks.filter(t=>t.done).length],['Из них открыты',tasks.filter(t=>!t.done).length],
 ['Общий план команды по поступлениям, ₽',plan?money(plan.cents):'Не задан'],['Факт всей команды, ₽',money(team.received)],['Общий план по новым клиентам',plan?plan.clients:'Не задан'],['Новые клиенты всей команды',team.clients],
 ['Примечание','Долг — текущий остаток, не исторический срез. Ответственный — текущий владелец клиента.']]},
 {name:'Сотрудники',widths:[30,16,24,24,24,24,20,20,20],header:0,rows:[['Сотрудник','Новые клиенты','Договоры, ₽','Поступило, ₽','Текущий долг, ₽','Просрочено, ₽','Задачи периода','Выполнено','Открыто'],...people.map(u=>{const sc=financeScope(data,u.id),m=financePeriod(sc,period.start,period.end),t=tasks.filter(x=>x.owner===u.id);return [u.name,m.clients,money(m.agreed),money(m.received),money(total(sc.dues,'balance')),money(total(sc.dues.filter(late),'balance')),t.length,t.filter(x=>x.done).length,t.filter(x=>!x.done).length]})]},
 {name:'Платежи',widths:[15,32,28,21],header:0,rows:[['Дата поступления','Клиент','Ответственный','Сумма, ₽'],...source.payments.filter(p=>within(p.paid)).map(p=>[fmt(p.paid),client(p.client),name(source.clients.find(c=>c.id===p.client)?.owner),money(p.cents)])]},
 {name:'Дебиторка',widths:[32,28,16,19,21,21,17,25,42,42,18],header:0,rows:[['Клиент','Ответственный','Дата по графику','Следующий платёж','Сумма взноса, ₽','Остаток, ₽','Дней просрочки','Статус','Последний комментарий','Следующее действие','Дата проверки'],...source.dues.filter(d=>d.balance>0).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')).map(d=>{const r=reviews.get(d.id);return [client(d.client),name(d.owner),fmt(d.due),fmt(d.promise),money(d.cents),money(d.balance),age(d),critical(d)?'Контроль руководителя':late(d)?'Просрочка':d.due?'Ожидается':'Без срока',comments.get(d.client)?.body||'',r?.next_action||'',fmt(r?.next_date)]})]},
 {name:'Задачи',widths:[16,13,28,32,50,20],header:0,rows:[['Срок','Время (МСК)','Исполнитель','Клиент','Задача','Статус'],...tasks.map(t=>[fmt(t.due),t.scheduled_time||'',name(t.owner),t.client?client(t.client):'Внутренний план',t.title,t.done?'Выполнена':t.due<data.date?'Просрочена':'В работе'])]}
 ];
}

// Minimal standards-based XLSX writer, no network requests or external dependencies.
// User-entered text is always written as an inline string, never as an Excel formula.
export function reportWorkbook(sheets){
 const encoder=new TextEncoder(),xml=s=>String(s??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').slice(0,32767).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
 const prolog='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',main='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships';
 const files=[];
 const add=(name,body)=>files.push({name,data:encoder.encode(prolog+body)});
 add('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>');
 add('_rels/.rels','<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
 add('xl/workbook.xml','<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xml(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>');
 add('xl/_rels/workbook.xml.rels','<Relationships xmlns="'+pkg+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>');
 add('xl/styles.xml','<styleSheet xmlns="'+main+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF101010"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFC5DB98"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
 const col=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
 sheets.forEach((s,i)=>{
  const rows=s.rows.map((r,j)=>'<row r="'+(j+1)+'">'+r.map((v,k)=>{const a=col(k)+(j+1),numeric=typeof v==='number'&&Number.isFinite(v),style=j===s.header?' s="1"':numeric&&!Number.isInteger(v)?' s="2"':'';return numeric?'<c r="'+a+'"'+style+'><v>'+v+'</v></c>':'<c r="'+a+'" t="inlineStr"'+style+'><is><t xml:space="preserve">'+xml(v)+'</t></is></c>'}).join('')+'</row>').join('');
  const cols=s.widths.map((w,k)=>'<col min="'+(k+1)+'" max="'+(k+1)+'" width="'+w+'" customWidth="1"/>').join('');
  add('xl/worksheets/sheet'+(i+1)+'.xml','<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+rows+'</sheetData>'+(i&&s.rows.length>1?'<autoFilter ref="A1:'+col(s.rows[0].length-1)+s.rows.length+'"/>':'')+'</worksheet>');
 });
 const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
 const crc=b=>{let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0};
 const chunks=[],central=[];let offset=0,centralSize=0;
 const header=(n,values)=>{const b=new Uint8Array(n),v=new DataView(b.buffer);for(const [at,size,value] of values)size===2?v.setUint16(at,value,true):v.setUint32(at,value,true);return b};
 for(const f of files){const name=encoder.encode(f.name),size=f.data.length,sum=crc(f.data);
  const local=header(30,[[0,4,0x04034b50],[4,2,20],[14,4,sum],[18,4,size],[22,4,size],[26,2,name.length]]);
  const directory=header(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[16,4,sum],[20,4,size],[24,4,size],[28,2,name.length],[42,4,offset]]);
  chunks.push(local,name,f.data);central.push(directory,name);offset+=local.length+name.length+size;centralSize+=directory.length+name.length;
 }
 const end=header(22,[[0,4,0x06054b50],[8,2,files.length],[10,2,files.length],[12,4,centralSize],[16,4,offset]]);
 return new Blob([...chunks,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

// Private management analytics: current-owner attribution and explicitly recorded dates.
export function managementAnalytics(data,start,end){
 if(!['admin','lead'].includes(data.me.role)||!data.management)throw Error('Доступ ограничен');
 const M=data.management,month=start.slice(0,7),within=d=>!!d&&d>=start&&d<end,asOf=d=>!!d&&d<end&&d<=data.date;
 const cohort=data.clients.filter(c=>within(c.created_on)),ids=new Set(cohort.map(c=>c.id));
 const consulted=cohort.filter(c=>asOf(c.consulted_on)),contractIds=new Set(data.contracts.filter(c=>ids.has(c.client)&&asOf(c.signed_on)).map(c=>c.client));
 const paidIds=new Set(data.payments.filter(p=>ids.has(p.client)&&asOf(p.paid)).map(p=>p.client));
 const signed=cohort.filter(c=>contractIds.has(c.id)),paid=signed.filter(c=>paidIds.has(c.id)),completed=cohort.filter(c=>asOf(c.completed_on));
 const converted=consulted.filter(c=>contractIds.has(c.id)&&data.contracts.some(k=>k.client===c.id&&asOf(k.signed_on)&&k.signed_on>=c.consulted_on)).length;
 const group=(rows,key)=>Object.entries(rows.reduce((a,r)=>{const k=key(r);a[k]=(a[k]||0)+1;return a},Object.create(null))).sort((a,b)=>b[1]-a[1]);
 const payrollViews=new Map(payrollView(data,month).map(v=>[v.u.id,v]));
 const employees=data.users.filter(u=>u.active||M.personnel?.some(p=>p.uid===u.id&&p.employment!=='Уволен')||data.clients.some(c=>c.owner===u.id)||M.payroll.some(p=>p.uid===u.id&&p.month===month)).map(u=>{
  const scope=financeScope(data,u.id),m=overviewNumbers(scope,{start,end}),p=M.payroll.find(p=>p.uid===u.id&&p.month===month),k=M.kpi.find(k=>k.uid===u.id&&k.month===month),payView=payrollViews.get(u.id);
  const clients=scope.clients,cons=clients.filter(c=>within(c.consulted_on)).length,services=clients.filter(c=>within(c.completed_on)).length;
  return {id:u.id,name:u.name,receipts:m.received,contracts:m.contractCount,consultations:cons,services,average:m.averageDeal,overdue:m.overdue,base:payView?.net!=null?payView.net+payView.deduction:null,confirmed:!!p?.confirmed,kpi:k||null,expenses:0};
 });
 const expense=total(M.expenses.filter(e=>within(e.paid)),'cents'),income=employees.reduce((n,e)=>n+e.receipts,0);
 if(income>0){
  const shares=employees.map(e=>{const x=expense*e.receipts/income;e.expenses=Math.floor(x);return {e,r:x-e.expenses}}).sort((a,b)=>b.r-a.r||a.e.id-b.e.id);
  let rest=expense-employees.reduce((n,e)=>n+e.expenses,0);
  for(let i=0;i<rest;i++)shares[i%shares.length].e.expenses++;
 }
 employees.forEach(e=>{e.contribution=e.base===null?null:e.receipts-e.base-e.expenses});
 const staleCut=new Date(Date.parse(data.date)-7*86400000).toISOString().slice(0,10),last=new Map();
 for(const c of data.comments){const date=c.at?.slice(0,10);if(date&&(!last.has(c.client)||last.get(c.client)<date))last.set(c.client,date)}
 const stale=data.clients.filter(c=>['Активный','Потенциальный'].includes(c.status)&&c.created_on&&c.created_on<=staleCut&&(last.get(c.id)||c.created_on)<=staleCut&&!data.tasks.some(t=>t.client===c.id&&!t.done&&t.due>=data.date));
 const critical=data.dues.filter(d=>d.balance>0&&d.due&&Math.floor((Date.parse(data.date)-Date.parse(d.due))/86400000)>=data.settings.escalate);
 const reviews=new Map((data.debtReviews||[]).map(r=>[r.inst,r]));
 const pending=critical.filter(d=>!reviews.has(d.id)||reviews.get(d.id).next_date<=data.date);
 const lateTasks=data.tasks.filter(t=>!t.done&&t.due<data.date);
 const days=Math.max(1,Math.round((Date.parse(end)-Date.parse(start))/86400000)),elapsed=Math.max(0,Math.min(days,Math.floor((Date.parse(data.date)-Date.parse(start))/86400000)+1));
 const behind=elapsed>0?employees.filter(e=>e.kpi?.receipts>0&&e.receipts<e.kpi.receipts*elapsed/days):[];
 const goals=M.goals.filter(g=>g.month===month&&!g.closed&&g.due<data.date&&g.actual<g.target);
 return {employees,expense,unallocated:income?0:expense,funnel:{cohort:cohort.length,consulted:consulted.length,signed:signed.length,paid:paid.length,completed:completed.length,converted,withoutConsultation:signed.filter(c=>!c.consulted_on||!asOf(c.consulted_on)).length,sources:group(cohort,c=>c.lead_source||'Не указан'),refusals:group(cohort.filter(c=>c.label==='declined'||c.decline_reason),c=>c.decline_reason||'Не указана')},stale,pending,lateTasks,behind,goals};
}

export function cashForecast(data,horizon=30,includeExpected=true){
 if(!['admin','lead'].includes(data.me.role)||!data.management)throw Error('Доступ ограничен');
 const M=data.management,today=data.date,end=new Date(Date.parse(today)+horizon*86400000).toISOString().slice(0,10);
 const current=M.cash?.as_of===today,opening=current?M.cash.balance:null,rows=[];
 const inflows=new Map(),outflows=new Map();
 const overdue=data.dues.filter(d=>d.balance>0&&(d.promise||d.due)&&(d.promise||d.due)<today);
 const undated=data.dues.filter(d=>d.balance>0&&!(d.promise||d.due));
 for(const d of data.dues){const date=d.promise||d.due;if(d.balance>0&&date>=today&&date<end)inflows.set(date,(inflows.get(date)||0)+d.balance)}
 const obligations=M.obligations.filter(o=>!o.settled);
 for(const o of obligations){const date=o.due<today?today:o.due;if(date<end)outflows.set(date,(outflows.get(date)||0)+o.cents)}
 let balance=opening;
 for(let i=0;i<horizon;i++){const date=new Date(Date.parse(today)+i*86400000).toISOString().slice(0,10),incoming=inflows.get(date)||0,outgoing=outflows.get(date)||0;if(balance!==null)balance+=(includeExpected?incoming:0)-outgoing;rows.push({date,incoming,outgoing,balance})}
 const payrollRemaining=M.payroll.reduce((n,p)=>n+Math.max(0,p.net-total(M.payments.filter(v=>v.uid===p.uid&&v.month===p.month),'cents')),0);
 return {current,opening,rows,expected:total(rows,'incoming'),outgoing:total(rows,'outgoing'),overdue:total(overdue,'balance'),undated:total(undated,'balance'),payrollRemaining,plannedPayroll:total(obligations.filter(o=>o.kind==='ФОТ'&&o.due<end),'cents'),firstGap:rows.find(r=>r.balance!==null&&r.balance<0)||null};
}

export function resolveAssistantQuestion(text,previous='summary'){
 const q=String(text||'').toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9 .?,-]/g,' ').replace(/\s+/g,' ').trim();
 const period=/завтра/.test(q)?'tomorrow':/вчера/.test(q)?'yesterday':/сегодня|за день/.test(q)?'today':/прошл.*недел|предыдущ.*недел/.test(q)?'lastWeek':/недел/.test(q)?'week':/прошл.*месяц|предыдущ.*месяц|месяц назад/.test(q)?'lastMonth':/все время|весь период|с начала работы|за все/.test(q)?'all':'month';
 const months=['январ','феврал','март','апрел','ма[йея]','июн','июл','август','сентябр','октябр','ноябр','декабр'];
 const idx=months.findIndex(m=>new RegExp('(?:^|[^а-я])'+m).test(q)),year=q.match(/(?:^|[^0-9])(20[0-9]{2})(?:[^0-9]|$)/)?.[1];
 const explicitMonth=idx>=0||/месяц|месяце/.test(q);
 const hasPeriod=period!=='month'||explicitMonth;
 const broad=/^(?:(?:а|и|ну|так|итак|тогда) +)*(?:как|что|какие итоги|какие результаты|подведи итоги|покажи итоги|итоги|результаты|обзор|сводка)(?: +(?:прошел|прошла|прошли|закрыли|обстоят|дела|успехи|с|у нас|вышло|получилось|завершился|по|за|в|на|был|было|были|этот|этом|тот|текущем|прошлый|прошлом|прошлого|предыдущий|предыдущем|месяц|месяце|месяца|неделя|неделю|неделе|сегодня|вчера|все|время|[а-я]+))*/.test(q);
 const follow=/^(?:(?:а|и|ну|тогда|так|еще) +)*(?:(?:за|на|в|по) +)?(?:сегодня|вчера|(?:прошл|предыдущ|этом|текущ|этот).*месяц[еа]?|(?:прошл|предыдущ|эт|текущ).*недел[юеиья]|месяц|недел[юя]|все время|весь период)[?!. ]*$/.test(q);
 const historicalTopics=['summary','review','receipts','plan','team','sales','goals','economics'];
 let topic=null;
 if(!q)topic=previous;
 else if(/кассов|разрыв|денежн.*остат|хватит.*денег|ликвид/.test(q))topic='cash';
 else if(/план(?!инг)|выполнен.*процент|процент.*выполн|недовыполн|перевыполн/.test(q)&&!/план.*работ|задач|завтра|кассов|отста|кто|сотрудник|кпи|kpi/.test(q))topic='plan';
 else if(/дебитор|должник|долг|просроч.*плат|взыск|не оплат|не заплат|не внес/.test(q))topic='debt';
 else if(/зарплат|фот|оклад|расход|преми|прибыл|рентабель/.test(q))topic='economics';
 else if(/(?:ожида|будут|будет|предстоит|должн[ыоа]?|запланир|обещан|график).*(?:оплат|платеж|поступ|деньг)|(?:оплат|платеж|поступ).*(?:ожида|будут|будет|завтра|по графику)/.test(q))topic='cash';
 else if(/кто.*(?:лидирует|лучше|больше всего|меньше всего|самый|самая)|рейтинг.*сотрудник/.test(q))topic='team';
 else if(/оплат|платеж|заплат|внесли|взнос|поступлен|поступил|собрал|сбор денег|выручк|пришл[ои].*деньг|деньг.*пришл|сколько.*(?:собра|получ|заработ|принес)|(?:получили|получено|поступило).*денег/.test(q))topic='receipts';
 else if(/ворон|конверс|консультац|отказ|источник|продаж/.test(q))topic='sales';
 else if(/гпх|кадр|продл|испытательн|договор.*сотрудник/.test(q))topic='hr';
 else if(/экономик|рентабель|прибыл|фот|зарплат|расход|теря.*деньг/.test(q))topic='economics';
 else if(/планинг|план.*работ|задач|завтра/.test(q))topic='planning';
 else if(/kpi|кпи|отста|эффектив|команд|сотрудник/.test(q))topic='team';
 else if(/цел|развит/.test(q))topic='goals';
 else if(/новых клиент|новые клиент|сколько.*клиент|сколько.*договор|заключил|подписал|сколько.*сделок/.test(q))topic='review';
 else if(hasPeriod&&broad)topic='review';
 else if(follow||idx>=0&&q.split(' ').length<=4)topic=historicalTopics.includes(previous)&&previous!=='summary'?previous:'review';
 else if(/обзор|сводк|ситуац|отчет|как дел|анализ|итоги|результат/.test(q))topic=hasPeriod?'review':'summary';
 const query=idx>=0?{topic,period:'month',calendarMonth:idx+1,...(year?{year:Number(year)}:{})}:{topic,period};
 return query;
}
export function assistantSelectedMonth(query,selected,today){
 const now=today.slice(0,7);
 if(query.calendarMonth){const mm=String(query.calendarMonth).padStart(2,'0');let year=query.year||Number(now.slice(0,4));if(!query.year&&mm>now.slice(5))year--;return year+'-'+mm;}
 if(query.period==='lastMonth'){const d=new Date(now+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);return d.toISOString().slice(0,7)}
 return selected;
}


// Resolve follow-ups against the last successful answer, never against a failed request.
export function assistantDialogue(text,selected,today,last=null,selectedTopic='summary'){
 const q=String(text||'').trim().toLowerCase().replace(/ё/g,'е');
 const previous=last?.topic||selectedTopic;
 const query=resolveAssistantQuestion(text,previous);
 const named=query.calendarMonth||query.period!=='month'||/месяц|месяце/.test(q);
 const continuation=/^(?:а|и|ну|тогда|так|а еще)\s+|^(?:кто|сколько именно|а сколько|подробнее|почему|за счет чего|как именно|из них)(?:\s|[?!.,]|$)/.test(q);
 const monthOnly=['team','sales','goals','economics','summary'];
 if(!query.topic&&last&&/^(?:а |и |ну )?(?:подробнее|детальнее|почему|за счет чего|сколько именно|сколько|кто|какие клиенты|а сколько)[?!. ]*$/.test(q))query.topic=previous;
 if(!query.topic)return {topic:null,month:selected,period:'month'};
 let month=assistantSelectedMonth(query,selected,today),period=query.period==='lastMonth'?'month':query.period;
 if(!named&&last&&continuation){
  month=last.month;
  period=last.period||'month';
 }
 if(/(?:этот|этом|текущ).*месяц/.test(q)){month=today.slice(0,7);period='month';}
 if(['today','yesterday','tomorrow','week','lastWeek'].includes(period)){
  const d=new Date(today+'T00:00:00Z');
  if(period==='yesterday')d.setUTCDate(d.getUTCDate()-1);
  if(period==='tomorrow')d.setUTCDate(d.getUTCDate()+1);
  if(period==='lastWeek')d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7)-7);
  if(period==='week')d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
  month=d.toISOString().slice(0,7);
 }
 if(query.topic==='cash'&&/оплат|платеж|поступ|взнос/.test(q)&&!/кассов|разрыв|ликвид/.test(q))query.topic='expected';
 if(query.topic==='receipts'&&period==='tomorrow')query.topic='expected';
 if(monthOnly.includes(query.topic)&&period!=='month'){
  if(query.topic==='summary')query.topic='review';
  else return {topic:query.topic,month,period:'month',notice:'Этот показатель доступен помесячно. Показан соответствующий месяц.'};
 }
 return {topic:query.topic,month,period};
}

// Motivation: approved rules only. Monetary amounts are integer kopecks.
export const motivationRoles={mp:'Менеджер по продажам',call:'Колл-менеджер',lawyer:'Юрист',call_head:'Руководитель колл-центра',project_head:'Руководитель проекта ОЮУ'};
const roleKeys=Object.keys(motivationRoles);
export function salaryRoleKeys(scheme){
 if(scheme==='mp_lawyer')return ['mp','lawyer'];
 if(typeof scheme!=='string')return [];
 const parts=scheme.split('+');
 return parts.every(k=>roleKeys.includes(k))&&new Set(parts).size===parts.length?roleKeys.filter(k=>parts.includes(k)):[];
}
export function salaryRoleScheme(keys){
 const selected=roleKeys.filter(k=>keys.includes(k));
 return selected.length===2&&selected.includes('mp')&&selected.includes('lawyer')?'mp_lawyer':selected.join('+')||'manual';
}
export const salarySchemes={auto:'По должности',manual:'Должность не назначена',fixed_salary:'Оклад руководителя',...motivationRoles,mp_lawyer:'Менеджер по продажам + Юрист'};
for(let mask=1;mask<(1<<roleKeys.length);mask++){
 const keys=roleKeys.filter((_,i)=>mask&(1<<i));salarySchemes[salaryRoleScheme(keys)]=keys.map(k=>motivationRoles[k]).join(' + ');
}
export function inferredSalaryScheme(p){
 if(!p)return 'manual';
 const explicit=p.pay_scheme||'manual',keys=salaryRoleKeys(explicit);
 if(keys.length)return salaryRoleScheme(keys);
 if(explicit!=='auto')return 'manual';
 const title=String(p.position||'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
 for(const [k,v] of Object.entries(motivationRoles))if(title===v.toLowerCase().replace(/ё/g,'е'))return k;
 if(['мп','менеджер продаж'].includes(title))return 'mp';
 if(['колл менеджер','call-менеджер','call менеджер','менеджер колл-центра'].includes(title))return 'call';
 if(['юрисконсульт','судебный юрист'].includes(title))return 'lawyer';
 return 'manual';
}
export function salaryProfile(data,uid,month){
 const M=data.management||{},p=(M.personnel||[]).find(x=>x.uid===uid);
 const role=(M.salaryRoles||[]).filter(r=>r.uid===uid&&r.month<=month).sort((a,b)=>b.month.localeCompare(a.month))[0];
 const profile=role?{...p,uid,pay_scheme:role.scheme,role_month:role.month}:p;
 // A manually selected salary role takes precedence over inferred case assignments.
 if(role)return profile;
 const completed=(M.salaryContracts||[]).some(a=>a.lawyer_uid===uid&&lawyerTaken(a)&&lawyerTaken(a).slice(0,7)<=month);
 if(!completed||profile?.employment==='Уволен')return profile;
 const keys=salaryRoleKeys(inferredSalaryScheme(profile));
 if(keys.includes('lawyer'))return profile;
 return {...profile,uid,pay_scheme:salaryRoleScheme([...keys,'lawyer']),inferredLegalOnly:true};
}
export function salaryHasRole(data,uid,month,role){return salaryRoleKeys(inferredSalaryScheme(salaryProfile(data,uid,month))).includes(role);}
export function mpPremium(cents){
 const x=Math.max(0,cents);
 return Math.round((Math.min(x,60000000)*10+Math.min(Math.max(0,x-60000000),40000000)*11+Math.min(Math.max(0,x-100000000),40000000)*12+Math.max(0,x-140000000)*13)/100);
}
export function callPremium(cents){return cents<4000000?100000:cents<=8000000?150000:200000;}
function monthRange(month){return [month+'-01',new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),1)).toISOString().slice(0,10)];}
// Ordinary fees accrue as soon as the lawyer has explicitly taken the case.
function lawyerTaken(a){return a?.taken_on||a?.accepted_on||null;}
function lawyerOrdinaryDate(a,pay){
 const taken=lawyerTaken(a);
 const date=taken?(taken>pay.paid?taken:pay.paid):null;
 return date&&a.mp_credit_month&&pay.paid.slice(0,7)<a.mp_credit_month? [date,a.mp_credit_month+'-'+pay.paid.slice(-2)].sort().at(-1):date;
}
function lawyerFeeDate(a,pay){
 const taken=lawyerTaken(a);
 return a?.kind==='court'&&taken&&a.result_on?[taken,pay.paid,a.result_on].sort().at(-1):null;
}
function lawyerOrdinaryAlreadyConfirmed(M,uid,month,pay){
 if(pay.id==null)return false;
 return (M.payroll||[]).some(row=>{
  if(!row.confirmed||row.uid!==uid||row.month===month||!row.calculation)return false;
  try{return (JSON.parse(row.calculation).items||[]).some(x=>x.payment===pay.id&&/Приход по взятому делу|Выполненное досудебное дело/.test(x.label||'')&&x.cents>0);}catch{return false;}
 });
}
function orderedPayments(data){
 return (data.payments||[]).filter(p=>!p.voided&&p.cents>0&&p.paid&&p.paid<=data.date).sort((a,b)=>a.paid.localeCompare(b.paid)||(a.id??0)-(b.id??0));
}
function firstPayments(data){const result=new Map();for(const p of orderedPayments(data))if(!result.has(p.contract))result.set(p.contract,p);return result;}
function mpItems(data,uid,month){
 const [from,to]=monthRange(month),M=data.management||{},p=salaryProfile(data,uid,month);
 const assignments=new Map((M.salaryContracts||[]).map(a=>[a.contract,a])),owners=new Map((data.clients||[]).map(c=>[c.id,c.owner]));
 const contracts=new Map((data.contracts||[]).map(c=>[c.id,c]));
 let receipts=0, fallback=0;const items=[];
 for(const pay of firstPayments(data).values()){
  const c=contracts.get(pay.contract),creditMonth=assignments.get(pay.contract)?.mp_credit_month,credit=creditMonth===month,earned=creditMonth&&pay.paid.slice(0,7)<creditMonth?creditMonth+'-'+pay.paid.slice(-2):pay.paid;if(!c?.signed_on||(!credit&&(c.signed_on<from||c.signed_on>=to))||c.signed_on>pay.paid||earned<from||earned>=to||(p?.started&&earned<p.started))continue;
  const a=assignments.get(c.id);if((a?.mp_uid||owners.get(c.client))!==uid)continue;
  if(!a?.mp_uid)fallback++;
  const before=mpPremium(receipts);receipts+=pay.cents;
  items.push({contract:c.id,payment:pay.id,date:earned,label:credit?'Первая оплата · перенос начисления ФОТ':'Первая оплата нового договора',basis:pay.cents,cents:mpPremium(receipts)-before});
 }
 return {receipts,items,fallback};
}
function refundAdjustments(data,uid,month){
 const items=[],warnings=[];let eligible=true,bonus=0;
 for(const r of data.management?.salaryRefunds||[]){
  if(r.mp_uid!==uid||(r.withhold_month||r.paid.slice(0,7))!==month||r.paid>data.date)continue;
  if(r.premium_cents==null){eligible=false;warnings.push('Возврат № '+r.id+': первоначальная премия не подтверждена. Начисление нельзя сохранить до проверки.');continue;}
  bonus-=r.premium_cents;items.push({contract:r.contract,payment:r.payment,date:r.paid,label:'Удержание премии при возврате',basis:r.cents,cents:-r.premium_cents});
 }
 return {items,warnings,eligible,bonus};
}
let sequentialPayrollEnabled=true;
export function configureSequentialPayroll(enabled){sequentialPayrollEnabled=enabled===true;}
// Project bonus uses the same preliminary payroll and management-cost scenario as the calculator.
// The fixed head salary is an expense, but the percentage bonus itself is never an expense in its own base.
function fixedSalary(data,uid,month){
 const p=salaryProfile(data,uid,month),[from,to]=monthRange(month);
 if(!p||from>data.date||(p.started&&p.started>=to)||p.employment==='Уволен'||!salaryRoleKeys(inferredSalaryScheme(p)).length)return 0;
 return (data.management?.salaryRoles||[]).find(r=>r.uid===uid&&r.month===month)?.separate_base||0;
}
function nonHeadPayroll(data,uid,month){
 const p=salaryProfile(data,uid,month),[from,to]=monthRange(month),roles=salaryRoleKeys(inferredSalaryScheme(p)).filter(k=>k!=='project_head');
 if(!p||from>data.date||(p.started&&p.started>=to)||p.employment==='Уволен')return {uid,stages:[],fixed:0,gross:0};
 const stages=roles.map(k=>salaryPreview(data,uid,month,k)).filter(Boolean).map(x=>({scheme:x.scheme,base:x.base,premium:x.autoBonus,gross:x.gross,eligible:x.eligible}));
 const fixed=fixedSalary(data,uid,month);
 return {uid,stages,fixed,gross:stages.reduce((n,x)=>n+x.gross,0)+fixed};
}
export function projectScenarioDefaults(data,month,uid=null,useSaved=true){
 const M=data.management||{},[from,to]=monthRange(month),inside=d=>!!d&&d>=from&&d<to&&d<=data.date;
 const scope=(M.salaryProjectScopes||[]).find(s=>s.month===month)||{mode:'all',confirmed:0};
 const all=scope.mode!=='selected',ids=v=>new Set(Array.isArray(v)?v:JSON.parse(v||'[]')),contractIds=ids(scope.contracts_json),expenseIds=ids(scope.expenses_json),payrollIds=ids(scope.payroll_json);
 const uids=[...new Set([...(data.users||[]).map(u=>u.id),...(M.personnel||[]).map(p=>p.uid),...(M.salaryRoles||[]).map(p=>p.uid),...(M.salaryContracts||[]).map(a=>a.lawyer_uid).filter(Boolean)])];
 const headUid=uid??uids.find(id=>salaryHasRole(data,id,month,'project_head'));
 const rows=(all?uids:[headUid].filter(x=>x!=null)).map(id=>nonHeadPayroll(data,id,month));
 const stages=rows.flatMap(r=>r.stages),fixed=rows.reduce((n,x)=>n+x.fixed,0);
 const otherPaid=all?0:(M.payments||[]).filter(x=>!x.voided&&inside(x.paid)&&payrollIds.has(x.id)&&!(x.uid===headUid&&x.month===month)).reduce((n,x)=>n+x.cents,0);
 const fot=rows.reduce((n,x)=>n+x.gross,0)+otherPaid;
 const cashIncome=orderedPayments(data).filter(x=>inside(x.paid)&&(all||contractIds.has(x.contract))).reduce((n,x)=>n+x.cents,0);
 // Explicit salary credit transfers move only the first actual receipt into the
 // chosen payroll/profit month. The cash report and original payment dates are untouched.
 const credits=new Map((M.salaryContracts||[]).map(a=>[a.contract,a.mp_credit_month]));
 let creditIn=0,creditOut=0;const transferred=[];
 for(const pay of firstPayments(data).values()){
  if(!all&&!contractIds.has(pay.contract))continue;
  const credit=credits.get(pay.contract),paidMonth=pay.paid.slice(0,7);
  if(!credit||credit<=paidMonth)continue;
  if(credit===month){creditIn+=pay.cents;transferred.push({contract:pay.contract,payment:pay.id,paid:pay.paid,credit,cents:pay.cents});}
  if(paidMonth===month)creditOut+=pay.cents;
 }
 const income=cashIncome+creditIn-creditOut;
 const payrollCategory=e=>/^(фот|зарплата|заработная плата|оклад|аванс сотрудникам|выплата зарплаты)$/i.test(String(e.category||'').trim());
 const actual=(M.expenses||[]).filter(x=>inside(x.paid)&&!payrollCategory(x)&&(all||expenseIds.has(x.id))).reduce((n,x)=>n+x.cents,0);
 const refund=(M.salaryRefunds||[]).filter(x=>inside(x.paid)&&(all||contractIds.has(x.contract))).reduce((n,x)=>n+x.cents,0);
 // A selected scope retains its explicit actual-expense calculation; the all-CRM management
 // scenario uses the established default allowances instead of double-counting actual costs.
 const raw={income:income/100,fot:fot/100,actual:actual/100,refund:refund/100,contrib:30,marketing:15,house:10,tax:15,leader:20,useFot:true,useActual:!all,useRefund:true,useContrib:all,useMarketing:all,useHouse:all,useTax:all,useLeader:true,manualIncome:false,manualFot:false,manualActual:false,manualRefund:false,scopeConfirmed:!!scope.confirmed,scopeMode:scope.mode,details:{fixed,otherPaid,stages,rows,cashIncome,creditIn,creditOut,transferred}};
 const saved=(M.salaryProjectScenarios||[]).find(x=>x.month===month);
 let settings={};if(useSaved&&saved)try{settings=JSON.parse(saved.settings_json)}catch{}
 return {...raw,...settings,settingsRevision:saved?.revision||0,settingsApplied:!!(useSaved&&saved)};
}
export function projectScenarioTotals(v){
 const n=k=>Math.max(0,Number(v[k])||0),c=k=>Math.round(n(k)*100),pct=(sum,k)=>Math.round(sum*n(k)/100);
 const income=c('income'),fot=v.useFot?c('fot'):0,contrib=v.useContrib?pct(fot,'contrib'):0,marketing=v.useMarketing?pct(income,'marketing'):0,house=v.useHouse?pct(income,'house'):0,actual=v.useActual?c('actual'):0,refund=v.useRefund?c('refund'):0;
 const total=fot+contrib+marketing+house+actual+refund,before=income-total,tax=v.useTax?pct(Math.max(0,before),'tax'):0,profit=before-tax,leader=v.useLeader?pct(Math.max(0,profit),'leader'):0;
 return Object.fromEntries(Object.entries({income,fot,contrib,marketing,house,actual,refund,'Всего расходы':total,'Прибыль до налога':before,tax,'Чистая прибыль':profit,leader}).map(([k,x])=>[k,x/100]));
}
export function salaryPreview(data,uid,month,roleOverride=null){
 const M=data.management||{},p=salaryProfile(data,uid,month),scheme=roleOverride||inferredSalaryScheme(p),keys=salaryRoleKeys(scheme);
 if(!keys.length||!p)return null;
 const separate=fixedSalary(data,uid,month);
 if(!roleOverride&&(keys.length>1||separate>0)){
  const results=keys.map(k=>salaryPreview(data,uid,month,k)),refund={items:[],warnings:[],eligible:true,bonus:0};
  const gross=results.reduce((n,r)=>n+(r?.gross||0),0)+refund.bonus+separate;
  return {ruleVersion:2,scheme,projectBreakdown:results.find(r=>r?.projectBreakdown)?.projectBreakdown||null,provisional:results.some(r=>r?.provisional)&&results.every(r=>r?.eligible||r?.provisional)&&refund.eligible&&gross>=0,eligible:results.every(r=>r?.eligible)&&refund.eligible&&gross>=0,base:results.reduce((n,r)=>n+(r?.base||0),0)+separate,receipts:(results.find(r=>r?.scheme==='mp')||results.find(r=>r?.scheme==='lawyer')||results.find(r=>r?.scheme==='project_head'))?.receipts||0,rate:0,autoBonus:results.reduce((n,r)=>n+(r?.autoBonus||0),0)+refund.bonus,gross,items:[...results.flatMap(r=>(r?.items||[]).map(x=>({...x,role:motivationRoles[r.scheme]}))),...refund.items.map(x=>({...x,role:motivationRoles.mp}))],warnings:[...new Set([...results.flatMap(r=>r?.warnings||[]),...refund.warnings,...(gross<0?['Удержания превышают начисления; требуется проверка.']:[])])],parts:[...results.map(r=>({scheme:r.scheme,base:r.base,receipts:r.receipts,autoBonus:r.autoBonus,gross:r.gross,eligible:r.eligible})),...(separate?[{scheme:'fixed_salary',base:separate,receipts:0,autoBonus:0,gross:separate,eligible:true}]:[])]};
 }
 const [from,to]=monthRange(month),defaultBase=(scheme==='lawyer'&&p.inferredLegalOnly)||['Ахмедханов Казбек Феликсович','Желудков Кирилл Владимирович','Патрушева Кристина Ивановна'].includes(data.users?.find(u=>u.id===uid)?.name?.trim())?0:scheme==='mp'?5000000:scheme==='lawyer'?6000000:0;
 const setting=(M.salaryRoles||[]).find(r=>r.uid===uid&&r.month===month)?.base_roles;
 const base=(!roleOverride?separate:0)+(setting!=null&&['mp','lawyer','project_head'].includes(scheme)?(setting.split(',').includes(scheme)?({mp:5000000,lawyer:6000000,project_head:0}[scheme]):0):defaultBase);
 const inMonth=date=>!!date&&date>=from&&date<to&&date<=data.date;
 const inside=date=>inMonth(date)&&(!p.started||date>=p.started);
 const warnings=[],items=[];let receipts=0,autoBonus=0,eligible=true,projectBreakdown=null;
 const contracts=new Map((data.contracts||[]).map(c=>[c.id,c])),assignments=new Map((M.salaryContracts||[]).map(a=>[a.contract,a])),amounts=new Map();
 for(const d of data.dues||[])amounts.set(d.contract,(amounts.get(d.contract)||0)+d.cents);
 if(from>data.date||(p.started&&p.started>=to)||p.employment==='Уволен')return {ruleVersion:2,scheme,eligible:false,base:0,receipts:0,rate:0,autoBonus:0,gross:0,items,warnings:['Нет подтверждённого периода работы для автоматического расчёта.']};
 if(!p.started)warnings.push('Дата начала работы не указана; оклад показан за месяц полностью.');
 if(p.started>from)warnings.push('Дата начала работы внутри месяца. В утверждённой мотивации нет правила пропорционального оклада.');
 const payments=orderedPayments(data),first=firstPayments(data);
 const add=(contract,date,label,basis,cents,payment)=>{autoBonus+=cents;items.push({contract,date,label,basis,cents,...(payment!=null?{payment}:{})});};
 if(scheme==='mp'){
  const m=mpItems(data,uid,month);receipts=m.receipts;items.push(...m.items);autoBonus=mpPremium(receipts);
  if(m.fallback)warnings.push('Для '+m.fallback+' первых оплат использован текущий ответственный клиента. Проверьте назначение менеджера по договору.');

 }else if(scheme==='call'){
  for(const [id,pay] of first){
   if(assignments.get(id)?.call_uid!==uid||!inside(pay.paid)||!contracts.get(id)?.signed_on||contracts.get(id).signed_on>pay.paid)continue;
   const basis=amounts.get(id)||0;if(basis<=0){eligible=false;warnings.push('Договор № '+id+': стоимость не определена.');continue;}
   add(id,pay.paid,'Договор с первой оплатой',basis,callPremium(basis),pay.id);
  }
 }else if(scheme==='lawyer'){
  const facts=new Map((M.salaryPaymentFacts||[]).map(f=>[f.payment,f]));
  const taken=lawyerTaken;
  let success=0,unknown=0;
  for(const pay of payments){
   const a=assignments.get(pay.contract),accepted=taken(a),earned=lawyerOrdinaryDate(a,pay),feeEarned=lawyerFeeDate(a,pay);if(a?.lawyer_uid!==uid||!accepted||accepted>data.date||(!inside(earned)&&!inside(feeEarned)))continue;
   if(!taken(a)||taken(a)>data.date){warnings.push('Договор № '+pay.contract+': не подтверждено взятие дела.');continue;}
   const fact=facts.get(pay.id);if(fact?.success_cents&&a.kind==='court'&&a.result_on&&!a.court_outcome)warnings.push('Договор № '+pay.contract+': подтвердите победу в суде для премии 10%.');if(!fact&&!a.pretrial_on&&!a.result_on)unknown++;
   const fee=fact?.success_cents||0,ordinary=inside(earned)&&!lawyerOrdinaryAlreadyConfirmed(M,uid,month,pay)?pay.cents-fee:0,eligibleFee=a.kind==='court'&&a.court_outcome==='won'&&a.result_on&&inside(feeEarned)?fee:0;
   const before=Math.round(receipts*.05),beforeFee=Math.round(success*.1);
   receipts+=ordinary;success+=eligibleFee;
   if(ordinary)add(pay.contract,earned,'Приход по взятому делу · 5%',ordinary,Math.round(receipts*.05)-before,pay.id);
   if(eligibleFee)add(pay.contract,feeEarned,'Оплаченный гонорар успеха · 10%',eligibleFee,Math.round(success*.1)-beforeFee,pay.id);
  }
  if(unknown){warnings.push('Не подтверждён вид '+unknown+' поступлений по взятым делам (обычный платёж или гонорар успеха).');}
 }else if(scheme==='call_head'){
  for(const c of contracts.values())if(inside(c.signed_on)&&assignments.get(c.id)?.call_uid)add(c.id,c.signed_on,'Заключённый договор с КЦ',amounts.get(c.id)||0,50000);
 }else if(scheme==='project_head'){
  const scope=(M.salaryProjectScopes||[]).find(s=>s.month===month)||{mode:'all',confirmed:0};
  if(!scope.confirmed){eligible=false;warnings.push('Предварительно: расчёт по всем фактическим приходам и расходам CRM. Для сохранения ведомости подтвердите, что эти данные относятся к ОЮУ.');}
  {
   const inputs=projectScenarioDefaults(data,month,uid),t=projectScenarioTotals(inputs),c=k=>Math.round(t[k]*100);
   receipts=c('income');
   const {fixed,stages,otherPaid}=inputs.details;
   if(stages.some(x=>!x.eligible)){eligible=false;warnings.push('Сначала завершите расчёт предыдущих должностей, затем премию руководителя.');}
   const profit=c('Чистая прибыль'),premium=c('leader');
   projectBreakdown={receipts,expense:c('actual'),payroll:c('fot'),refunds:c('refund'),profit,premium,scopeConfirmed:!!scope.confirmed,
    formula:'preliminary-v1',fixed,otherPaid,stages,contrib:c('contrib'),marketing:c('marketing'),house:c('house'),tax:c('tax'),beforeTax:c('Прибыль до налога'),totalExpense:c('Всего расходы'),ratePercent:inputs.leader,leaderEnabled:inputs.useLeader,settingsRevision:inputs.settingsRevision,manualIncome:!!inputs.manualIncome,actualReceipts:inputs.details.cashIncome,creditIn:inputs.details.creditIn,creditOut:inputs.details.creditOut,transferred:inputs.details.transferred,manualFot:!!inputs.manualFot,payrollAdjustment:c('fot')-(stages.reduce((n,x)=>n+x.gross,0)+fixed+otherPaid)};
   add(null,null,inputs.useLeader?'Чистая прибыль проекта · '+inputs.leader+'%':'Премия руководителя отключена',profit,premium);
  }
 }
 if(scheme==='mp'){const refund=refundAdjustments(data,uid,month);eligible=eligible&&refund.eligible;autoBonus+=refund.bonus;items.push(...refund.items);warnings.push(...refund.warnings);}
 if(base+autoBonus<0){eligible=false;warnings.push('Удержания превышают начисления; требуется проверка.');}
 return {ruleVersion:2,scheme,eligible,base,receipts,rate:0,autoBonus,items,warnings:[...new Set(warnings)],gross:base+autoBonus,projectBreakdown,provisional:!!projectBreakdown&&!projectBreakdown.scopeConfirmed};
}

// All dashboard, export and liquidity totals use the same live payroll source.
export function payrollView(data,month){
 const M=data.management||{},saved=(M.payroll||[]).filter(p=>p.month===month),views=[];
 for(const u of data.users.filter(u=>u.active||data.management?.personnel?.some(p=>p.uid===u.id&&p.employment!=='Уволен')||(M.salaryContracts||[]).some(a=>a.lawyer_uid===u.id&&lawyerTaken(a))||saved.some(p=>p.uid===u.id))){
  const p=saved.find(p=>p.uid===u.id),preview=salaryPreview(data,u.id,month),paid=(M.payments||[]).filter(v=>v.uid===u.id&&v.month===month).reduce((n,v)=>n+v.cents,0);
  const live=!!(preview?.eligible&&!p?.confirmed),auto=live?preview.autoBonus:p?.confirmed?(p.scheme&&p.scheme!=='manual'?p.auto_bonus:Math.round(p.receipts*p.rate/10000)):null;
  const base=live?preview.base:p?.confirmed?p.base:null,bonus=p?.bonus||0,deduction=p?.deduction||0,net=live?base+auto+bonus-deduction:p?.confirmed?p.net:null;
  views.push({u,saved:p,preview,paid,live,auto,base,bonus,deduction,net,rate:live?preview.rate:p?.rate,receipts:live?preview.receipts:p?.receipts,scheme:p?.confirmed?p.scheme:preview?.scheme||'manual'});
 }
 return views;
}
export function productEconomics(data,start,end){
 const M=data.management||{},products=new Map((M.products||[]).map(p=>[p.id,p])),links=new Map((M.contractProducts||[]).map(a=>[a.contract,a])),assignments=new Map((M.salaryContracts||[]).map(a=>[a.contract,a]));
 const sums=new Map(),paid=new Map(),periodPaid=new Map(),owners=new Map(data.clients.map(c=>[c.id,c.owner]));
 for(const d of data.dues)sums.set(d.contract,(sums.get(d.contract)||0)+d.cents);
 for(const p of data.payments)if(!p.voided&&p.paid<=data.date){
  paid.set(p.contract,(paid.get(p.contract)||0)+p.cents);
  if(p.paid>=start&&p.paid<end)periodPaid.set(p.contract,(periodPaid.get(p.contract)||0)+p.cents);
 }
 const rows=[];
 for(const c of data.contracts.filter(c=>c.signed_on&&c.signed_on>=start&&c.signed_on<end&&c.signed_on<=data.date)){
  const a=links.get(c.id),product=products.get(a?.product),salary=assignments.get(c.id),revenue=sums.get(c.id)||0,received=paid.get(c.id)||0;
  const cost=a?.cost_cents??product?.cost_cents??null,kind=salary?.kind||product?.kind||'';
  const directMargin=cost===null||revenue<=0?null:revenue-cost;
  // No hypothetical premium: actual first payments, fees and tiers are required.
  const estimateLow=null,estimateHigh=null;
  rows.push({contract:c.id,client:c.client,product:product?.id??null,name:product?.name||'Не классифицировано',kind,revenue,received,periodReceived:periodPaid.get(c.id)||0,balance:Math.max(0,revenue-received),cost,directMargin,marginPercent:directMargin===null?null:directMargin/revenue*100,estimateLow,estimateHigh,costEstimated:a?.cost_cents==null&&cost!==null,mp:salary?.mp_uid||owners.get(c.client)||null});
 }
 const groups=new Map();
 for(const r of rows){
  const key=r.product??0,g=groups.get(key)||{name:r.name,count:0,revenue:0,received:0,balance:0,coveredRevenue:0,knownCost:0,margin:0,known:0,scenarioKnown:0,scenarioRevenue:0,estimateLow:0,estimateHigh:0};
  g.count++;g.revenue+=r.revenue;g.received+=r.received;g.balance+=r.balance;
  if(r.directMargin!==null){g.known++;g.coveredRevenue+=r.revenue;g.knownCost+=r.cost;g.margin+=r.directMargin;}
  if(r.estimateLow!==null){g.scenarioKnown++;g.scenarioRevenue+=r.revenue;g.estimateLow+=r.estimateLow;g.estimateHigh+=r.estimateHigh;}
  groups.set(key,g);
 }
 const totals={count:0,revenue:0,received:0,balance:0,known:0,coveredRevenue:0,knownCost:0,margin:0,scenarioKnown:0,scenarioRevenue:0,estimateLow:0,estimateHigh:0};
 for(const g of groups.values())for(const k of Object.keys(totals))totals[k]+=g[k];
 return {rows,groups:[...groups.values()].sort((a,b)=>b.revenue-a.revenue),totals};
}
export function liquidityMetrics(data){
 const c=cashForecast(data),M=data.management,month=data.date.slice(0,7),views=payrollView(data,month);
 const currentRemaining=views.reduce((n,v)=>n+(v.net===null?0:Math.max(0,v.net-v.paid)),0);
 const oldRemaining=(M.payroll||[]).filter(p=>p.month<month).reduce((n,p)=>n+Math.max(0,p.net-(M.payments||[]).filter(v=>v.uid===p.uid&&v.month===p.month).reduce((s,v)=>s+v.cents,0)),0);
 const reserve=currentRemaining+oldRemaining;
 // Do not add the entire payroll twice. This assumes entered payroll obligations cover the same payroll.
 const unplannedPayroll=Math.max(0,reserve-c.plannedPayroll),obligations=c.outgoing+unplannedPayroll,opening=c.opening,available=opening===null?null:opening+c.expected;
 return {opening,expected:c.expected,scheduled:c.outgoing,plannedPayroll:c.plannedPayroll,reserve,unplannedPayroll,obligations,coverage:opening===null||!obligations?null:opening/obligations,forecastCoverage:available===null||!obligations?null:available/obligations,forecastEnd:available===null?null:available-obligations,stressEnd:opening===null?null:opening-obligations,overdue:c.overdue,undated:c.undated,firstGap:c.firstGap,unconfigured:views.filter(v=>v.net===null&&v.u.active).length};
}

// Overview economics: cash receipts, booked expenses and monthly payroll are
// intentionally separate from contract value and estimated product costs.
export function overviewEconomics(data,period=null,owner=null){
 if(!['admin','lead'].includes(data.me?.role)||!data.management)throw Error('Доступ ограничен');
 const M=data.management,scope=financeScope(data,owner),today=data.date;
 const asOf=d=>!!d&&d<=today&&(!period||d<period.end);
 const within=d=>asOf(d)&&(!period||d>=period.start);
 const payments=scope.payments.filter(p=>!p.voided&&within(p.paid));
 const lifetime=scope.payments.filter(p=>!p.voided&&asOf(p.paid));
 const customerCount=new Set(lifetime.map(p=>p.client)).size;
 const ltv=customerCount?Math.round(total(lifetime,'cents')/customerCount):null;
 const signed=scope.contracts.filter(c=>within(c.signed_on)),ids=new Set(signed.map(c=>c.id));
 const agreed=total(scope.dues.filter(d=>ids.has(d.contract)),'cents');
 const collected=total(lifetime.filter(p=>ids.has(p.contract)),'cents');
 const received=total(payments,'cents');
 const allDeals=new Map();
 for(const c of scope.contracts.filter(c=>asOf(c.signed_on)))allDeals.set(c.client,(allDeals.get(c.client)||0)+1);
 const repeats=[...allDeals.values()].filter(n=>n>1).length;
 const result={received,agreed,collected,collection:agreed>0?collected/agreed*100:null,ltv,customerCount,averageDeal:signed.length?Math.round(agreed/signed.length):null,repeatRate:allDeals.size?repeats/allDeals.size*100:null,repeatClients:repeats,profit:null,profitMargin:null,returnOnCosts:null,cashResult:null,expenses:null,payroll:null,paidPayroll:null,missingPayroll:null,monthly:false,expenseCount:0,excludedPayrollExpenses:0,refunds:null};
 if(owner)return result;
 // Salary is tracked in its own ledger. Explicit payroll-labelled expense
 // entries are excluded and disclosed to avoid counting the same salary twice.
 const payrollCategory=e=>/^(фот|зарплата|заработная плата|оклад|аванс сотрудникам|выплата зарплаты)$/i.test(String(e.category||'').trim());
 const expenses=(M.expenses||[]).filter(e=>within(e.paid));
 const other=expenses.filter(e=>!payrollCategory(e));
 result.expenses=total(other,'cents');result.expenseCount=other.length;result.excludedPayrollExpenses=total(expenses.filter(payrollCategory),'cents');
 result.paidPayroll=total((M.payments||[]).filter(p=>within(p.paid)),'cents');
 result.refunds=total((M.salaryRefunds||[]).filter(r=>within(r.paid)),'cents');
 result.cashResult=received-result.expenses-result.paidPayroll-result.refunds;
 const first=period?.start;
 const next=first&&new Date(Date.UTC(+first.slice(0,4),+first.slice(5,7),1)).toISOString().slice(0,10);
 result.monthly=!!first&&first.endsWith('-01')&&period.end===next&&first<=today;
 if(result.monthly){
  const month=first.slice(0,7),views=payrollView(data,month);
  result.missingPayroll=views.filter(v=>v.net===null).length;
  result.payroll=views.reduce((n,v)=>n+(v.net===null?0:v.net+v.deduction),0);
  result.profit=received-result.expenses-result.payroll-result.refunds;
  result.profitMargin=received>0?result.profit/received*100:null;
  const costs=result.expenses+result.payroll+result.refunds;
  result.returnOnCosts=costs>0?result.profit/costs*100:null;
 }
 return result;
}

// Management-only monthly profit report; cash and accrued salary are separate views.
export function monthlyProfitReport(data,month){
 if(!['admin','lead'].includes(data.me?.role)||!data.management)throw Error('Доступ ограничен');
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Выберите месяц');
 const [start,end]=monthRange(month),E=overviewEconomics(data,{start,end}),M=data.management;
 const within=d=>!!d&&d>=start&&d<end&&d<=data.date;
 const payrollCategory=e=>/^(фот|зарплата|заработная плата|оклад|аванс сотрудникам|выплата зарплаты)$/i.test(String(e.category||'').trim());
 const expenseRows=(M.expenses||[]).filter(e=>within(e.paid)&&!payrollCategory(e));
 const grouped=new Map();
 for(const e of expenseRows){const key=e.category||'Прочее',g=grouped.get(key)||{category:key,count:0,cents:0};g.count++;g.cents+=e.cents;grouped.set(key,g);}
 const views=E.monthly?payrollView(data,month):[];
 const salaries=views.map(v=>({uid:v.u.id,name:v.u.name,gross:v.net===null?null:v.net+v.deduction,confirmed:!!v.saved?.confirmed,provisional:!!v.preview?.provisional,scheme:v.scheme}));
 const missing=salaries.filter(v=>v.gross===null),drafts=salaries.filter(v=>v.gross!==null&&!v.confirmed);
 const refunds=(M.salaryRefunds||[]).filter(r=>within(r.paid));
 const paidPayrollRows=(M.payments||[]).filter(p=>within(p.paid));
 const cashExpense=E.expenses+E.paidPayroll+(E.refunds||0);
 const totalExpense=E.monthly?E.expenses+E.payroll+(E.refunds||0):null;
 return {...E,month,start,end,closed:end<=data.date,expenseRows,expenseGroups:[...grouped.values()].sort((a,b)=>b.cents-a.cents),salaries,missing,drafts,refundRows:refunds,paidPayrollRows,cashExpense,totalExpense};
}

// Independent premium review; does not create salary roles or payment records.
export function premiumReview(data,uid,month){
 if(!['admin','lead'].includes(data.me?.role)||!data.management)throw Error('Доступ ограничен');
 if(!data.users.some(u=>u.id===uid))throw Error('Сотрудник не найден');
 const M=data.management,profile=salaryProfile(data,uid,month),assigned=salaryRoleKeys(inferredSalaryScheme(profile));
 // Preview a role without granting it or creating its base salary.
 const d={...(profile?data:{...data,management:{...M,personnel:[...(M.personnel||[]),{uid,pay_scheme:'manual'}]}}),sequentialPayrollPreview:true};
 const project=salaryPreview(d,uid,month,'project_head'),mp=salaryPreview(d,uid,month,'mp'),lawyer=salaryPreview(d,uid,month,'lawyer');
 const [start,end]=monthRange(month),within=x=>!!x&&x>=start&&x<end&&x<=data.date;
 const assignments=new Map((M.salaryContracts||[]).map(x=>[x.contract,x])),facts=new Map((M.salaryPaymentFacts||[]).map(x=>[x.payment,x]));
 const payments=orderedPayments(data).filter(x=>{const a=assignments.get(x.contract);return within(lawyerOrdinaryDate(a,x))||within(lawyerFeeDate(a,x));}),byContract=new Map();
 for(const x of payments){const a=byContract.get(x.contract)||[];a.push(x);byContract.set(x.contract,a);}
 const cases=(data.contracts||[]).filter(c=>!c.signed_on||c.signed_on<=data.date).map(c=>{
  const a=assignments.get(c.id),pays=byContract.get(c.id)||[],taken=lawyerTaken(a);
  const ordinary=pays.reduce((n,x)=>n+(within(lawyerOrdinaryDate(a,x))&&!lawyerOrdinaryAlreadyConfirmed(M,a?.lawyer_uid,month,x)?x.cents-(facts.get(x.id)?.success_cents||0):0),0),success=pays.reduce((n,x)=>n+(a?.kind==='court'&&a.court_outcome==='won'&&a.result_on&&within(lawyerFeeDate(a,x))?(facts.get(x.id)?.success_cents||0):0),0);
  const completed=a?.result_on||a?.pretrial_on,unknown=completed?0:pays.filter(x=>!facts.has(x.id)).length;
  const amount=ordinary+success;
  const valid=!!a?.lawyer_uid&&!!taken&&taken<=data.date;
  return {id:c.id,client:c.client,num:c.num,signed:c.signed_on,recipient:a?.lawyer_uid||null,taken:taken||null,completed:completed||null,amount,ordinary,success,unknown,valid,premium:valid?Math.round(ordinary*.05)+Math.round(success*.1):null,payments:pays.map(x=>({id:x.id,date:x.paid,cents:x.cents,classified:facts.has(x.id),success:facts.get(x.id)?.success_cents||0}))};
 });
 return {month,assigned,project,mp,lawyer,cases};
}
export function profitPremiumCalculator(values){
 const parse=v=>{const s=String(v??'').trim().replace(/[ \u00a0\u202f]/g,'').replace(',','.');if(!s||!/^[-]?\d{1,10}(?:\.\d{1,2})?$/.test(s))return null;const neg=s.startsWith('-'),[r,k='']=s.replace(/^-/,'').split('.');return (neg?-1:1)*(Number(r)*100+Number(k.padEnd(2,'0')));};
 const direct=values.mode==='direct';
 let profit,income=null,expense=null;
 if(direct){profit=parse(values.profit);if(profit===null)return null;}
 else{income=parse(values.income);expense=parse(values.expense);if(income===null||expense===null||income<0||expense<0)return null;profit=income-expense;}
 return {profit,premium:Math.round(Math.max(0,profit)*.2),income,expense};
}
