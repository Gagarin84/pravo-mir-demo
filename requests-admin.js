(function () {
  var box = document.getElementById('reqBox');
  var list = document.getElementById('reqList');
  var msg = document.getElementById('msgReq');
  var adm = document.getElementById('stubAdmin');
  if (!box || !list || !adm) return;

  var css = '' +
  '#reqBox{--ink:#1d1d1f;--mute:#6e6e73;--line:#e8e8ed;--bg:#f5f5f7;--blue:#0071e3;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink)}' +
  '#reqBox h3{font-size:22px;font-weight:700;letter-spacing:-.02em;margin:0 0 16px}' +
  '#reqBox .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin-bottom:18px}' +
  '#reqBox .kpi{background:#fff;border-radius:18px;padding:16px 18px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 4px 16px rgba(0,0,0,.05);cursor:pointer;border:2px solid transparent;transition:transform .15s,border-color .15s}' +
  '#reqBox .kpi:hover{transform:translateY(-2px)}' +
  '#reqBox .kpi.on{border-color:var(--blue)}' +
  '#reqBox .kpi b{display:block;font-size:30px;font-weight:700;letter-spacing:-.03em;line-height:1.1}' +
  '#reqBox .kpi span{font-size:13px;color:var(--mute)}' +
  '#reqBox .bar{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-bottom:14px}' +
  '#reqBox .search{flex:1;min-width:200px;border:0;background:var(--bg);border-radius:12px;padding:11px 14px;font-size:15px;outline:none}' +
  '#reqBox .search:focus{box-shadow:0 0 0 3px rgba(0,113,227,.25)}' +
  '#reqBox .seg{display:inline-flex;background:var(--bg);border-radius:12px;padding:3px}' +
  '#reqBox .seg button{border:0;background:transparent;padding:7px 14px;border-radius:9px;font-size:14px;cursor:pointer;color:var(--mute)}' +
  '#reqBox .seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12);font-weight:600}' +
  '#reqBox .tw{background:#fff;border-radius:18px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 4px 16px rgba(0,0,0,.05);overflow:auto}' +
  '#reqBox table{width:100%;border-collapse:collapse;font-size:14px}' +
  '#reqBox th{position:sticky;top:0;background:rgba(255,255,255,.9);backdrop-filter:blur(8px);text-align:left;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--mute);padding:12px 16px;border-bottom:1px solid var(--line);cursor:pointer;white-space:nowrap;user-select:none}' +
  '#reqBox td{padding:14px 16px;border-bottom:1px solid var(--line);vertical-align:middle}' +
  '#reqBox tr.r{cursor:pointer;transition:background .12s}' +
  '#reqBox tr.r:hover{background:#fafafc}' +
  '#reqBox tr.open{background:#f5f9ff}' +
  '#reqBox .nm{font-weight:600}#reqBox .sub{color:var(--mute);font-size:13px}' +
  '#reqBox .pill{display:inline-block;padding:4px 11px;border-radius:99px;font-size:12px;font-weight:600;white-space:nowrap}' +
  '#reqBox .p-new{background:#e8f1ff;color:#0058b9}#reqBox .p-approved{background:#fff4e0;color:#a15c00}' +
  '#reqBox .p-paid{background:#e6f7ec;color:#1a7f3c}#reqBox .p-rejected{background:#ffe9e8;color:#c4281c}' +
  '#reqBox .p-registered{background:#efe9ff;color:#5b3cc4}' +
  '#reqBox .det td{background:#f5f9ff;padding:16px 20px}' +
  '#reqBox .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px 24px;margin-bottom:14px}' +
  '#reqBox .grid small{display:block;color:var(--mute);font-size:12px}' +
  '#reqBox .ab{border:0;border-radius:99px;padding:9px 18px;font-size:14px;font-weight:600;cursor:pointer;margin-right:8px}' +
  '#reqBox .ab:disabled{opacity:.55;cursor:wait}' +
  '#reqBox .ab.pr{background:var(--blue);color:#fff}#reqBox .ab.gh{background:#e8e8ed;color:var(--ink)}' +
  '#reqBox .ab.dn{background:#ffe9e8;color:#c4281c}' +
  '#reqBox .empty{padding:40px;text-align:center;color:var(--mute)}' +
  '#reqBox .upd{font-size:12px;color:var(--mute)}' +
  '#reqBox,#reqList{min-width:0;max-width:100%}#reqBox .tw{max-width:100%}' +
  '@media(max-width:700px){' +
  '#reqBox .tw{overflow:visible}' +
  '#reqBox table,#reqBox tbody,#reqBox tr,#reqBox td{display:block;width:100%;box-sizing:border-box}' +
  '#reqBox thead{display:none}' +
  '#reqBox tr.r{padding:12px 16px;border-bottom:1px solid var(--line)}' +
  '#reqBox tr.r td{border:0;padding:2px 0}' +
  '#reqBox tr.r td:nth-child(2){color:var(--mute);font-size:13px}' +
  '#reqBox tr.det td{padding:14px 16px;word-break:break-word}' +
  '#reqBox .bar{flex-direction:column;align-items:stretch}#reqBox .search{min-width:0;width:100%;box-sizing:border-box}' +
  '#reqBox .ab{margin-bottom:8px}' +
  '}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var LABEL = {new:'Новая', approved:'Одобрена', paid:'Оплачена', rejected:'Отклонена', registered:'Зарегистрирован'};
  var ORDER = ['new','approved','paid','registered','rejected'];
  var state = { rows: [], filter: 'all', q: '', sort: 'created_at', dir: -1, open: null, busy: false, updated: null };
  var REFRESH_MS = 30000;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  // Сообщение всегда видно (в общем CSS .msg скрыт без класса err/ok/info)
  function say(t, type) {
    if (!msg) return;
    msg.textContent = t || '';
    msg.className = 'msg' + (type ? ' ' + type : '');
    msg.style.display = t ? 'block' : 'none';
    if (t && !type) { msg.style.background = '#f5f5f7'; msg.style.color = '#6e6e73'; }
    else { msg.style.background = ''; msg.style.color = ''; }
  }
  function nameOf(r) {
    return r.applicant_type === 'company'
      ? ((r.company_form || '') + ' ' + (r.company_name || '')).trim()
      : (r.full_name || '');
  }
  function fmt(d) { return d ? new Date(d).toLocaleString('ru-RU', {day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—'; }
  function fmtTime(d) { return d ? d.toLocaleTimeString('ru-RU', {hour:'2-digit',minute:'2-digit',second:'2-digit'}) : ''; }

  var db = null;
  function getDb() {
    if (db) return db;
    try { if (typeof supabaseClient !== 'undefined' && supabaseClient && supabaseClient.rpc) { db = supabaseClient; return db; } } catch (e) {}
    var names = ['sb', 'supabaseClient', 'db', 'client', 'supa'];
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

  function visibleRows() {
    var q = state.q.trim().toLowerCase();
    var rows = state.rows.filter(function (r) {
      if (state.filter !== 'all' && r.status !== state.filter) return false;
      if (!q) return true;
      return (nameOf(r) + ' ' + r.email + ' ' + (r.phone || '') + ' ' + (r.contract_number || '')).toLowerCase().indexOf(q) > -1;
    });
    rows.sort(function (a, b) {
      var x = state.sort === 'name' ? nameOf(a).toLowerCase() : (a[state.sort] || '');
      var y = state.sort === 'name' ? nameOf(b).toLowerCase() : (b[state.sort] || '');
      return (x > y ? 1 : x < y ? -1 : 0) * state.dir;
    });
    return rows;
  }

  function actions(r) {
    var id = esc(r.id), d = state.busy ? ' disabled' : '';
    if (r.status === 'new') return '<button class="ab pr" data-a="approve" data-id="' + id + '"' + d + '>Одобрить</button><button class="ab dn" data-a="reject" data-id="' + id + '"' + d + '>Отклонить</button>';
    if (r.status === 'approved') return '<button class="ab pr" data-a="paid" data-id="' + id + '"' + d + '>Отметить оплату</button><button class="ab dn" data-a="reject" data-id="' + id + '"' + d + '>Отклонить</button>';
    if (r.status === 'paid') return '<button class="ab dn" data-a="unpay" data-id="' + id + '"' + d + '>Отменить оплату</button>';
    return '';
  }

  function detail(r) {
    var f = function (k, v) { return '<div><small>' + k + '</small>' + esc(v || '—') + '</div>'; };
    var g = r.applicant_type === 'company'
      ? f('Организация', nameOf(r)) + f('Контактное лицо', r.contact_person)
      : f('ФИО', r.full_name);
    return '<tr class="det"><td colspan="5"><div class="grid">' + g +
      f('Email', r.email) + f('Телефон', r.phone) + f('Адрес', r.address) +
      f('Подана', fmt(r.created_at)) + f('Одобрена', fmt(r.approved_at)) + f('Оплачена', fmt(r.paid_at)) +
      f('Договор', r.contract_number) + (r.reject_reason ? f('Причина отказа', r.reject_reason) : '') +
      '</div>' + actions(r) + '</td></tr>';
  }

  function render() {
    var cnt = { all: state.rows.length };
    ORDER.forEach(function (s) { cnt[s] = 0; });
    state.rows.forEach(function (r) { cnt[r.status] = (cnt[r.status] || 0) + 1; });
    var kp = [['all','Всего']].concat(ORDER.map(function (s) { return [s, LABEL[s]]; }));
    var h = '<div class="kpis">' + kp.map(function (k) {
      return '<div class="kpi' + (state.filter === k[0] ? ' on' : '') + '" data-f="' + k[0] + '"><b>' + (cnt[k[0]] || 0) + '</b><span>' + k[1] + '</span></div>';
    }).join('') + '</div>';
    h += '<div class="bar"><input class="search" id="reqSearch" placeholder="Поиск: имя, email, телефон, договор" value="' + esc(state.q) + '">' +
      '<div class="seg"><button data-f="all" class="' + (state.filter === 'all' ? 'on' : '') + '">Все</button>' +
      '<button data-f="new" class="' + (state.filter === 'new' ? 'on' : '') + '">Новые</button>' +
      '<button data-f="approved" class="' + (state.filter === 'approved' ? 'on' : '') + '">К оплате</button></div>' +
      '<button class="ab gh" data-a="reload">Обновить</button>' +
      '<span class="upd">' + (state.updated ? 'Обновлено в ' + fmtTime(state.updated) : '') + '</span></div>';
    var rows = visibleRows();
    var arrow = function (k) { return state.sort === k ? (state.dir > 0 ? ' ↑' : ' ↓') : ''; };
    h += '<div class="tw"><table><thead><tr>' +
      '<th data-s="name">Заявитель' + arrow('name') + '</th><th data-s="applicant_type">Тип' + arrow('applicant_type') + '</th>' +
      '<th data-s="email">Контакты' + arrow('email') + '</th><th data-s="created_at">Дата' + arrow('created_at') + '</th>' +
      '<th data-s="status">Статус' + arrow('status') + '</th></tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="5" class="empty">' + (state.rows.length ? 'Заявок по этому фильтру нет' : 'Заявок пока нет') + '</td></tr>';
    rows.forEach(function (r) {
      h += '<tr class="r' + (state.open === r.id ? ' open' : '') + '" data-id="' + esc(r.id) + '">' +
        '<td><div class="nm">' + esc(nameOf(r)) + '</div></td>' +
        '<td>' + (r.applicant_type === 'company' ? 'Организация' : 'Физлицо') + '</td>' +
        '<td>' + esc(r.email) + '<div class="sub">' + esc(r.phone || '') + '</div></td>' +
        '<td>' + fmt(r.created_at) + '</td>' +
        '<td><span class="pill p-' + esc(r.status) + '">' + esc(LABEL[r.status] || r.status) + '</span></td></tr>';
      if (state.open === r.id) h += detail(r);
    });
    h += '</tbody></table></div>';
    var keep = document.activeElement && document.activeElement.id === 'reqSearch';
    list.innerHTML = h;
    if (keep) { var s = document.getElementById('reqSearch'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }

  var lastLoad = 0;
  async function load(silent) {
    var c = getDb();
    if (!c) { say('Не удалось определить клиент Supabase. Обновите страницу.', 'err'); return; }
    if (!silent) say('Загрузка…');
    var res;
    try { res = await c.rpc('admin_list_requests'); }
    catch (e) { if (!silent) say('Нет соединения с сервером.', 'err'); return; }
    lastLoad = Date.now();
    if (res.error) { say('Ошибка загрузки заявок: ' + res.error.message, 'err'); return; }
    say('');
    state.rows = res.data || [];
    state.updated = new Date();
    render();
  }

  var ERR = {
    not_admin: 'Недостаточно прав.',
    not_found: 'Заявка не найдена.',
    wrong_status: 'Статус заявки уже изменился. Нажмите «Обновить».',
    bad_status: 'Статус заявки уже изменился. Нажмите «Обновить».',
    forbidden: 'Недостаточно прав.',
    reason_required: 'Укажите причину (не короче 5 символов).',
    already_registered: 'Клиент уже зарегистрирован, оплату отменить нельзя.'
  };
  function errText(e) {
    var m = (e && e.message) || '';
    for (var k in ERR) if (m.indexOf(k) > -1) return ERR[k];
    return 'Ошибка: ' + (m || 'неизвестная');
  }

  async function act(kind, id) {
    if (state.busy) return;
    var c = getDb(), res;
    if (!c) { say('Не удалось определить клиент Supabase. Обновите страницу.', 'err'); return; }
    var args, fn;
    if (kind === 'approve') {
      if (!window.confirm('Одобрить заявку? Заявитель получит письмо с дальнейшими шагами.')) return;
      fn = 'admin_approve_request'; args = { p_request_id: id };
    } else if (kind === 'reject') {
      var reason = prompt('Причина отказа (её увидит заявитель):');
      if (!reason || reason.trim().length < 3) { if (reason !== null) say('Укажите причину отказа (не короче 3 символов).', 'err'); return; }
      fn = 'admin_reject_request'; args = { p_request_id: id, p_reason: reason.trim() };
    } else if (kind === 'unpay') {
      var why = prompt('Причина отмены оплаты (запишется в журнал):');
      if (why === null) return;
      if (why.trim().length < 5) { say('Укажите причину (не короче 5 символов).', 'err'); return; }
      if (!window.confirm('Отменить оплату? Заявка вернётся в статус «Одобрена», номер договора и срок встречи будут сброшены.')) return;
      fn = 'admin_revert_paid'; args = { p_request_id: id, p_reason: why.trim() };
    } else {
      var num = prompt('Номер договора:');
      if (!num || !num.trim()) return;
      fn = 'admin_mark_paid'; args = { p_request_id: id, p_contract: num.trim() };
    }
    state.busy = true; render(); say('Выполняем…');
    try { res = await c.rpc(fn, args); }
    catch (e) { res = { error: { message: 'network' } }; }
    state.busy = false;
    if (res.error) { say(errText(res.error), 'err'); render(); return; }
    var okText = { approve: 'Заявка одобрена.', reject: 'Заявка отклонена.', paid: 'Оплата отмечена.', unpay: 'Оплата отменена, заявка снова «Одобрена».' }[kind];
    await load(true);
    say(okText, 'ok');
  }

  list.addEventListener('click', function (e) {
    var a = e.target.closest('[data-a]');
    if (a) { e.stopPropagation(); if (a.dataset.a === 'reload') { load().then(function () { if (!msg.textContent) say('Список обновлён.', 'ok'); }); } else act(a.dataset.a, a.dataset.id); return; }
    var f = e.target.closest('[data-f]');
    if (f) { state.filter = f.dataset.f; render(); return; }
    var s = e.target.closest('th[data-s]');
    if (s) { var k = s.dataset.s; state.dir = state.sort === k ? -state.dir : 1; state.sort = k; render(); return; }
    var r = e.target.closest('tr.r');
    if (r) { state.open = state.open === r.dataset.id ? null : r.dataset.id; render(); }
  });
  list.addEventListener('input', function (e) {
    if (e.target.id === 'reqSearch') { state.q = e.target.value; render(); }
  });

  // Первая загрузка при открытии панели админа и автообновление каждые 30 секунд
  var loaded = false;
  setInterval(function () {
    var shown = adm.offsetParent !== null;
    if (shown && !loaded) { loaded = true; load(); return; }
    if (!shown) { loaded = false; return; }
    if (!document.hidden && !state.busy && Date.now() - lastLoad > REFRESH_MS) load(true);
  }, 1000);
})();
