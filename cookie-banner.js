(function(){
'use strict';
var KEY='conflikt_cookie_v1',YEAR=365*24*3600*1000;
function read(){try{var v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&v.t&&Date.now()-v.t<YEAR)return v}catch(e){}return null}
function save(an,ad){try{localStorage.setItem(KEY,JSON.stringify({t:Date.now(),analytics:!!an,ads:!!ad}))}catch(e){}}
window.conflikCookies={allowed:function(k){var v=read();return !!(v&&v[k])}};
var css='#ckb{position:fixed;left:12px;right:12px;bottom:12px;max-width:760px;margin:0 auto;background:#fff;color:#1d1d1f;border-radius:18px;box-shadow:0 8px 40px rgba(0,0,0,.25);padding:18px 20px;z-index:2000;font:14px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Arial,sans-serif}'+
'#ckb p{margin:0 0 12px}#ckb a{color:#0071e3}#ckb .r{display:flex;gap:8px;flex-wrap:wrap}'+
'#ckb button{border:0;border-radius:99px;padding:9px 18px;font-size:14px;font-weight:600;cursor:pointer;background:#e8e8ed;color:#1d1d1f}'+
'#ckb button.p{background:#0071e3;color:#fff}#ckb button:hover{background:#0071e3;color:#fff}'+
'#ckb .s{display:none;margin:0 0 12px}#ckb .s label{display:flex;gap:8px;align-items:flex-start;margin:6px 0}#ckb .s input{width:auto;margin-top:3px}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var box=null;
function close(){if(box){box.remove();box=null}}
function open(){
  close();
  box=document.createElement('div');box.id='ckb';box.setAttribute('role','dialog');box.setAttribute('aria-label','Файлы cookie');
  box.innerHTML='<p>Сайт использует технические файлы cookie, без которых не работает вход и подача заявок. Аналитические и рекламные файлы сейчас не используются. Подробнее: <a href="cookies.html">Политика cookie</a>.</p>'+
  '<div class="s" id="ckS"><label><input type="checkbox" checked disabled><span>Технические (обязательные)</span></label>'+
  '<label><input type="checkbox" id="ckAn"><span>Аналитические (на данный момент не используются)</span></label>'+
  '<label><input type="checkbox" id="ckAd"><span>Рекламные (на данный момент не используются)</span></label></div>'+
  '<div class="r"><button class="p" id="ckOk" type="button">Принять</button><button id="ckNo" type="button">Отклонить</button><button id="ckSet" type="button">Настроить</button></div>';
  document.body.appendChild(box);
  var v=read();if(v){document.getElementById('ckAn').checked=v.analytics;document.getElementById('ckAd').checked=v.ads}
  document.getElementById('ckOk').onclick=function(){save(true,true);close()};
  document.getElementById('ckNo').onclick=function(){save(false,false);close()};
  document.getElementById('ckSet').onclick=function(){
    var s=document.getElementById('ckS');
    if(s.style.display==='block'){save(document.getElementById('ckAn').checked,document.getElementById('ckAd').checked);close()}
    else{s.style.display='block';this.textContent='Сохранить выбор'}
  };
}
document.addEventListener('click',function(e){var t=e.target.closest('[data-cookie-settings]');if(t){e.preventDefault();open()}});
if(!read()){if(document.body)open();else document.addEventListener('DOMContentLoaded',open)}
})();
