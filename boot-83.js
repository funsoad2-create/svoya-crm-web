import('./ui-83.js').then(()=>{
 clearTimeout(window.crmStartupTimer);
}).catch(error=>{
 clearTimeout(window.crmStartupTimer);
 console.error('CRM startup',error);
 window.crmStartupFailure('Не удалось загрузить модули интерфейса.');
});
