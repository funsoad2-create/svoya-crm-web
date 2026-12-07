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
