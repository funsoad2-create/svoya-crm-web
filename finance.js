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
