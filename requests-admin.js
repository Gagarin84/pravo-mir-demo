(function () {
  var box = document.getElementById('reqBox');
  var list = document.getElementById('reqList');
  var msg = document.getElementById('msgReq');
  var adm = document.getElementById('stubAdmin');
  if (!box || !list || !adm) return;

  var LABEL = {new:'Новая', approved:'Одобрена', paid:'Оплачена', rejected:'Отклонена', registered:'Зарегистрирован'};
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function say(t) { if (msg) { msg.textContent = t || ''; } }

  var db = null;
  function getDb() {
    if (db) return db;
    var names = ['sb', 'supabaseClient', 'db', 'client'];
    for (var i = 0; i < names.length; i++) {
      var c = window[names[i]];
      if (c && c.rpc && c.auth) { db = c; return db; }
    }
    var cfg = window.CONFIG || window.APP_CONFIG || window.SUPABASE_CONFIG || window.config || window;
    var url = cfg.SUPABASE_URL || cfg.supabaseUrl || cfg.url;
    var key = cfg.SUPABASE_ANON_KEY || cfg.supabaseAnonKey || cfg.anonKey || cfg.SUPABASE_KEY || cfg.key;
    if (url && key && window.supabase && window.supabase.createClient) {
      db = window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: false } });
    }
    return db;
  }

  function row(r) {
    var name = r.applicant_type === 'company'
      ? esc((r.company_form || '') + ' ' + (r.company_name || '')) + ' (' + esc(r.contact_person) + ')'
      : esc(r.full_name);
    var btn = '';
    if (r.status === 'new') {
      btn = '<button type="button" class="btn" data-a="approve" data-id="' + r.id + '">Одобрить</button> ' +
            '<button type="button" class="btn sec" data-a="reject" data-id="' + r.id + '">Отклонить</button>';
    } else if (r.status === 'approved') {
      btn = '<button type="button" class="btn" data-a="paid" data-id="' + r.id + '">Оплачено</button> ' +
            '<button type="button" class="btn sec" data-a="reject" data-id="' + r.id + '">Отклонить</button>';
    }
    return '<div class="sec2"><b>' + name + '</b> — ' + esc(LABEL[r.status] || r.status) + '<br>' +
      esc(r.email) + (r.phone ? ', ' + esc(r.phone) : '') + '<br>' + esc(r.address) + '<br>' +
      '<small>' + new Date(r.created_at).toLocaleString('ru-RU') +
      (r.contract_number ? ' · договор ' + esc(r.contract_number) : '') +
      (r.reject_reason ? ' · причина: ' + esc(r.reject_reason) : '') + '</small><br>' + btn + '</div>';
  }

  async function load() {
    var c = getDb();
    if (!c) { say('Не удалось определить клиент Supabase.'); return; }
    say('');
    var res = await c.rpc('admin_list_requests');
    if (res.error) { say('Ошибка загрузки заявок: ' + res.error.message); return; }
    list.innerHTML = res.data && res.data.length ? res.data.map(row).join('') : '<p class="hint">Заявок нет.</p>';
  }

  list.addEventListener('click', async function (e) {
    var b = e.target.closest('button[data-a]');
    if (!b) return;
    var c = getDb(), id = b.dataset.id, res;
    if (!c) return;
    if (b.dataset.a === 'approve') {
      res = await c.rpc('admin_approve_request', { p_request_id: id });
    } else if (b.dataset.a === 'reject') {
      var reason = prompt('Причина отказа:');
      if (!reason) return;
      res = await c.rpc('admin_reject_request', { p_request_id: id, p_reason: reason });
    } else {
      var num = prompt('Номер договора:');
      if (!num) return;
      res = await c.rpc('admin_mark_paid', { p_request_id: id, p_contract: num });
    }
    if (res.error) say('Ошибка: ' + res.error.message);
    load();
  });

  var loaded = false;
  function check() {
    if (!adm.classList.contains('hidden') && !loaded) { loaded = true; load(); }
    if (adm.classList.contains('hidden')) loaded = false;
  }
  new MutationObserver(check).observe(adm, { attributes: true, attributeFilter: ['class'] });
  check();
})();
