(function(){
 if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{
  configurable:true,writable:true,value:function(index){
   var n=Number(index)||0;n=n<0?Math.ceil(n):Math.floor(n);
   if(n<0)n+=this.length;
   return n<0||n>=this.length?undefined:this[n];
  }
 });
 var root=document.getElementById('root');
 function reload(){
  var u=new URL(location.href);u.searchParams.set('v','83');u.searchParams.set('retry',String(Date.now()));location.replace(u.href);
 }
 function failure(reason){
  if(!document.getElementById('startupReload'))return;
  root.innerHTML='<div class="login"><section><h1>Не удалось загрузить CRM</h1><p role="alert"></p><p>Версия 83. Проверьте интернет или обновите браузер Chrome / Edge.</p><button id="startupRetry" type="button">Повторить подключение</button></section></div>';
  root.querySelector('[role="alert"]').textContent=reason;
  document.getElementById('startupRetry').onclick=reload;
 }
 document.getElementById('startupReload').onclick=function(e){e.preventDefault();reload()};
 window.crmStartupFailure=failure;
 window.crmStartupTimer=setTimeout(function(){failure('Модули интерфейса не загрузились вовремя.')},45000);
})();
