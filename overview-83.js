export const metricLabels={
 signed:'Сумма договоров за период',received:'Поступило за период',balance:'Долг по договорам периода',
 allSigned:'Сумма всех договоров',allReceived:'Всего поступило',allBalance:'Общая дебиторка',
 overdue:'Просрочено',undated:'Долг без срока',scheduled:'К оплате по графику',newClients:'Новые Клиенты',
 activeClients:'Активные Клиенты',contractCount:'Число договоров',paymentCount:'Число оплат',
 averageDeal:'Средняя сумма договора',averagePayment:'Средний платёж',averageClient:'Среднее поступление на платившего Клиента',
 averageDebt:'Средний долг по должникам'
};
export const panelLabels={economics:'Финансовая аналитика',manager:'Контроль руководителя',plan:'План команды',chart:'Динамика платежей',trend:'График поступлений',structure:'Структура оплат',team:'Поступления по сотрудникам',calendar:'Финансовый календарь',forecast:'Прогноз поступлений',alerts:'Ближайшие платежи и просрочки',tasks:'Мои открытые задачи'};
const defaultMetrics=['allSigned','allReceived','allBalance','overdue','signed','received','newClients','averageDeal'];
export const defaultOverview={
 period:'month',scope:'all',
 metrics:[...defaultMetrics,...Object.keys(metricLabels).filter(key=>!defaultMetrics.includes(key))].map(key=>({key,shown:defaultMetrics.includes(key)})),
 panels:Object.keys(panelLabels).map(key=>({key,shown:!['manager','trend','structure','team','calendar','forecast'].includes(key)}))
};
export const overviewPeriods={week:'Неделя',month:'Месяц',all:'Всё время'};
export const overviewScopes={all:'Вся команда',mine:'Мои Клиенты'};

export function overviewConfig(value){
 if(!value||!Object.prototype.hasOwnProperty.call(overviewPeriods,value.period)||!Object.prototype.hasOwnProperty.call(overviewScopes,value.scope))return null;
 function widgets(items,labels){
  if(!Array.isArray(items)||items.length>Object.keys(labels).length)return null;
  const keys=new Set();
  for(const item of items){
   if(!item||!Object.prototype.hasOwnProperty.call(labels,item.key)||keys.has(item.key)||typeof item.shown!=='boolean')return null;
   keys.add(item.key);
  }
  return [...items.map(({key,shown})=>({key,shown})),...Object.keys(labels).filter(key=>!keys.has(key)).map(key=>({key,shown:key==='economics'}))];
 }
 const metrics=widgets(value.metrics,metricLabels),panels=widgets(value.panels,panelLabels);
 return metrics&&panels?{period:value.period,scope:value.scope,metrics,panels}:null;
}
