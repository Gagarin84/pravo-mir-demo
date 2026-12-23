/* Ex Delicto — account.js (версия с доработками: сообщения об ошибках, проверка права подачи спора, автообновление админки) */
(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
var views=['viewLoading','viewChoice','viewType','viewApply','viewDone','viewAuth','viewForgot','viewRecovery','viewCabinet'];
var recoveryMode=false;
var EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var REDIRECT=location.origin+location.pathname;
function show(id){views.forEach(function(v){$(v).classList.toggle('hidden',v!==id)})}
function msg(id,type,text){var e=$(id);if(!e)return;e.className='msg'+(type?' '+type:'');e.textContent=text||''}
function fail(id,text,err){if(err){try{console.error(text,err)}catch(x){}}msg(id,'err',text)}
function busy(btn,on){var b=$(btn);if(b)b.disabled=on}
function tr(err){
  var m=((err&&err.message)||'').toLowerCase();
  if(m.indexOf('database error saving new user')>-1||m.indexOf('registration_not_allowed')>-1)return 'Регистрация доступна после одобрения и оплаты заявки. Сначала подайте заявку.';
  if(m.indexOf('captcha')>-1||m.indexOf('turnstile')>-1)return 'Проверка «Я не робот» не пройдена. Повторите попытку.';
  if(m.indexOf('invalid login')>-1)return 'Неверный email или пароль.';
  if(m.indexOf('email not confirmed')>-1)return 'Email ещё не подтверждён. Откройте письмо со ссылкой подтверждения.';
  if(m.indexOf('rate limit')>-1||m.indexOf('too many')>-1||(err&&err.status===429))return 'Слишком много попыток. Подождите немного и повторите.';
  if(m.indexOf('password')>-1&&m.indexOf('least')>-1)return 'Пароль слишком короткий. Нужно не меньше 8 символов.';
  if(m.indexOf('same password')>-1)return 'Новый пароль должен отличаться от старого.';
  if(m.indexOf('network')>-1||m.indexOf('fetch')>-1)return 'Нет соединения с сервером. Проверьте интернет.';
  return 'Не удалось выполнить действие. Попробуйте позже.';
}

var SITEKEY='0x4AAAAAAGqk0jQPdiR5wLVI';
var capIds={};
var CAP_EL={login:'capLogin',register:'capRegister',forgot:'capForgot'};
function renderCaps(){
  if(!window.turnstile)return;
  Object.keys(CAP_EL).forEach(function(k){
    var el=document.getElementById(CAP_EL[k]);
    if(el&&capIds[k]==null){try{capIds[k]=turnstile.render(el,{sitekey:SITEKEY,language:'ru'})}catch(x){}}
  });
}
window.addEventListener('load',function(){renderCaps();setTimeout(renderCaps,2500);setTimeout(renderCaps,6000)});
function capGet(k){return(window.turnstile&&capIds[k]!=null)?turnstile.getResponse(capIds[k]):''}
function capReset(k){if(window.turnstile&&capIds[k]!=null)turnstile.reset(capIds[k])}
function capHint(k){
  return(window.turnstile&&capIds[k]!=null)
    ?'Пройдите проверку «Я не робот».'
    :'Проверка «Я не робот» не загрузилась. Обновите страницу (Ctrl+F5) или попробуйте другую сеть.';
}
if(typeof supabaseClient==='undefined'){
  show('viewAuth');msg('msgAuth','err','Не удалось подключиться к сервису. Обновите страницу.');return;
}
function setTab(login){
  $('tabLogin').classList.toggle('on',login);$('tabRegister').classList.toggle('on',!login);
  $('formLogin').classList.toggle('hidden',!login);$('formRegister').classList.toggle('hidden',login);
  msg('msgAuth');
}
$('tabLogin').onclick=function(){setTab(true)};
$('tabRegister').onclick=function(){setTab(false)};
$('toForgot').onclick=function(){msg('msgForgot');show('viewForgot')};
$('backToLogin').onclick=function(){show('viewAuth');setTab(true)};
$('chLogin').onclick=function(){show('viewAuth');setTab(true)};
$('loginBack').onclick=function(){show('viewChoice')};
$('tpBack').onclick=function(){show('viewChoice')};
var OPERATOR={name:'ООО «АБП Технолоджис»',address:'',email:''};
var AK={name:'full_name',form:'company_form',company:'company_name',contact:'contact_person'};
var applyType='person',doneTimer=null;
function modalOpen(){$('rmOp').textContent=OPERATOR.name?[OPERATOR.name,OPERATOR.address,OPERATOR.email].filter(Boolean).join(', '):'владелец сайта Ex Delicto (полные реквизиты указаны в Политике в отношении обработки персональных данных)';['rmC1','rmC2','rmC3','rmC4'].forEach(function(i){$(i).checked=false});$('rmGo').disabled=true;$('regModal').classList.remove('hidden')}
function modalClose(){$('regModal').classList.add('hidden')}
['rmC1','rmC2','rmC3','rmC4'].forEach(function(i){$(i).onchange=function(){$('rmGo').disabled=!($('rmC1').checked&&$('rmC2').checked&&$('rmC3').checked&&$('rmC4').checked)}});
$('chReg').onclick=modalOpen;
$('rmClose').onclick=modalClose;
$('rmCancel').onclick=modalClose;
$('regModal').addEventListener('click',function(e){if(e.target===$('regModal'))modalClose()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')modalClose()});
$('rmGo').onclick=function(){if($('rmGo').disabled)return;modalClose();show('viewType')};
function openApply(t){
  applyType=t;
  $('gPerson').classList.toggle('hidden',t!=='person');
  $('gCompany').classList.toggle('hidden',t!=='company');
  $('hApply').textContent=t==='person'?'Регистрация: физическое лицо':'Регистрация: юридическое лицо';
  msg('msgApply');show('viewApply');
  if(window.turnstile&&capIds.apply==null){try{capIds.apply=turnstile.render($('capApply'),{sitekey:SITEKEY,language:'ru'})}catch(x){}}
}
$('tpPerson').onclick=function(){openApply('person')};
$('tpCompany').onclick=function(){openApply('company')};
$('apBack').onclick=function(){show('viewType')};
function goMain(){clearTimeout(doneTimer);doneTimer=null;show('viewChoice')}
$('doneBtn').onclick=goMain;
$('formApply').addEventListener('submit',async function(e){
  e.preventDefault();msg('msgApply');
  var email=$('apEmail').value.trim().toLowerCase(),phone=$('apPhone').value.trim(),address=$('apAddress').value.trim();
  var body={type:applyType,email:email,phone:phone,address:address,consent:true};
  if(applyType==='person'){
    var n=$('apName').value.trim();
    if(n.length<5){msg('msgApply','err','Укажите ФИО полностью.');return}
    body[AK.name]=n;
  }else{
    var cn=$('apCompany').value.trim(),cp=$('apContact').value.trim();
    if(cn.length<2){msg('msgApply','err','Укажите наименование организации.');return}
    if(cp.length<5){msg('msgApply','err','Укажите контактное лицо (ФИО).');return}
    body[AK.form]=$('apForm').value;body[AK.company]=cn;body[AK.contact]=cp;
  }
  if(!EMAIL_RE.test(email)){msg('msgApply','err','Введите корректный email.');return}
  if(phone.replace(/\D/g,'').length<10){msg('msgApply','err','Введите корректный телефон.');return}
  if(address.length<5){msg('msgApply','err','Укажите адрес.');return}
  var tok=capGet('apply');
  if(!tok){msg('msgApply','err',capHint('apply'));return}
  body.captcha=tok;
  busy('btnApply',true);
  try{
    var r=await supabaseClient.functions.invoke('submit-registration-request',{body:body});
    if(r.error){
      var st=r.error.context&&r.error.context.status,sm='';
      try{var j=await r.error.context.json();sm=(j&&j.error)||''}catch(_x){}
      fail('msgApply',sm||(st===429?'Слишком много заявок. Подождите немного и повторите.':(st>=400&&st<500?'Не удалось принять заявку. Проверьте данные и пройдите проверку «Я не робот» заново.':'Сервис временно недоступен. Повторите попытку позже.')),r.error);
    }else{
      $('formApply').reset();show('viewDone');
      clearTimeout(doneTimer);
      doneTimer=setTimeout(function(){if(!$('viewDone').classList.contains('hidden'))goMain()},30000);
    }
  }catch(x){fail('msgApply',tr(x),x)}
  busy('btnApply',false);
  capReset('apply');
});
$('formLogin').addEventListener('submit',async function(e){
  e.preventDefault();msg('msgAuth');
  var email=$('loginEmail').value.trim(),pass=$('loginPass').value;
  if(!EMAIL_RE.test(email)){msg('msgAuth','err','Введите корректный email.');return}
  if(!pass){msg('msgAuth','err','Введите пароль.');return}
  busy('btnLogin',true);
  try{
    var tok=capGet('login'); if(!tok){msg('msgAuth','err',capHint('login'));busy('btnLogin',false);return}
    var r=await supabaseClient.auth.signInWithPassword({email:email,password:pass,options:{captchaToken:tok}});
    if(r.error)msg('msgAuth','err',tr(r.error));
  }catch(x){msg('msgAuth','err',tr(x))}
  busy('btnLogin',false);
  capReset('login');
});
$('formRegister').addEventListener('submit',async function(e){
  e.preventDefault();msg('msgAuth');
  var name=$('regName').value.trim(),email=$('regEmail').value.trim(),pass=$('regPass').value;
  if(name.length<2){msg('msgAuth','err','Укажите имя (не короче 2 символов).');return}
  if(!EMAIL_RE.test(email)){msg('msgAuth','err','Введите корректный email.');return}
  if(pass.length<8){msg('msgAuth','err','Пароль должен быть не короче 8 символов.');return}
  busy('btnRegister',true);
  try{
    var tok=capGet('register');
    if(!tok){msg('msgAuth','err',capHint('register'));busy('btnRegister',false);return}
    var r=await supabaseClient.auth.signUp({email:email,password:pass,options:{data:{full_name:name},emailRedirectTo:REDIRECT,captchaToken:tok}});
    if(r.error){msg('msgAuth','err',tr(r.error))}
    else if(!r.data.session){msg('msgAuth','ok','Подтвердите email по ссылке из письма. После подтверждения вы сможете войти.');$('formRegister').reset()}
  }catch(x){msg('msgAuth','err',tr(x))}
  busy('btnRegister',false);
  capReset('register');
});
$('formForgot').addEventListener('submit',async function(e){
  e.preventDefault();msg('msgForgot');
  var email=$('forgotEmail').value.trim();
  if(!EMAIL_RE.test(email)){msg('msgForgot','err','Введите корректный email.');return}
  busy('btnForgot',true);
  try{
    var tok=capGet('forgot');
    if(!tok){msg('msgForgot','err',capHint('forgot'));busy('btnForgot',false);return}
    var r=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:REDIRECT,captchaToken:tok});
    if(r.error)msg('msgForgot','err',tr(r.error));
    else msg('msgForgot','ok','Если такой email зарегистрирован, мы отправили ссылку для сброса пароля.');
  }catch(x){msg('msgForgot','err',tr(x))}
  busy('btnForgot',false);
  capReset('forgot');
});
$('formRecovery').addEventListener('submit',async function(e){
  e.preventDefault();msg('msgRecovery');
  var pass=$('newPass').value;
  if(pass.length<8){msg('msgRecovery','err','Пароль должен быть не короче 8 символов.');return}
  busy('btnRecovery',true);
  try{
    var r=await supabaseClient.auth.updateUser({password:pass});
    if(r.error){msg('msgRecovery','err',tr(r.error))}
    else{recoveryMode=false;$('formRecovery').reset();var s=await supabaseClient.auth.getSession();await route(s.data.session)}
  }catch(x){msg('msgRecovery','err',tr(x))}
  busy('btnRecovery',false);
});
$('btnLogout').onclick=async function(){
  stopChats();
  try{await supabaseClient.auth.signOut()}catch(x){}
  show('viewChoice');
};
var STEPS=[['new','Подана'],['review','Проверка'],['negotiation','Переговоры'],['resolved','Урегулировано'],['closed','Закрыто']];
var LABEL={clarify:'Нужны уточнения',new:'Подана',review:'Проверка',negotiation:'Переговоры',resolved:'Урегулировано',closed:'Закрыто',rejected:'Отклонена'};
var ROLE={claimant:'Заявитель',opponent:'Вторая сторона',admin:'Администратор Ex Delicto'};
var ACTIVE={new:1,review:1,clarify:1,negotiation:1};
var CAN_ADD={new:1,review:1,clarify:1,rejected:1};
var FWD={clarify:[['review','Принять и взять на проверку']],new:[['review','Взять на проверку']],review:[['negotiation','Одобрить и передать второй стороне']],negotiation:[['resolved','Урегулировано'],['closed','Закрыть']],resolved:[['closed','Закрыть']]};
var REJ={new:1,review:1,negotiation:1,clarify:1};
var ASK={new:1,review:1};
var BACK={negotiation:[['review','Вернуть на проверку']],resolved:[['negotiation','Вернуть в переговоры']],closed:[['negotiation','Открыть заново: переговоры'],['review','Открыть заново: проверка']],rejected:[['review','Вернуть на рассмотрение']]};
var MIME={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
var COLS='id,claimant_id,opponent_email,title,description,amount,status,created_at,approved_at',CLAIM=',claimant:profiles!claimant_id(full_name,email)';
var MAX_FILES=5,MAX_SIZE=5*1024*1024;
var meId=null,meEmail='',IS_ADM=false,CUR=null,DM=null,FLASH=null,CHATT=[],ADD={},FILES={},EV={},DISP=[],curTab='act';
function colsFor(){return COLS+(IS_ADM?',closed_at,archive_until,purged_at'+CLAIM:'')}
function archInfo(d){
  if(!IS_ADM)return '';
  if(d.purged_at)return 'Архив очищен '+fmtDate(d.purged_at)+'. Содержимое дела удалено, карточка, платежи и журнал сохранены.';
  if(d.status!=='closed')return '';
  if(!d.archive_until)return 'Срок хранения в архиве не задан.';
  var days=Math.ceil((new Date(d.archive_until)-Date.now())/864e5);
  return days>0?'В архиве до '+fmtDate(d.archive_until)+' (осталось дней: '+days+').':'Срок хранения истёк '+fmtDate(d.archive_until)+'. Содержимое дела готово к очистке.';
}
function isDue(d){return !!d&&d.status==='closed'&&!d.purged_at&&!!d.archive_until&&new Date(d.archive_until)<=new Date()}
function updArch(){
  var e=$('archSummary');if(!e)return;
  var n=DISP.filter(isDue).length;
  e.textContent=n?'Дел с истёкшим сроком хранения: '+n:'';
}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function fmtDate(s){try{return new Date(s).toLocaleDateString('ru-RU')}catch(x){return ''}}
function fmtDT(s){try{return new Date(s).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(x){return ''}}
var CURRENCIES={BYN:'BYN',RUB:'RUB',KZT:'KZT'};
function fmtMoney(n,cur){var v=Number(n)||0;var c=CURRENCIES[cur]||'BYN';return v?v.toLocaleString('ru-RU')+' '+c:'не указана'}
function fmtSize(b){return b>=1048576?(b/1048576).toFixed(1)+' МБ':Math.max(1,Math.round(b/1024))+' КБ'}
function extOf(n){var m=/\.([A-Za-z0-9]+)$/.exec(n||'');return m?m[1].toLowerCase():''}
function stopChats(){CHATT.forEach(function(f){try{f()}catch(x){}});CHATT=[]}
function actBtn(text,cls,fn){var b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
function cardMsg(n,type,text){if(!n)return;n.className='msg cmsg'+(type?' '+type:'');n.textContent=text||''}
function checkFiles(files){
  if(files.length>MAX_FILES)return 'Можно прикрепить не больше '+MAX_FILES+' файлов к одному приложению.';
  for(var i=0;i<files.length;i++){
    var f=files[i];
    if(!MIME[extOf(f.name)])return 'Файл «'+f.name+'»: допустимы PDF, JPG, PNG и DOCX.';
    if(f.size<=0)return 'Файл «'+f.name+'» пустой.';
    if(f.size>MAX_SIZE)return 'Файл «'+f.name+'» больше 5 МБ.';
  }
  return '';
}
function isDenied(err){return !!err&&(err.code==='42501'||/row-level security|permission denied/i.test(err.message||''))}
async function openFile(path,holder,name){
  var ext=extOf(path),w=ext==='docx'?null:window.open('','_blank');
  holder.textContent='Открываем…';
  try{
    var r=await supabaseClient.storage.from('dispute-files').download(path);
    if(r.error||!r.data)throw 0;
    var u=URL.createObjectURL(new Blob([r.data],{type:MIME[ext]||r.data.type}));
    holder.textContent='';
    if(w){w.location=u}
    else{var a=el('a','link','Скачать '+(name||'файл'));a.href=u;a.download=name||('file.'+ext);holder.appendChild(a);a.click()}
  }catch(x){if(w)w.close();holder.textContent='Не удалось открыть файл.'}
}
function canDel(a){
  var d=DISP.find(function(x){return x.id===CUR});
  return IS_ADM||(a.author_id===meId&&!!d&&d.status!=='resolved'&&d.status!=='closed');
}
async function delFile(f){
  if(!window.confirm('Удалить файл «'+f.original_name+'»?'))return;
  var s=await supabaseClient.storage.from('dispute-files').remove([f.path]);
  var r=await supabaseClient.from('dispute_files').delete().eq('path',f.path).select('path');
  if(s.error||r.error||!r.data||!r.data.length){cardMsg(DM,'err','Не удалось удалить файл.');return}
  FLASH=['ok','Файл удалён.'];loadOne(CUR);
}
async function delAdd(a){
  if(!window.confirm('Удалить приложение '+a.number+' вместе с файлами?'))return;
  var fl=FILES[a.id]||[];
  if(fl.length)await supabaseClient.storage.from('dispute-files').remove(fl.map(function(f){return f.path}));
  var f=await supabaseClient.from('dispute_files').delete().eq('addition_id',a.id);
  var r=await supabaseClient.from('dispute_additions').delete().eq('id',a.id).select('id');
  if(f.error||r.error||!r.data||!r.data.length){cardMsg(DM,'err','Не удалось удалить приложение.');return}
  FLASH=['ok','Приложение удалено.'];loadOne(CUR);
}
function authorLabel(a){return a.author_id===meId?'Вы':(ROLE[a.author_role]||'Участник')}
async function wdAdd(a){
  if(!window.confirm('Отозвать приложение '+a.number+'? Вторая сторона его больше не увидит, но в деле оно сохранится.'))return;
  var r=await supabaseClient.rpc('withdraw_addition',{p_addition:a.id,p_reason:null});
  if(r.error){cardMsg(DM,'err','Не удалось отозвать приложение.');return}
  FLASH=['ok','Приложение отозвано.'];loadOne(CUR);
}
async function wdDispute(id){
  if(!window.confirm('Отозвать претензию? Спор будет закрыт, материалы сохранятся в деле. Это действие нельзя отменить.'))return;
  var r=await supabaseClient.rpc('claimant_withdraw',{p_dispute:id});
  if(r.error){cardMsg(DM,'err','Не удалось отозвать претензию.');return}
  FLASH=['ok','Претензия отозвана и закрыта.'];loadOne(CUR);
}
async function loadData(id){
  try{
    var sel='id,dispute_id,number,content,created_at,author_id',T=supabaseClient.from('dispute_additions');
    var a=await Promise.all([
      T.select(sel+',author_role,visible_to_opponent,withdrawn_at').eq('dispute_id',id).order('number',{ascending:true}),
      supabaseClient.from('dispute_files').select('addition_id,path,original_name,size_bytes').eq('dispute_id',id).order('created_at',{ascending:true}),
      supabaseClient.from('dispute_events').select('from_status,to_status,comment,created_at').eq('dispute_id',id)
    ]);
    if(a[0].error)a[0]=await supabaseClient.from('dispute_additions').select(sel).eq('dispute_id',id).order('number',{ascending:true});
    ADD[id]=a[0].error?[]:a[0].data;
    ADD[id].forEach(function(x){FILES[x.id]=[]});
    if(!a[1].error)a[1].data.forEach(function(x){(FILES[x.addition_id]=FILES[x.addition_id]||[]).push(x)});
    EV[id]=a[2].error?[]:a[2].data;
    [a[0],a[1],a[2]].forEach(function(q){if(q.error){try{console.warn('loadData:',q.error.message)}catch(x){}}});
  }catch(x){ADD[id]=ADD[id]||[];EV[id]=EV[id]||[]}
}
async function addMaterial(did,role,text,files,shared){
  var r=await supabaseClient.from('dispute_additions').insert({dispute_id:did,author_id:meId,author_role:role,visible_to_opponent:role==='opponent'?!shared:!!shared,content:text}).select('id').single();
  if(r.error||!r.data)return -1;
  var failed=0;
  for(var i=0;i<files.length;i++){
    var f=files[i],ext=extOf(f.name),id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2);
    var path=did+'/'+r.data.id+'/'+id+'.'+ext;
    var up=await supabaseClient.storage.from('dispute-files').upload(path,f,{contentType:MIME[ext],upsert:false});
    if(up.error){failed++;continue}
    var fi=await supabaseClient.from('dispute_files').insert({dispute_id:did,addition_id:r.data.id,uploader_id:meId,path:path,original_name:f.name.slice(0,200),size_bytes:f.size,mime:MIME[ext]});
    if(fi.error)failed++;
  }
  return failed;
}
function makeTrack(status){
  var idx=0;STEPS.forEach(function(s,i){if(s[0]===status)idx=i});
  var ul=el('ul','track');
  STEPS.forEach(function(s,i){ul.appendChild(el('li',i<idx?'done':(i===idx?'now':''),s[1]))});
  return ul;
}
function badge(d){return el('span','badge b-'+d.status,LABEL[d.status]||d.status)}
function pane(title){var p=el('div','pane');if(title)p.appendChild(el('h3','',title));return p}
function kv(k,v){var r=el('div','kv');r.appendChild(el('span','dmeta',k));r.appendChild(el('b','',v));return r}
function who(d){
  var cl=d.claimant||{};
  if(IS_ADM)return 'Заявитель: '+(cl.full_name||cl.email||'без имени')+' → '+d.opponent_email;
  return d.claimant_id===meId?'Вторая сторона: '+d.opponent_email:'Вы вторая сторона';
}
function buildChat(d){
  var box=el('div','chatbox'),list=el('div','chatlist'),out=el('div','msg cmsg');
  box.appendChild(el('div','chead','💬 Переписка по спору'));box.appendChild(list);
  var canWrite=IS_ADM?['review','clarify','negotiation','resolved'].indexOf(d.status)>-1:d.status==='negotiation';
  async function refresh(){
    try{
      var r=await supabaseClient.from('messages').select('id,sender_id,sender_role,content,created_at').eq('dispute_id',d.id).order('created_at',{ascending:true});
      if(r.error){list.textContent='Не удалось загрузить переписку.';return}
      var atEnd=list.scrollTop+list.clientHeight>=list.scrollHeight-40;
      list.textContent='';
      if(!r.data.length)list.appendChild(el('p','empty','Сообщений пока нет.'));
      r.data.forEach(function(x){
        var row=el('div','msgrow'+(x.sender_id===meId?' me':''));
        row.appendChild(el('div','dmeta',(x.sender_id===meId?'Вы':(ROLE[x.sender_role]||'Участник'))+' · '+fmtDT(x.created_at)));
        row.appendChild(el('div','dtext',x.content));
        list.appendChild(row);
      });
      if(atEnd)list.scrollTop=list.scrollHeight;
    }catch(x){list.textContent='Не удалось загрузить переписку.'}
  }
  if(canWrite){
    var row=el('div','composer'),ta=el('textarea');ta.maxLength=3000;ta.placeholder='Напишите сообщение…';
    var send=actBtn('Отправить','btn',async function(){
      var t=ta.value.trim();if(!t){cardMsg(out,'err','Введите сообщение.');return}
      send.disabled=true;cardMsg(out);
      var r;
      try{r=await supabaseClient.from('messages').insert({dispute_id:d.id,sender_id:meId,content:t})}
      catch(x){r={error:{message:'network'}}}
      send.disabled=false;
      if(r.error){cardMsg(out,'err',isDenied(r.error)?'Отправка недоступна: статус спора изменился. Обновите страницу.':'Не удалось отправить сообщение. Проверьте соединение и повторите.');return}
      ta.value='';await refresh();list.scrollTop=list.scrollHeight;
    });
    row.appendChild(ta);row.appendChild(send);box.appendChild(row);
  }else box.appendChild(el('p','rej','Переписка сейчас недоступна: писать можно, пока претензия в статусе «Переговоры».'));
  box.appendChild(out);
  refresh().then(function(){list.scrollTop=list.scrollHeight});
  try{
    var ch=supabaseClient.channel('m'+d.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'dispute_id=eq.'+d.id},refresh).subscribe();
    CHATT.push(function(){supabaseClient.removeChannel(ch)});
  }catch(x){}
  var tm=setInterval(function(){if(!document.hidden)refresh()},15000);CHATT.push(function(){clearInterval(tm)});
  return box;
}
function timeline(d,see){
  var it=[{t:d.created_at,h:'Претензия подана'}];
  (ADD[d.id]||[]).forEach(function(x){it.push({t:x.created_at,h:'Приложение '+x.number+' · '+authorLabel(x),x:x.content,f:FILES[x.id],a:x})});
  (EV[d.id]||[]).forEach(function(n){it.push({t:n.created_at,h:(LABEL[n.from_status]||n.from_status)+' → '+(LABEL[n.to_status]||n.to_status),x:see?n.comment:'',e:1})});
  it.sort(function(a,b){return new Date(a.t)-new Date(b.t)});
  var ul=el('div','tl');
  it.forEach(function(i){
    var r=el('div','tli'+(i.e?' ev':''));
    r.appendChild(el('div','dmeta',fmtDT(i.t)));r.appendChild(el('b','',i.h));
    if(i.x)r.appendChild(el('div','dtext',i.x));
    if(i.f&&i.f.length)i.f.forEach(function(f){r.appendChild(fileRow(f,i.a,false))});
    if(i.a){
      var a=i.a,acts=el('div','btns');
      if(a.withdrawn_at)r.appendChild(el('div','dmeta','↩️ Отозвано автором, второй стороне не видно'));
      else{
        if(IS_ADM)r.appendChild(shareRow(a));
        if(canDel(a))acts.appendChild(a.visible_to_opponent?actBtn('Отозвать приложение','btn sec',function(){wdAdd(a)}):actBtn('Удалить приложение','btn sec',function(){delAdd(a)}));
      }
      if(acts.children.length)r.appendChild(acts);
    }
    ul.appendChild(r);
  });
  return ul;
}
function shareRow(a){
  var r=el('div','dmeta',a.visible_to_opponent?'👁 Видно второй стороне · ':'🔒 Только админ и заявитель · ');
  r.appendChild(actBtn(a.visible_to_opponent?'Скрыть':'Показать второй стороне','link',async function(){
    var u=await supabaseClient.from('dispute_additions').update({visible_to_opponent:!a.visible_to_opponent}).eq('id',a.id).select('id');
    if(u.error||!u.data||!u.data.length){cardMsg(DM,'err','Не удалось изменить доступ.');return}
    loadOne(CUR);
  }));
  return r;
}
function fileRow(f,a,meta){
  var r=el('div','frow'),h=el('span','dmeta');
  r.appendChild(actBtn('📎 '+f.original_name+' ('+fmtSize(f.size_bytes)+')','btn sec',function(){openFile(f.path,h,f.original_name)}));
  if(meta&&a)r.appendChild(el('span','dmeta',authorLabel(a)+' · '+fmtDate(a.created_at)));
  if(a&&canDel(a)&&(IS_ADM||!a.visible_to_opponent))r.appendChild(actBtn('Удалить','link',function(){delFile(f)}));
  r.appendChild(h);return r;
}
function filesPane(d){
  var all=[];(ADD[d.id]||[]).forEach(function(a){(FILES[a.id]||[]).forEach(function(f){all.push([f,a])})});
  var p=pane('Файлы дела ('+all.length+')');
  if(!all.length)p.appendChild(el('p','empty','Файлов пока нет.'));
  all.forEach(function(i){p.appendChild(fileRow(i[0],i[1],true))});
  return p;
}
function hint(d,mine){
  var s=d.status,a=d.approved_at;
  if(s==='rejected')return ['rej',IS_ADM?'Претензия отклонена.':mine?'Претензия отклонена администратором (комментарий в хронологии). Добавьте приложение и подайте повторно.':'Претензия отклонена администратором. Переписка недоступна.'];
  if(s==='clarify')return IS_ADM?['ask','Запрошены уточнения. Ждём приложение от заявителя.']:mine?['ask','Администратор запросил уточнения (см. хронологию). Добавьте приложение и отправьте претензию на проверку.']:null;
  if(s==='review'&&a)return ['rej',IS_ADM?'Одобрение приостановлено: вторая сторона видит спор с пометкой о повторной проверке.':mine?'Претензия возвращена на повторную проверку.':'Претензия на повторной проверке. Переписка временно недоступна.'];
  if(mine&&s==='new')return ['wait','Претензия ждёт проверки администратора. Второй стороне она будет передана только после проверки.'];
  if(mine&&s==='review')return ['wait','Администратор проверяет претензию.'];
  if(mine&&a)return ['wait','Проверка пройдена. Претензия передана второй стороне.'];
  return null;
}
async function setStatus(id,to,comment){
  try{
    var r=await supabaseClient.rpc('admin_set_status',{p_dispute:id,p_status:to,p_comment:comment||null});
    if(r.error){
      var m=r.error.message||'';
      cardMsg(DM,'err',m.indexOf('prepayment_required')>-1?'Нельзя передать дело второй стороне: сначала выставьте счёт на медиацию и отметьте его оплаченным (блок «Оплата медиации» ниже).':'Не удалось изменить решение: '+(m||'ошибка'));
      return;
    }
    FLASH=['ok','Решение сохранено и записано в историю.'];loadOne(CUR);
  }catch(x){cardMsg(DM,'err','Нет соединения с сервером.')}
}
async function loadNotes(id,box){
  box.textContent='Загрузка…';
  try{
    var r=await supabaseClient.from('dispute_notes').select('note,created_at').eq('dispute_id',id).order('created_at',{ascending:false});
    box.textContent='';
    if(r.error){box.appendChild(el('p','empty','Не удалось загрузить заметки.'));return}
    var ta=el('textarea');ta.maxLength=2000;ta.style.minHeight='70px';
    var add=actBtn('Добавить заметку','btn sec',async function(){
      var t=ta.value.trim();if(!t)return;
      var w=await supabaseClient.from('dispute_notes').insert({dispute_id:id,note:t});
      if(w.error){cardMsg(DM,'err','Не удалось сохранить заметку.');return}
      loadNotes(id,box);
    });
    box.appendChild(ta);var bw=el('div','btns');bw.appendChild(add);box.appendChild(bw);
    if(!r.data.length)box.appendChild(el('p','empty','Заметок пока нет. Их видит только администратор.'));
    r.data.forEach(function(n){var d=el('div','note');d.appendChild(el('div','dmeta',fmtDate(n.created_at)));d.appendChild(el('div','dtext',n.note));box.appendChild(d)});
  }catch(x){box.textContent='Не удалось загрузить заметки.'}
}
function adminActs(d,p){
  var btns=el('div','btns'),box=el('div','hidden'),lab=el('label'),ta=el('textarea'),pending=null,okw=el('div','btns');
  ta.maxLength=500;ta.style.minHeight='70px';
  function ask(to,text){pending=to;lab.textContent=text+'. Комментарий для заявителя и журнала:';ta.value='';box.classList.remove('hidden');ta.focus()}
  okw.appendChild(actBtn('Подтвердить','btn',function(){
    var t=ta.value.trim();if(t.length<5){cardMsg(DM,'err','Напишите комментарий (не короче 5 символов). Его увидит заявитель.');return}
    setStatus(d.id,pending,t);
  }));
  box.appendChild(lab);box.appendChild(ta);box.appendChild(okw);
  (FWD[d.status]||[]).forEach(function(f){
    btns.appendChild(actBtn(f[1],'btn',function(){
      if(f[0]==='negotiation'&&!window.confirm('Передать претензию второй стороне? Она увидит спор после регистрации с email '+d.opponent_email+'.'))return;
      if(f[0]==='closed'&&!window.confirm('Закрыть дело? Его можно будет открыть заново.'))return;
      setStatus(d.id,f[0],null);
    }));
  });
  if(ASK[d.status])btns.appendChild(actBtn('Запросить уточнения','btn sec',function(){ask('clarify','Запросить уточнения')}));
  if(REJ[d.status])btns.appendChild(actBtn('Отклонить','btn sec',function(){ask('rejected','Отклонить претензию')}));
  (BACK[d.status]||[]).forEach(function(f){btns.appendChild(actBtn(f[1],'btn sec',function(){ask(f[0],f[1])}))});
  if(d.approved_at)btns.appendChild(actBtn('Отправить приглашение повторно','btn sec',async function(){
    if(!window.confirm('Отправить приглашение повторно на '+d.opponent_email+'?'))return;
    var r=await supabaseClient.rpc('admin_resend_invite',{p_dispute:d.id});
    if(r.error){cardMsg(DM,'err','Не удалось отправить приглашение: '+(r.error.message||'ошибка'));return}
    cardMsg(DM,'ok','Приглашение отправлено на '+d.opponent_email+'.');
  }));
  p.appendChild(btns);p.appendChild(box);
}
function payErr(e){
  var m=(e&&e.message)||'';
  if(m.indexOf('bad_status')>-1)return 'Статус платежа уже изменился. Обновите страницу.';
  if(m.indexOf('forbidden')>-1)return 'Недостаточно прав.';
  if(m.indexOf('reason_required')>-1)return 'Укажите причину (не короче 5 символов).';
  if(m.indexOf('use_request_revert')>-1)return 'Оплата встречи отменяется в блоке «Заявки на регистрацию».';
  return 'Ошибка: '+(m||'неизвестная');
}
var PKIND={intro_meeting:'Встреча',mediation:'Медиация'};
var PSTAT={pending:'Ожидает оплаты',paid:'Оплачен',cancelled:'Отменён',canceled:'Отменён'};
function payActs(d,p){
  var list=el('div'),out=el('div','msg cmsg');
  var hrs=el('input');hrs.type='number';hrs.min='0.25';hrs.step='0.25';hrs.placeholder='Плановые часы, например 3';
  var note=el('input');note.type='text';note.maxLength=200;note.placeholder='Примечание (необязательно)';
  async function refresh(){
    list.textContent='Загрузка…';
    var r=await supabaseClient.rpc('admin_dispute_payments',{p_dispute:d.id});
    list.textContent='';
    if(r.error){list.appendChild(el('p','empty','Не удалось загрузить платежи.'));return}
    if(!r.data.length)list.appendChild(el('p','empty','Платежей по делу нет.'));
    r.data.forEach(function(x){
      var row=el('div','note');
      row.appendChild(el('div','dmeta',fmtDT(x.created_at)+' · '+(PKIND[x.kind]||x.kind)));
      row.appendChild(el('b','',x.amount_byn+' BYN · '+(PSTAT[x.status]||x.status)+(x.paid_at?' · оплачен '+fmtDT(x.paid_at):'')));
      if(x.note)row.appendChild(el('div','dtext',x.note));
      if(x.status==='pending'){
        var bw=el('div','btns');
        bw.appendChild(actBtn('Отметить оплаченным','btn',async function(){
          if(!window.confirm('Отметить платёж на '+x.amount_byn+' BYN оплаченным?'))return;
          var q=await supabaseClient.rpc('admin_confirm_payment',{p_payment:x.id});
          if(q.error){cardMsg(out,'err',payErr(q.error));return}
          cardMsg(out,'ok','Платёж отмечен оплаченным.');refresh();
        }));
        bw.appendChild(actBtn('Отменить','btn sec',async function(){
          if(!window.confirm('Отменить этот счёт?'))return;
          var q=await supabaseClient.rpc('admin_cancel_payment',{p_payment:x.id});
          if(q.error){cardMsg(out,'err',payErr(q.error));return}
          cardMsg(out,'ok','Счёт отменён.');refresh();
        }));
        row.appendChild(bw);
      }
      if(x.status==='paid'&&x.kind==='mediation'){
        var rb=el('div','btns');
        rb.appendChild(actBtn('Отменить оплату','btn sec',async function(){
          var why=window.prompt('Причина отмены оплаты (запишется в журнал):');
          if(why===null)return;
          why=why.trim();
          if(why.length<5){cardMsg(out,'err','Укажите причину (не короче 5 символов).');return}
          if(!window.confirm('Вернуть платёж на '+x.amount_byn+' BYN в статус «Ожидает оплаты»?'))return;
          var q=await supabaseClient.rpc('admin_revert_payment',{p_payment:x.id,p_reason:why});
          if(q.error){cardMsg(out,'err',payErr(q.error));return}
          cardMsg(out,'ok','Оплата отменена, платёж снова ожидает оплаты.');refresh();
        }));
        row.appendChild(rb);
      }
      list.appendChild(row);
    });
  }
  p.appendChild(list);
  p.appendChild(el('p','dmeta','Новый счёт на медиацию: сумма считается по тарифу из плановых часов.'));
  p.appendChild(hrs);p.appendChild(note);
  var bw2=el('div','btns');
  bw2.appendChild(actBtn('Выставить счёт','btn sec',async function(){
    var h=Number(hrs.value);
    if(!isFinite(h)||h<=0){cardMsg(out,'err','Укажите плановые часы.');return}
    var q=await supabaseClient.rpc('admin_create_mediation_invoice',{p_dispute:d.id,p_planned_hours:h,p_note:note.value.trim()||null});
    if(q.error){cardMsg(out,'err',payErr(q.error));return}
    hrs.value='';note.value='';cardMsg(out,'ok','Счёт выставлен.');refresh();
  }));
  p.appendChild(bw2);p.appendChild(out);
  refresh();
}
function canAttach(d,mine){
  if(IS_ADM)return d.status!=='closed';
  if(mine)return !!(CAN_ADD[d.status]||d.status==='negotiation');
  return d.status==='negotiation'&&!!d.approved_at;
}
function attachActs(d,p,mine){
  var role=IS_ADM?'admin':mine?'claimant':'opponent',out=el('div','msg cmsg'),bw=el('div','btns');
  var ta=el('textarea');ta.maxLength=3000;ta.placeholder='Пояснение к материалам (необязательно, если прикладываете файлы)';ta.style.minHeight='80px';
  var inp=el('input');inp.type='file';inp.multiple=true;inp.accept='.pdf,.jpg,.jpeg,.png,.docx';
  var hintEl=el('p','dmeta','Файлы: PDF, JPG, PNG, DOCX, до '+MAX_FILES+' файлов, каждый до 5 МБ.');
  var sel=el('p','dmeta','Файлы не выбраны.');
  inp.onchange=function(){var f=Array.prototype.slice.call(inp.files||[]);sel.textContent=f.length?'Выбрано: '+f.map(function(x){return x.name+' ('+fmtSize(x.size)+')'}).join(', ')+'. Нажмите «Прикрепить к делу».':'Файлы не выбраны.'};
  var shr=null,lb=null;
  if(IS_ADM){lb=el('label');shr=el('input');shr.type='checkbox';shr.style.width='auto';lb.appendChild(shr);lb.appendChild(document.createTextNode(' Показывать второй стороне'))}
  var addBtn=actBtn('Прикрепить к делу','btn',async function(){
    var t=ta.value.trim(),files=Array.prototype.slice.call(inp.files||[]),bad=checkFiles(files);
    if(bad){cardMsg(out,'err',bad);return}
    if(!files.length&&t.length<10){cardMsg(out,'err','Напишите не короче 10 символов или выберите файл.');return}
    addBtn.disabled=true;cardMsg(out,'','Сохраняем…');
    var failed=await addMaterial(d.id,role,t.length>=10?t:'Прикреплены файлы ('+files.length+')',files,shr&&shr.checked);
    if(failed<0){addBtn.disabled=false;cardMsg(out,'err','Не удалось добавить материалы.');return}
    FLASH=failed?['err','Сохранено, но не удалось загрузить файлов: '+failed+'. Добавьте их ещё раз.']:['ok','Материалы добавлены к делу.'];
    loadOne(CUR);
  });
  bw.appendChild(addBtn);
  if(mine&&(d.status==='clarify'||d.status==='rejected')){
    bw.appendChild(actBtn(d.status==='rejected'?'Подать повторно':'Отправить на проверку','btn',async function(){
      var r=await supabaseClient.rpc('claimant_resubmit',{p_dispute:d.id});
      if(r.error){cardMsg(out,'err',(r.error.message||'').indexOf('addition')>-1?'Сначала добавьте хотя бы одно новое приложение.':'Не удалось отправить. Попробуйте позже.');return}
      FLASH=['ok','Претензия отправлена на проверку.'];loadOne(CUR);
    }));
  }
  [ta,inp,sel,hintEl,lb,bw,out].filter(Boolean).forEach(function(e){p.appendChild(e)});
}
function renderDetail(){
  var d=DISP.find(function(x){return x.id===CUR}),root=$('detail');root.classList.remove('hidden');
  stopChats();root.textContent='';
  if(!d){closeDispute(true);return}
  var mine=d.claimant_id===meId,see=IS_ADM||mine,cl=d.claimant||{};
  var tb=el('div','btns');tb.appendChild(actBtn('← К списку дел','btn sec',function(){closeDispute()}));root.appendChild(tb);
  DM=el('div','msg cmsg');if(FLASH){cardMsg(DM,FLASH[0],FLASH[1]);FLASH=null}root.appendChild(DM);
  var p=pane(),h=el('h3','',d.title);h.appendChild(badge(d));p.appendChild(h);
  var g=el('div','grid');
  g.appendChild(kv('Подана',fmtDate(d.created_at)));g.appendChild(kv('Сумма',fmtMoney(d.amount)));
  if(IS_ADM)g.appendChild(kv('Заявитель',(cl.full_name||'без имени')+' ('+(cl.email||'—')+')'));
  else g.appendChild(kv('Ваша роль',mine?'Заявитель':'Вторая сторона'));
  if(see)g.appendChild(kv('Вторая сторона',d.opponent_email));
  p.appendChild(g);p.appendChild(el('p','dtext',d.description));root.appendChild(p);
  p=pane('Счёт');
  p.appendChild(kv('Номер',d.number||'не выставлен'));
  p.appendChild(kv('Сумма',fmtMoney(d.amount)+' '+(d.currency||'BYN')));
  p.appendChild(kv('Оплата',d.paid_at?('оплачен '+fmtDT(d.paid_at)):'не оплачен'));
  if(IS_ADM){
    var ib=el('div','btns');
    if(!d.number){
      ib.appendChild(actBtn('Выставить счёт','btn',async function(){
        var r=await supabaseClient.rpc('issue_invoice',{p_dispute:d.id});
        if(r.error){cardMsg(DM,'err',r.error.message);return}
        d.number=r.data.number;d.currency=r.data.currency;
        renderDetail();
      }));
    }
    if(!d.paid_at){
      ib.appendChild(actBtn('Отметить оплаченным','btn sec',async function(){
        var r=await supabaseClient.from('disputes').update({paid_at:new Date().toISOString()}).eq('id',d.id);
        if(r.error){cardMsg(DM,'err',r.error.message);return}
        d.paid_at=new Date().toISOString();renderDetail();
      }));
    }
    if(ib.children.length)p.appendChild(ib);
  }
  if(d.invite_url)p.appendChild(el('p','hint','Ссылка для второй стороны: '+d.invite_url));
  root.appendChild(p);
  p=pane('Статус');var ht=hint(d,mine);
  if(ht)p.appendChild(el('p',ht[0],ht[1]));
  if(d.status!=='rejected'&&d.status!=='clarify')p.appendChild(makeTrack(d.status));
  root.appendChild(p);
  var ainf=archInfo(d);
  if(ainf){p=pane('Архив');if(d.closed_at)p.appendChild(kv('Закрыто',fmtDate(d.closed_at)));p.appendChild(el('p',isDue(d)?'ask':'dmeta',ainf));root.appendChild(p)}
  if(IS_ADM){p=pane('Решение администратора');adminActs(d,p);root.appendChild(p)}
  if(IS_ADM){p=pane('Оплата медиации');payActs(d,p);root.appendChild(p)}
  if(mine&&!IS_ADM&&({new:1,review:1,clarify:1,negotiation:1})[d.status]){
    p=pane('Отзыв претензии');
    p.appendChild(el('p','dmeta','Если претензия больше не нужна, её можно отозвать. Спор закроется, материалы сохранятся в деле.'));
    p.appendChild(actBtn('Отозвать претензию','btn sec',function(){wdDispute(d.id)}));
    root.appendChild(p);
  }
  root.appendChild(filesPane(d));
  if(canAttach(d,mine)){p=pane('Прикрепить файл или пояснение');attachActs(d,p,mine);root.appendChild(p)}
  p=pane('Хронология');p.appendChild(timeline(d,see));root.appendChild(p);
  if(d.approved_at)root.appendChild(buildChat(d));
  if(IS_ADM){p=pane('Заметки админа');var nb=el('div');p.appendChild(nb);root.appendChild(p);loadNotes(d.id,nb)}
}
function openDispute(id){
  CUR=id;$('stubUser').classList.add('hidden');$('stubAdmin').classList.add('hidden');
  $('detail').classList.remove('hidden');$('detail').textContent='Загрузка…';
  loadData(id).then(function(){if(CUR===id){renderDetail();window.scrollTo(0,0)}});
}
async function loadOne(id){
  var r=await supabaseClient.from('disputes').select(colsFor()).eq('id',id).maybeSingle();
  if(!r.error){var i=DISP.findIndex(function(x){return x.id===id});if(r.data){if(i>-1)DISP[i]=r.data;else DISP.push(r.data)}else if(i>-1)DISP.splice(i,1)}
  await loadData(id);
  if(CUR===id)renderDetail();
}
function closeDispute(quiet){
  CUR=null;DM=null;stopChats();$('detail').classList.add('hidden');$('detail').textContent='';$(IS_ADM?'stubAdmin':'stubUser').classList.remove('hidden');
  if(quiet)drawList();else loadList();
}
function card(d){
  var c=el('div','dcard click'),h=el('h4','',d.title);
  h.appendChild(badge(d));c.appendChild(h);
  c.appendChild(el('p','dmeta','Подана '+fmtDate(d.created_at)+' · Сумма: '+fmtMoney(d.amount)+' · '+who(d)));
  c.appendChild(el('p','clip',d.description));var ai=archInfo(d);if(ai)c.appendChild(el('p','dmeta','🗄 '+ai));c.appendChild(el('p','go','Открыть дело →'));
  c.tabIndex=0;c.setAttribute('role','button');
  c.onclick=function(){openDispute(d.id)};
  c.onkeydown=function(e){if(e.key==='Enter')openDispute(d.id)};
  return c;
}
function drawList(){
  stopChats();
  if(IS_ADM)updArch();
  var box=$(IS_ADM?'admList':'disputeList');box.textContent='';
  var list=IS_ADM?DISP:DISP.filter(function(d){return curTab==='act'?ACTIVE[d.status]:!ACTIVE[d.status]});
  if(!list.length){box.appendChild(el('p','empty',IS_ADM?'Споров нет.':(curTab==='act'?'Активных споров нет.':'Архив пуст.')));return}
  list.forEach(function(d){box.appendChild(card(d))});
}
async function loadList(silent){
  var box=$(IS_ADM?'admList':'disputeList');
  if(!CUR&&!silent)box.textContent='Загрузка…';
  try{
    var q=supabaseClient.from('disputes').select(colsFor()).order('created_at',{ascending:false});
    var f=IS_ADM?$('admFilter').value:'';if(f)q=q.eq('status',f);
    var r=await q;
    if(r.error){
      if(silent)return;
      box.textContent='';box.appendChild(el('p','empty',isDenied(r.error)?'Нет доступа к списку споров. Выйдите и войдите снова.':'Не удалось загрузить споры. Обновите страницу.'));return;
    }
    DISP=r.data;if(!CUR)drawList();
  }catch(x){if(silent)return;box.textContent='';box.appendChild(el('p','empty','Не удалось загрузить споры. Проверьте соединение.'))}
}
$('tabAct').onclick=function(){curTab='act';$('tabAct').classList.add('on');$('tabArch').classList.remove('on');drawList()};
$('tabArch').onclick=function(){curTab='arch';$('tabArch').classList.add('on');$('tabAct').classList.remove('on');drawList()};
$('admFilter').onchange=function(){loadList()};
function addCounter(id,min){
  var t=$(id);if(!t||t.dataset.counter)return;
  t.dataset.counter='1';
  var c=el('p','hint','');t.parentNode.insertBefore(c,t.nextSibling);
  function u(){var n=t.value.trim().length;c.textContent=n+' симв.'+(n<min?' (нужно не меньше '+min+')':'')}
  t.addEventListener('input',u);
  if(t.form)t.form.addEventListener('reset',function(){setTimeout(u,0)});
  u();
}
addCounter('dDesc',20);
$('formDispute').addEventListener('submit',async function(e){
  e.preventDefault();msg('msgDispute');
  var title=$('dTitle').value.trim(),desc=$('dDesc').value.trim(),opp=$('dOpp').value.trim().toLowerCase();
  var raw=$('dAmount').value,amount=raw===''?0:Number(raw);
  if(title.length<3){msg('msgDispute','err','Укажите тему (не короче 3 символов).');return}
  if(desc.length<20){msg('msgDispute','err','Опишите суть спора подробнее (не короче 20 символов).');return}
  if(!isFinite(amount)||amount<0){msg('msgDispute','err','Сумма не может быть отрицательной.');return}
  if(!EMAIL_RE.test(opp)){msg('msgDispute','err','Введите корректный email второй стороны.');return}
  if(opp===meEmail.toLowerCase()){msg('msgDispute','err','Email второй стороны должен отличаться от вашего.');return}
  var files=Array.prototype.slice.call(($('dFiles')&&$('dFiles').files)||[]),bad=checkFiles(files);
  if(bad){msg('msgDispute','err',bad);return}
  busy('btnDispute',true);
  try{
    var r=await supabaseClient.from('disputes').insert({claimant_id:meId,opponent_email:opp,title:title,description:desc,amount:amount,status:'new'}).select('id').single();
    if(r.error||!r.data){
      fail('msgDispute',isDenied(r.error)
        ?'Подача претензии доступна после оплаты встречи с медиатором. Если встреча уже оплачена, а срок её действия не истёк, напишите нам.'
        :'Не удалось подать претензию. Повторите попытку позже.',r.error);
    }else{
      var failed=files.length?await addMaterial(r.data.id,'claimant','Файлы, приложенные к претензии',files):0;
      if(failed)msg('msgDispute','info','Претензия подана, но файлы загрузились не полностью. Добавьте их в карточке дела.');
      else msg('msgDispute','ok','Претензия подана. Статус: «Подана».');
      $('formDispute').reset();loadList();
    }
  }catch(x){fail('msgDispute','Нет соединения с сервером.',x)}
  busy('btnDispute',false);
});
var REQ_TXT={new:'Заявка принята и ожидает рассмотрения.',approved:'Заявка одобрена, ожидается оплата встречи.',paid:'Встреча оплачена.',registered:'Встреча оплачена.',rejected:'Заявка отклонена.'};
async function checkRight(){
  var f=$('formDispute');
  if(IS_ADM){f.classList.remove('hidden');return}
  var ok=true,seq=routeSeq,row=null;
  msg('msgDispute');
  try{
    var r=await supabaseClient.rpc('can_open_dispute');
    if(!r.error)ok=!!r.data;else{try{console.warn('can_open_dispute:',r.error.message)}catch(x){}}
  }catch(x){}
  try{
    var q=await supabaseClient.rpc('my_registration_request');
    if(!q.error)row=Array.isArray(q.data)?q.data[0]:q.data;
  }catch(x){}
  if(seq!==routeSeq)return;
  var until=row&&row.meeting_expires_at?fmtDate(row.meeting_expires_at):'';
  if(!ok){
    f.classList.add('hidden');
    var why=row&&REQ_TXT[row.status]?REQ_TXT[row.status]+' ':'';
    if(row&&(row.status==='paid'||row.status==='registered')&&until)why='Срок действия встречи истёк '+until+'. ';
    msg('msgDispute','info',why+'Подача претензии доступна после оплаты встречи с медиатором. Если встреча оплачена, а форма не появилась, напишите нам.');
    return;
  }
  f.classList.remove('hidden');
  if(until)msg('msgDispute','info','Встреча оплачена. Подача претензий доступна до '+until+'.');
}
function setupAdminRefresh(){
  if($('btnAdmRefresh')||!$('admList'))return;
  var wrap=el('div','btns'),stamp=el('span','dmeta','');
  var b=actBtn('Обновить список','btn sec',async function(){
    b.disabled=true;b.textContent='Обновляем…';
    await loadList();
    b.disabled=false;b.textContent='Обновить список';
    stamp.textContent='Обновлено в '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  });
  b.id='btnAdmRefresh';
  var sum=el('span','dmeta','');sum.id='archSummary';
  wrap.appendChild(b);wrap.appendChild(stamp);wrap.appendChild(sum);
  $('admList').parentNode.insertBefore(wrap,$('admList'));
}
var loadedId=null,routeSeq=0,lastSession=null;
setInterval(function(){if(IS_ADM&&loadedId&&!CUR&&!document.hidden)loadList(true)},60000);
async function fetchProfile(uid){
  for(var i=0;i<3;i++){
    try{
      var r=await supabaseClient.from('profiles').select('id,email,full_name,role').eq('id',uid).maybeSingle();
      if(!r.error&&r.data)return r.data;
    }catch(x){}
    await new Promise(function(ok){setTimeout(ok,700)});
  }
  return null;
}
async function route(session){
  var seq=++routeSeq;lastSession=session;
  if(recoveryMode){show('viewRecovery');return}
  if(!session){loadedId=null;if(location.hash==='#signup'){if($('authTabs'))$('authTabs').classList.remove('hidden');show('viewAuth');setTab(false)}else show('viewChoice');return}
  show('viewLoading');
  var p=await fetchProfile(session.user.id);
  if(seq!==routeSeq)return;
  show('viewCabinet');
  ['stubUser','stubAdmin','detail','btnRetry'].forEach(function(i){$(i).classList.add('hidden')});
  CUR=null;stopChats();
  if(!p){
    loadedId=null;
    $('roleBadge').textContent='';$('hello').textContent='';
    msg('msgCabinet','err','Не удалось загрузить профиль. Нажмите «Повторить» или выйдите и войдите снова.');
    $('btnRetry').classList.remove('hidden');
    return;
  }
  loadedId=session.user.id;
  msg('msgCabinet');
  IS_ADM=p.role==='admin';meId=session.user.id;meEmail=session.user.email||p.email||'';
  $('hello').textContent='Здравствуйте, '+(p.full_name||p.email||'пользователь');
  $('roleBadge').textContent=IS_ADM?'Администратор':'Пользователь';
  $(IS_ADM?'stubAdmin':'stubUser').classList.remove('hidden');
  if(IS_ADM)setupAdminRefresh();
  checkRight();
  loadList();
}
$('btnRetry').onclick=function(){route(lastSession)};
supabaseClient.auth.onAuthStateChange(function(event,session){
  if(event==='PASSWORD_RECOVERY'){recoveryMode=true}
  if(event==='TOKEN_REFRESHED'){lastSession=session;return}
  if(event==='SIGNED_IN'&&session&&session.user.id===loadedId&&!recoveryMode){lastSession=session;return}
  setTimeout(function(){route(session)},0);
});
setTimeout(function(){
  if(!loadedId&&!$('viewLoading').classList.contains('hidden')){
    supabaseClient.auth.getSession().then(function(r){route(r.data&&r.data.session)}).catch(function(){show('viewChoice')});
  }
},4000);

/* ---- Валюта: автоопределение по телефону, ручной выбор приоритетнее ---- */
var KZ_CODES=['700','701','702','703','704','705','706','707','708','747','771','775','776','777','778'];
function currencyByPhone(v){
  var d=String(v||'').replace(/\D/g,'');
  if(d.indexOf('00')===0)d=d.slice(2);
  if(d[0]==='8'&&d.length===11)d='7'+d.slice(1);
  if(d.indexOf('375')===0)return 'BYN';
  if(d[0]==='7'&&d.length>=11)return KZ_CODES.indexOf(d.substr(1,3))>-1?'KZT':'RUB';
  return null;
}
var CUR_KEY='ed_currency_touched';
var curTouched=false;
try{curTouched=sessionStorage.getItem(CUR_KEY)==='1'}catch(x){}
function setCurTouched(v){
  curTouched=!!v;
  try{v?sessionStorage.setItem(CUR_KEY,'1'):sessionStorage.removeItem(CUR_KEY)}catch(x){}
}
function initCurrency(){
  var sel=$('dCurrency'),ph=$('apPhone');
  if(!sel)return;
  if(curTouched)setCurTouched(true);
  sel.addEventListener('change',function(){setCurTouched(true)});
  if(ph)ph.addEventListener('blur',function(){
    if(curTouched)return;
    var c=currencyByPhone(this.value);
    if(c)sel.value=c;
  });
}
if(document.readyState!=='loading')initCurrency();
else document.addEventListener('DOMContentLoaded',initCurrency);
})();