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
