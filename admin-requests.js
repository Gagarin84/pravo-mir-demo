/* Заявки на регистрацию — только для консоли администратора */
(function(){
  var $=function(i){return document.getElementById(i)};
  function esc(s){return String(s||'').replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]})}
  function dt(v){if(!v)return'';var d=new Date(v);return d.toLocaleDateString('ru-RU')}

  function mount(){
    if($('reqConsole'))return;
    var box=$('box'); if(!box||!box.parentNode)return;
    var sec=document.createElement('section');
    sec.id='reqConsole';
    sec.style.marginTop='22px';
    sec.innerHTML='<div class="card" style="background:var(--glass);border:1px solid var(--line);border-radius:16px;padding:22px">'+
      '<h3 style="margin:0 0 6px">Заявки на регистрацию <span id="reqCount" style="color:var(--gold)">0</span></h3>'+
      '<div style="opacity:.75;font-size:14px;margin-bottom:12px">Одобрение открывает доступ к кабинету и отправляет приглашение.</div>'+
      '<div id="reqList"><p style="opacity:.7">Загрузка…</p></div></div>';
    box.parentNode.insertBefore(sec,box.nextSibling);
    load();
  }

  async function load(){
    var list=$('reqList'); if(!list)return;
    var r=await supabaseClient.from('registration_requests')
      .select('id,email,full_name,status,created_at')
      .order('created_at',{ascending:false}).limit(50);
    if(r.error){list.innerHTML='<p style="color:#ffb4b4">Нет доступа к заявкам: '+esc(r.error.message)+'</p>';return}
    var rows=r.data||[];
    if($('reqCount'))$('reqCount').textContent=rows.filter(function(x){return (x.status||'new')==='new'}).length;
    if(!rows.length){list.innerHTML='<p style="opacity:.7">Новых заявок нет.</p>';return}
    list.innerHTML=rows.map(function(x){
      var st=x.status||'new';
      var acts=(st==='new')
        ? '<div style="display:flex;gap:8px"><button class="btn" data-ok="'+x.id+'">Одобрить</button>'+
          '<button class="btn sec" data-no="'+x.id+'">Отклонить</button></div>'
        : '<span style="opacity:.8">'+(st==='approved'?'Одобрена':'Отклонена')+'</span>';
      return '<div class="row" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)">'+
        '<div><b>'+esc(x.email||x.full_name||'—')+'</b><div style="opacity:.7;font-size:13px">'+dt(x.created_at)+' · '+esc(x.full_name||'')+'</div></div>'+acts+'</div>';
    }).join('');
    list.querySelectorAll('[data-ok]').forEach(function(b){b.onclick=function(){decide(b.dataset.ok,'approved',b)}});
    list.querySelectorAll('[data-no]').forEach(function(b){b.onclick=function(){decide(b.dataset.no,'rejected',b)}});
  }

  async function decide(id,status,btn){
    if(status==='rejected'&&!confirm('Отклонить заявку?'))return;
    btn.disabled=true;
    if(status==='approved'){
      var r=await supabaseClient.functions.invoke('approve-request',{body:{request_id:id}});
      if(r.error||(r.data&&r.data.error)){alert('Не удалось: '+((r.data&&r.data.error)||r.error.message));btn.disabled=false;return}
      alert('Клиент создан, приглашение отправлено на '+((r.data&&r.data.email)||'почту'));
    }else{
      var u=await supabaseClient.from('registration_requests').update({status:'rejected'}).eq('id',id);
      if(u.error){alert('Ошибка: '+u.error.message);btn.disabled=false;return}
    }
    load();
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);
  else mount();
})();
