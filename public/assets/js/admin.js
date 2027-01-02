// Admin panel. Tuzilishi: 1) yordamchilar va oynalar  2) kirish  3) ma’lumotni yuklash
// 4) ro‘yxatlar  5) tahrirlash shakllari  6) sahifa shakllari  7) umumiy bo‘lim, qidiruv, menyu.
// Chat bo‘limlari: chat-admin.js va chat-servers-admin.js.
(() => {
  const config = window.supabaseConfig;
  if (!config || !window.supabase) return;
  const client = window.supabase.createClient(config.url, config.publishableKey);
  const turnstileSiteKey = '0x4AAAAAAFuyXzBFPW9rCtNg';
  const $ = (id) => document.getElementById(id);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = (value = '') => String(value ?? '').replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const months = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
  const narrow = matchMedia('(max-width: 60rem)');

  /* ── 1. Xabarcha, tasdiqlash, shakl tekshiruvi ───────────── */
  const toast = $('admin-status');
  let toastTimer = 0;
  const setStatus = (text, isError = false) => {
    clearTimeout(toastTimer);
    if (toast.matches(':popover-open')) toast.hidePopover();
    toast.textContent = text;
    toast.classList.toggle('xatoli', isError);
    if (!text) return;
    toast.showPopover();   // har safar qayta ochiladi: shunda ochiq oynaning ustida turadi
    toastTimer = setTimeout(() => toast.matches(':popover-open') && toast.hidePopover(), isError ? 9000 : 3200);
  };
  const confirmDialog = $('tasdiq');
  const ask = ({ title, text, action, danger = false, cancel = 'Bekor qilish' }) => new Promise((resolve) => {
    $('tasdiq-nom').textContent = title;
    $('tasdiq-matn').textContent = text;
    $('tasdiq-ha').textContent = action;
    $('tasdiq-yoq').textContent = cancel;
    $('tasdiq-ha').classList.toggle('xavfli', danger);
    // Javob tugma bosilishi bilan olinadi: “close” hodisasi kechikib, keyingi savolga aralashib ketishi mumkin
    confirmDialog.querySelector('form').onsubmit = (event) => { event.preventDefault(); confirmDialog.close(); resolve(event.submitter?.value === 'ha'); };
    confirmDialog.oncancel = () => resolve(false);
    confirmDialog.showModal();
  });

  // Shaklning hozirgi holati bitta satr sifatida: o‘zgarganini shu bilan bilamiz
  const snapshot = (form) => all('input, select, textarea', form).map((el) => (el.type === 'file' ? el.files.length : el.type === 'checkbox' ? el.checked : el.value)).join('\u0001');
  const clean = new Map();
  const markClean = (form) => { clean.set(form, snapshot(form)); form.classList.remove('ozgargan'); };
  const isDirty = (form) => clean.has(form) && clean.get(form) !== snapshot(form);

  const formError = (form, text = '') => { const box = form.querySelector('.form-xato'); box.textContent = text; box.hidden = !text; };
  const fieldError = (el, text = '') => {
    const holder = el.closest('.maydon') || el.parentElement;
    let note = holder.querySelector('.maydon-xato');
    if (!text) { note?.remove(); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-errormessage'); return; }
    if (!note) { note = document.createElement('small'); note.className = 'maydon-xato'; holder.append(note); }
    note.id = `${el.id || 'maydon'}-xato`;
    note.textContent = text;
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-errormessage', note.id);
  };
  const problem = (el) => {
    const v = el.validity;
    if (v.valid && !(el.required && typeof el.value === 'string' && !el.value.trim())) return '';
    if (v.valueMissing || v.valid) return 'Bu maydonni to‘ldiring.';
    if (el.dataset.xato) return el.dataset.xato;
    if (v.typeMismatch) return el.type === 'email' ? 'Email manzilini to‘liq yozing.' : 'Havolani to‘liq yozing, https:// bilan.';
    if (v.rangeUnderflow) return `Eng kami ${el.min}.`;
    if (v.rangeOverflow) return `Eng ko‘pi ${el.max}.`;
    if (v.stepMismatch) return `Qadam ${el.step}: masalan 8 yoki 8.5.`;
    return 'Qiymatni tekshiring.';
  };
  const showFieldError = (el, text) => { el.closest('details')?.setAttribute('open', ''); fieldError(el, text); el.focus(); };
  const validate = (form) => {
    let first = null;
    all('input, select, textarea', form).forEach((el) => {
      if (el.type === 'hidden') return;
      const text = problem(el);
      fieldError(el, text);
      if (text) first ??= el;
    });
    if (first) { first.closest('details')?.setAttribute('open', ''); first.focus(); }
    return !first;
  };
  class FieldError extends Error { constructor(id, message) { super(message); this.el = typeof id === 'string' ? $(id) : id; } }
  document.addEventListener('input', (event) => { if (event.target.getAttribute?.('aria-invalid')) fieldError(event.target); });

  // Bazadan qaytgan xatoni tushunarli gapga aylantiradi
  const explain = (error) => {
    if (error instanceof FieldError || error?.plain) return error.message;
    const text = `${error?.code || ''} ${error?.message || ''}`;
    if (/23505|duplicate key/.test(text)) return 'Bunday yozuv allaqachon bor.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(text)) return 'Internetga ulanib bo‘lmadi. Yozganlaringiz joyida, qayta urinib ko‘ring.';
    if (/JWT|42501|permission|row-level/i.test(text)) return 'Ruxsat berilmadi. Sahifani yangilab, qayta kiring.';
    if (/42P01|PGRST205|does not exist|schema cache/i.test(text)) return 'Bazada kerakli jadval topilmadi. supabase papkasidagi migratsiyani bajaring.';
    return 'Saqlanmadi. Qayta urinib ko‘ring.';
  };
  const plain = (message) => Object.assign(new Error(message), { plain: true });
  // RLS ruxsat bermasa Supabase xato emas, bo‘sh javob qaytaradi; uni “saqlandi” deb ko‘rsatmaymiz
  const must = async (query) => {
    const { data, error } = await query;
    if (error) throw error;
    if (Array.isArray(data) && !data.length) throw plain('O‘zgarish bazaga yozilmadi. Sahifani yangilab, qayta kiring.');
    return data;
  };
  window.adminUI = { ask, setStatus, explain, narrow };

  /* ── 2. Kirish ───────────────────────────────────────────── */
  const loginView = $('login-view'), dashboard = $('dashboard-view'), loginError = $('login-error'), turnstileBox = $('admin-turnstile');
  let currentUserId = null, adminTurnstileWidget = null, authTurn = 0;
  const notifyChatAdminAuth = (ok) => document.dispatchEvent(new Event(ok ? 'admin:authenticated' : 'admin:unauthenticated'));
  const showLogin = () => {
    $('kutish').hidden = true; loginView.hidden = false; dashboard.hidden = true;
    if (currentUserId) { all('dialog[open]').forEach((d) => d.close()); clean.clear(); }
    currentUserId = null; notifyChatAdminAuth(false);
  };
  const showDashboard = async (user) => {
    const turn = ++authTurn;
    if (!user) return showLogin();
    // Supabase oynaga qaytilganda ham “kirdi” deb xabar beradi: shu odam allaqachon ichkarida bo‘lsa, hech narsani qayta yuklamaymiz
    if (user.id === currentUserId) return;
    const { data: row, error } = await client.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    if (turn !== authTurn) return;
    if (error || !row) {
      if (!error) await client.auth.signOut();
      showLogin();
      loginError.textContent = error ? 'Admin ekaningizni tekshirib bo‘lmadi. Internetni tekshirib, sahifani yangilang.' : 'Parol to‘g‘ri, lekin bu hisob admin emas.';
      loginError.hidden = false;
      return;
    }
    currentUserId = user.id;
    $('kutish').hidden = true; loginView.hidden = true; dashboard.hidden = false;
    $('admin-user').textContent = user.email || 'admin';
    notifyChatAdminAuth(true);
    route();
    await loadAll();
  };
  const getAdminCaptchaToken = () => new Promise((resolve, reject) => {
    if (!window.turnstile || !turnstileBox) return reject(plain('Xavfsizlik tekshiruvi yuklanmadi. Sahifani yangilang.'));
    if (adminTurnstileWidget !== null) { try { window.turnstile.remove(adminTurnstileWidget); } catch {} adminTurnstileWidget = null; turnstileBox.replaceChildren(); }
    adminTurnstileWidget = window.turnstile.render(turnstileBox, {
      sitekey: turnstileSiteKey, theme: isDark() ? 'dark' : 'light', callback: resolve,
      'expired-callback': () => reject(plain('Xavfsizlik tekshiruvi muddati o‘tdi. Qayta urinib ko‘ring.')),
      'error-callback': () => reject(plain('Xavfsizlik tekshiruvidan o‘tilmadi. Qayta urinib ko‘ring.')),
    });
  });
  $('login-form').noValidate = true;
  $('login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    loginError.hidden = true;
    if (!validate(event.target)) return;
    const button = event.target.querySelector('[type=submit]');
    button.disabled = true; button.textContent = 'Tekshirilmoqda…';
    try {
      const captchaToken = await getAdminCaptchaToken();
      const { data: { user }, error } = await client.auth.signInWithPassword({ email: $('login-email').value.trim(), password: $('login-password').value, options: { captchaToken } });
      if (error) throw plain(/invalid login/i.test(error.message) ? 'Email yoki parol noto‘g‘ri.' : /captcha/i.test(error.message) ? 'Xavfsizlik tekshiruvidan o‘tilmadi. Qayta urinib ko‘ring.' : error.message || 'Kirib bo‘lmadi.');
      $('login-password').value = '';
      await showDashboard(user);
    } catch (error) {
      loginError.textContent = error.plain ? error.message : 'Kirib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.';
      loginError.hidden = false;
    } finally { button.disabled = false; button.textContent = 'Kirish'; }
  });
  $('parol-korsat').addEventListener('click', (event) => {
    const show = $('login-password').type === 'password';
    $('login-password').type = show ? 'text' : 'password';
    event.target.textContent = show ? 'Yashirish' : 'Ko‘rsatish';
    event.target.setAttribute('aria-pressed', String(show));
  });
  $('logout-button').addEventListener('click', async () => {
    if (dirtyForms().length && !await ask({ title: 'Chiqilsinmi?', text: 'Saqlanmagan o‘zgarishlar yo‘qoladi.', action: 'Chiqish', danger: true })) return;
    await client.auth.signOut(); await showDashboard(null);
  });

  /* ── 3. Ma’lumot ─────────────────────────────────────────── */
  const data = { books: [], media: [], updates: [], timeline: [], words: [], tracks: [], folders: [], notes: [], about: {}, settings: {}, countdown: null };
  const byOrder = (query) => query.order('position').order('created_at');
  const SOURCES = {
    settings: () => client.from('now_settings').select('*').eq('id', 'default').maybeSingle(),
    countdown: () => client.from('countdown_ribbon').select('*').eq('id', 'default').maybeSingle(),
    about: () => client.from('about_content').select('*').eq('id', 'default').maybeSingle(),
    books: () => byOrder(client.from('books').select('*')),
    media: () => byOrder(client.from('media_items').select('*')),
    updates: () => client.from('updates').select('*').order('published_on', { ascending: false }).order('position').order('created_at', { ascending: false }),
    timeline: () => client.from('timeline_events').select('*').order('year').order('month', { ascending: true, nullsFirst: true }).order('position').order('created_at'),
    words: () => client.from('words').select('*').order('position').order('word'),
    tracks: () => byOrder(client.from('playlist_tracks').select('*')),
    folders: () => byOrder(client.from('playlist_folders').select('*')),
    notes: () => byOrder(client.from('playlist_notes').select('*')),
  };
  const SOURCE_NAMES = { settings: 'Diqqat markazi', countdown: 'Sanoq', about: 'O‘zim haqimda', books: 'Kitoblar', media: 'Kinolar', updates: 'Nimadir', timeline: 'Yo‘lim', words: 'Words', tracks: 'Treklar', folders: 'Folderlar', notes: 'Qaydlar' };
  const failed = new Set(), loaded = new Set();
  const load = async (keys) => {
    await Promise.all(keys.map(async (key) => {
      let result;
      try { result = await SOURCES[key](); } catch (error) { result = { error }; }
      if (result.error) { failed.add(key); console.error(`${key} yuklanmadi:`, result.error); return; }
      failed.delete(key); loaded.add(key);
      data[key] = result.data || (Array.isArray(data[key]) ? [] : key === 'countdown' ? null : {});
    }));
    const box = $('yuklash-xato');
    box.hidden = !failed.size;
    box.querySelector('p').textContent = failed.size ? `Yuklanmadi: ${[...failed].map((k) => SOURCE_NAMES[k]).join(', ')}. Internetni va Supabase jadvallarini tekshiring.` : '';
    renderAll(keys);
  };
  const loadAll = () => load(Object.keys(SOURCES));
  $('qayta-yukla').addEventListener('click', () => load([...failed]));

  /* ── 4. Ro‘yxatlar ───────────────────────────────────────── */
  const plural = (n, word) => `${n} ta ${word}`;
  const safeImage = (url) => (/^(https?:|blob:)/i.test(url || '') ? url : '');
  const thumb = (url, kind, fallback = '', color = '') => `<span class="rasm ${kind}"${color ? ` style="--folder:${esc(color)}"` : ''}>${safeImage(url) ? `<img src="${esc(url)}" alt="" loading="lazy" data-zaxira="${esc(fallback)}">` : esc(fallback)}</span>`;
  const initial = (text) => (text || '?').trim().charAt(0).toUpperCase();
  const validHex = (value) => /^#[0-9a-fA-F]{6}$/.test(value || '');
  const platforms = { spotify: 'Spotify', yandex: 'Yandex Music', apple: 'Apple Music', youtube: 'YouTube' };
  const mediaTypes = { movie: 'Film', series: 'Serial', animation: 'Multfilm', documentary: 'Hujjatli', anime: 'Anime', other: 'Boshqa' };
  const tracksIn = (id) => data.tracks.filter((track) => track.folder_id === id).length;
  const formatDate = (value) => { const [y, m, d] = String(value || '').split('-').map(Number); return d ? `${d}-${months[m - 1].toLowerCase()}, ${y}` : ''; };
  const join = (...parts) => parts.filter(Boolean).join(', ');
  const visibility = [['', 'Hammasi'], ['ha', 'Saytda', (x) => x.is_published], ['yoq', 'Yashirin', (x) => !x.is_published]];

  const LISTS = {
    updates: { table: 'updates', form: 'update', section: 'nimadir', word: 'qayd', filters: visibility, name: (x) => x.title, meta: (x) => join(formatDate(x.published_on), x.source), search: (x) => x.content, empty: 'Hali qayd yo‘q. Kichik yangilik ham bo‘laveradi.' },
    timeline: { table: 'timeline_events', form: 'timeline', section: 'yolim', word: 'voqea', filters: visibility, name: (x) => x.title, lead: (x) => `<span class="yil">${esc(x.year)}<small>${x.month ? months[x.month - 1] : ''}</small></span>`, meta: (x) => x.description, tag: (x) => x.is_current && 'Hozirgi bosqich', empty: 'Yo‘lingizdagi birinchi voqeani qo‘shing.' },
    books: {
      table: 'books', form: 'book', section: 'kitoblar', word: 'kitob', order: true, name: (x) => x.title, meta: (x) => join(x.author, x.year), lead: (x) => thumb(x.cover_url, 'kitob', initial(x.title)),
      status: { reading: 'O‘qiyapman', paused: 'Pauza', finished: 'Tugatdim' }, empty: 'Hali kitob yo‘q. O‘qiyotganingizdan boshlang.',
    },
    media: {
      table: 'media_items', form: 'media', section: 'kinolar', word: 'kino', order: true, name: (x) => x.title, meta: (x) => join(mediaTypes[x.type], x.year, x.rating != null && `${x.rating}/10`), lead: (x) => thumb(x.poster_url, 'kitob', initial(x.title)),
      status: { watched: 'Ko‘rganman', watching: 'Ko‘ryapman', watchlist: 'Ko‘rmoqchiman' }, empty: 'Hali kino yo‘q.',
    },
    words: { table: 'words', form: 'word', section: 'sozlar', word: 'so‘z', order: true, filters: visibility, name: (x) => x.word, big: true, meta: (x) => x.definition, pre: (x) => join(x.part_of_speech, x.level), search: (x) => [x.examples, x.synonyms].flat().join(' '), empty: 'Lug‘at bo‘sh. Bugun o‘rgangan so‘zingizni yozing.' },
    folders: { table: 'playlist_folders', form: 'playlist-folder', section: 'folderlar', word: 'folder', order: true, filters: visibility, name: (x) => x.name, meta: (x) => (tracksIn(x.id) ? plural(tracksIn(x.id), 'trek') : 'Hali bo‘sh'), lead: (x) => thumb(x.cover_url, 'kasseta', '', validHex(x.color) ? x.color : '#A8A5FF'), search: (x) => x.description, empty: 'Hali folder yo‘q. Har folder saytda bitta kasseta bo‘lib chiqadi.' },
    tracks: { table: 'playlist_tracks', form: 'playlist', section: 'treklar', word: 'trek', order: true, filters: visibility, name: (x) => x.title, meta: (x) => join(x.artist, data.folders.find((f) => f.id === x.folder_id)?.name || 'foldersiz', Object.keys(platforms).filter((k) => x.links?.[k]).map((k) => platforms[k]).join(' va ') || 'havola yo‘q'), lead: (x) => thumb(x.cover_url, 'plastinka', '♪'), empty: 'Hali trek yo‘q.' },
    notes: { table: 'playlist_notes', form: 'playlist-note', section: 'qaydlar', word: 'qayd', order: true, name: (x) => x.content, meta: () => '', empty: 'Hali qayd yo‘q. Bu matnlar playlist sahifasida treklar ostida chiqadi.' },
  };
  const view = Object.fromEntries(Object.keys(LISTS).map((key) => [key, { query: '', filter: '', order: null }]));
  const filtersOf = (list) => list.filters || (list.status && [['', 'Hammasi'], ...Object.entries(list.status).map(([k, label]) => [k, label, (x) => x.status === k]), ['yoq', 'Yashirin', (x) => !x.is_published]]);

  const row = (key, item, index, total) => {
    const list = LISTS[key], ordering = !!view[key].order, name = list.name(item), id = esc(item.id);
    const end = ordering
      ? `<div class="surish"><button class="tugma belgi" type="button" data-surish="-1" ${index ? '' : 'disabled'} aria-label="${esc(name)}: yuqoriga">${icon('yuqori')}</button><button class="tugma belgi" type="button" data-surish="1" ${index < total - 1 ? '' : 'disabled'} aria-label="${esc(name)}: pastga">${icon('past')}</button></div>`
      : `${list.status ? `<select class="holat" data-holat aria-label="${esc(name)}: holati">${Object.entries(list.status).map(([k, label]) => `<option value="${k}"${item.status === k ? ' selected' : ''}>${label}</option>`).join('')}</select>` : ''}
        <label class="korinish"><span>${item.is_published ? 'Saytda' : 'Yashirin'}</span><input class="kalit" type="checkbox" role="switch" data-korinish aria-label="${esc(name)}: saytda ko‘rsatish"${item.is_published ? ' checked' : ''}></label>
        <button class="tugma belgi" type="button" data-amal aria-haspopup="true" aria-label="${esc(name)}: amallar">${icon('nuqta')}</button>`;
    const text = `<span class="nom${list.big ? ' katta' : ''}">${esc(name)}</span>${list.tag?.(item) ? `<span class="teg">${list.tag(item)}</span>` : ''}${list.pre?.(item) ? `<i class="turkum">${esc(list.pre(item))}</i>` : ''}${list.meta(item) ? `<span class="meta">${esc(list.meta(item))}</span>` : ''}`;
    return `<li class="qator${item.is_published ? '' : ' yashirin'}" data-id="${id}" data-key="${key}">${list.lead?.(item) || ''}${ordering ? `<div class="asosi">${text}</div>` : `<button class="asosi" type="button" data-och>${text}</button>`}<div class="qator-oxir">${end}</div></li>`;
  };
  const renderList = (key) => {
    const list = LISTS[key], state = view[key], items = state.order || data[key], box = $(`${key}-list`), filters = filtersOf(list);
    const filterBox = document.querySelector(`[data-filtr="${key}"]`);
    if (filterBox) filterBox.hidden = !list.status && !state.filter && data[key].every((x) => x.is_published);
    if (filterBox) filterBox.innerHTML = filters.map(([value, label, test]) => { const n = test ? items.filter(test).length : items.length; return value && !n && state.filter !== value ? '' : `<button type="button" data-qiymat="${value}" aria-pressed="${state.filter === value}">${label} <span>${n}</span></button>`; }).join('');
    const q = state.query.trim().toLowerCase(), test = filters?.find(([value]) => value === state.filter)?.[2];
    const shown = state.order ? items : items.filter((x) => (!test || test(x)) && (!q || `${list.name(x)} ${list.meta(x)} ${list.search?.(x) || ''}`.toLowerCase().includes(q)));
    box.innerHTML = !loaded.has(key) ? `<li class="bosh-holat">${failed.has(key) ? 'Ro‘yxat yuklanmadi.' : 'Yuklanmoqda…'}</li>`
      : !data[key].length ? `<li class="bosh-holat"><p>${list.empty}</p><button class="asosiy" type="button" data-add="${list.form}">${icon('plus')}Birinchisini qo‘shish</button></li>`
        : shown.length ? shown.map((x, i) => row(key, x, i, shown.length)).join('') : '<li class="bosh-holat"><p>Bunday yozuv topilmadi.</p><button class="tugma" type="button" data-tozala>Filtrni tozalash</button></li>';
    $(`asbob-${key}`).hidden = !!state.order || data[key].length < 2;
    $(`tartib-${key}`)?.toggleAttribute('hidden', !state.order);
    const hidden = data[key].filter((x) => !x.is_published).length;
    $(`izoh-${list.section}`).textContent = !loaded.has(key) ? '' : data[key].length ? `${plural(data[key].length, list.word)}${hidden ? `, ${hidden} tasi yashirin` : ''}` : '';
    document.querySelector(`[data-son="${list.section}"]`).textContent = data[key].length || '';
  };
  const RENDER_ALSO = { folders: ['tracks'], tracks: ['folders'] };
  const renderAll = (keys) => {
    new Set(keys.flatMap((key) => [key, ...(RENDER_ALSO[key] || [])])).forEach((key) => { if (LISTS[key]) renderList(key); });
    // Yozib turilgan, hali saqlanmagan sahifa shakli ustidan yozilmaydi
    PAGE_FORMS.forEach(({ key, form, fill }) => { if (keys.includes(key) && loaded.has(key) && !isDirty(form)) { fill(); markClean(form); } });
    renderOverview();
  };
  // Muqova ochilmasa, o‘rniga bosh harf
  document.addEventListener('error', (event) => { const img = event.target; if (img.matches?.('.rasm img')) img.replaceWith(img.dataset.zaxira || ''); }, true);

  const itemOf = (el) => { const li = el.closest('[data-id]'); return li && { key: li.dataset.key, list: LISTS[li.dataset.key], item: data[li.dataset.key].find((x) => x.id === li.dataset.id) }; };
  const quickUpdate = async (key, item, change, done) => {
    try { await must(client.from(LISTS[key].table).update(change).eq('id', item.id).select('id')); Object.assign(item, change, { updated_at: new Date().toISOString() }); setStatus(done); } catch (error) { setStatus(explain(error), true); }
    renderAll([key]);
  };
  document.addEventListener('change', (event) => {
    const el = event.target;
    if (!el.matches('[data-korinish], [data-holat]')) return;
    const { key, list, item } = itemOf(el), focus = () => document.querySelector(`[data-key="${key}"][data-id="${item.id}"] ${el.matches('[data-holat]') ? '[data-holat]' : '[data-korinish]'}`)?.focus();
    el.disabled = true;
    (el.matches('[data-holat]') ? quickUpdate(key, item, { status: el.value }, `${list.name(item)}: ${list.status[el.value]}`)
      : quickUpdate(key, item, { is_published: el.checked }, el.checked ? 'Endi saytda ko‘rinadi.' : 'Saytdan yashirildi.')).then(focus);
  });
  document.addEventListener('input', (event) => { const key = event.target.dataset?.izla; if (key) { view[key].query = event.target.value; renderList(key); } });

  const menu = $('amallar');
  let menuTarget = null, menuButton = null;
  const openMenu = (button) => {
    menuTarget = itemOf(button); menuButton = button;
    menu.innerHTML = `<button type="button" data-menyu="och">Tahrirlash</button><button type="button" data-menyu="nusxa">Nusxasini olish</button><button type="button" class="xavfli-matn" data-menyu="ochir">${icon('kotar')}O‘chirish</button>`;
    menu.showPopover();
    const b = button.getBoundingClientRect(), m = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(b.right - m.width, innerWidth - m.width - 8))}px`;
    menu.style.top = `${b.bottom + m.height + 12 > innerHeight ? Math.max(8, b.top - m.height - 4) : b.bottom + 4}px`;
    menu.querySelector('button').focus();
  };
  menu.addEventListener('keydown', (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]; if (!step) return;
    event.preventDefault(); const buttons = all('button', menu); buttons.at((buttons.indexOf(document.activeElement) + step) % buttons.length).focus();
  });
  addEventListener('scroll', () => menu.matches(':popover-open') && menu.hidePopover(), { passive: true, capture: true });
  const remove = async ({ key, list, item }) => {
    const name = list.name(item), short = name.length > 60 ? `${name.slice(0, 60)}…` : name;
    const n = key === 'folders' ? tracksIn(item.id) : 0;
    if (!await ask({ title: `“${short}” o‘chirilsinmi?`, text: n ? `Ichidagi ${n} ta trek o‘chmaydi, foldersiz qoladi. Folderni qaytarib bo‘lmaydi.` : 'Qaytarib bo‘lmaydi. Vaqtincha kerak bo‘lmasa, saytdan yashirib qo‘ysangiz ham bo‘ladi.', action: 'O‘chirish', danger: true })) return;
    try {
      await must(client.from(list.table).delete().eq('id', item.id).select('id'));
      if (key === 'tracks' || key === 'folders') await removeCover(item.cover_url);
      await load(key === 'folders' ? ['folders', 'tracks'] : [key]);
      setStatus('O‘chirildi.');
      $(`h-${list.section}`).focus();
    } catch (error) { setStatus(error.plain ? error.message : `O‘chirilmadi. ${explain(error).replace('Saqlanmadi. ', '')}`, true); }
  };
  menu.addEventListener('click', (event) => {
    const act = event.target.closest('[data-menyu]')?.dataset.menyu; if (!act) return;
    const target = menuTarget; menu.hidePopover(); menuButton?.focus();
    if (act === 'ochir') remove(target);
    else openEditor(target.list.form, act === 'nusxa' ? { ...target.item, id: '', created_at: undefined, is_current: false, is_published: false, cover_url: ownedCoverPath(target.item.cover_url) ? '' : target.item.cover_url, position: undefined } : target.item);
  });

  // Tartiblash: avval ekranda suriladi, “saqlash” bosilganda faqat o‘zgarganlari yoziladi
  const moveItem = (button) => {
    const li = button.closest('[data-id]'), key = li.dataset.key, order = view[key].order, from = order.findIndex((x) => x.id === li.dataset.id), step = Number(button.dataset.surish);
    order.splice(from + step, 0, ...order.splice(from, 1));
    renderList(key);
    const next = document.querySelector(`[data-key="${key}"][data-id="${li.dataset.id}"]`);
    (next.querySelector(`[data-surish="${step}"]:not(:disabled)`) || next.querySelector('[data-surish]:not(:disabled)'))?.focus();
  };
  const saveOrder = async (key, button) => {
    const changed = view[key].order.map((item, position) => ({ item, position })).filter(({ item, position }) => item.position !== position);
    button.disabled = true;
    try {
      for (const { item, position } of changed) await must(client.from(LISTS[key].table).update({ position }).eq('id', item.id).select('id'));
      view[key].order = null; await load([key]); setStatus('Tartib saqlandi.');
    } catch (error) { await load([key]); setStatus(explain(error), true); } finally { button.disabled = false; }
  };

  /* ── 5. Tahrirlash oynalari ──────────────────────────────── */
  const coverBucket = 'playlist-covers', coverMaxBytes = 5 * 1024 * 1024;
  const coverTypes = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };
  const ownedCoverPath = (value) => {
    if (!value) return null;
    try {
      const imageUrl = new URL(value), prefix = `/storage/v1/object/public/${coverBucket}/`;
      if (imageUrl.origin !== new URL(config.url).origin || !imageUrl.pathname.startsWith(prefix)) return null;
      return decodeURIComponent(imageUrl.pathname.slice(prefix.length));
    } catch { return null; }
  };
  const removeCover = async (value) => {
    const path = ownedCoverPath(value);
    if (!path) return;
    try { const { error } = await client.storage.from(coverBucket).remove([path]); if (error) console.warn('Eski muqova o‘chmadi:', error.message); } catch (error) { console.warn('Eski muqova o‘chmadi:', error); }
  };
  const uploadCover = async (file, folder) => {
    const path = `${folder}/${crypto.randomUUID()}.${coverTypes[file.type]}`;
    const { error } = await client.storage.from(coverBucket).upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type });
    if (error) throw plain('Rasm yuklanmadi. Qayta urinib ko‘ring yoki rasmsiz saqlang.');
    return client.storage.from(coverBucket).getPublicUrl(path).data.publicUrl;
  };
  const objectUrls = {};
  const showCover = (prefix, source) => {
    if (objectUrls[prefix] && objectUrls[prefix] !== source) { URL.revokeObjectURL(objectUrls[prefix]); delete objectUrls[prefix]; }
    const box = $(`${prefix}-cover-preview`);
    box.classList.toggle('is-empty', !source);
    if (!source) { box.innerHTML = '<span>Rasm yo‘q</span>'; } else { const img = document.createElement('img'); img.src = source; img.alt = 'Tanlangan muqova'; box.replaceChildren(img); }
    $(`${prefix}-cover-clear`).hidden = !source;
  };
  const fillCover = (prefix, url) => { $(`${prefix}-cover-file`).value = ''; $(`${prefix}-cover-url`).value = url || ''; showCover(prefix, url || ''); };
  ['playlist', 'playlist-folder'].forEach((prefix) => {
    $(`${prefix}-cover-file`).addEventListener('change', (event) => {
      const input = event.target, file = input.files?.[0];
      if (!file) return showCover(prefix, $(`${prefix}-cover-url`).value);
      const text = !coverTypes[file.type] ? 'Rasm JPG, PNG, WebP yoki AVIF bo‘lishi kerak.' : file.size > coverMaxBytes ? 'Rasm 5 MB dan katta. Kichikroq nusxasini tanlang.' : '';
      if (text) { input.value = ''; showCover(prefix, $(`${prefix}-cover-url`).value); return fieldError(input, text); }
      fieldError(input);
      const url = URL.createObjectURL(file); showCover(prefix, url); objectUrls[prefix] = url;
    });
    $(`${prefix}-cover-clear`).addEventListener('click', () => { fillCover(prefix, ''); $(`${prefix}-cover-file`).focus(); });
  });
  // Muqovani yuklab, yozuvni saqlaydi; saqlash o‘xshamasa yangi rasm, o‘xshasa eski rasm o‘chiriladi
  const saveWithCover = async (table, id, prefix, folder, payload) => {
    const previous = $(`${prefix}-cover-url`).value, original = editing?.item?.cover_url || '', file = $(`${prefix}-cover-file`).files?.[0];
    let cover = previous || null, uploaded = null;
    if (file) cover = uploaded = await uploadCover(file, folder);
    try { await save(table, id, { ...payload, cover_url: cover }); } catch (error) { if (uploaded) await removeCover(uploaded); throw error; }
    if (id && original && original !== cover) await removeCover(original);
  };

  const wikipediaFileTitle = (value) => { try { const url = new URL(value); if (!/(^|\.)(wikipedia|wikimedia)\.org$/i.test(url.hostname)) return null; const match = url.pathname.match(/\/(?:wiki\/)?File:(.+)$/i) || url.pathname.match(/\/Special:Redirect\/file\/(.+)$/i); return match ? decodeURIComponent(match[1]).replace(/_/g, ' ') : null; } catch { return null; } };
  const resolvePosterUrl = async (value) => { const title = wikipediaFileTitle(value); if (!title) return value; try { const response = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url&titles=${encodeURIComponent(`File:${title}`)}`); const result = await response.json(); return Object.values(result.query?.pages || {})[0]?.imageinfo?.[0]?.url || value; } catch { return value; } };
  const previewTurns = {};
  const previewImage = async (inputId, previewId) => {
    const box = $(previewId), typed = $(inputId).value.trim(), turn = previewTurns[previewId] = (previewTurns[previewId] || 0) + 1;
    box.hidden = !/^https?:\/\/.+/i.test(typed); box.textContent = '';
    if (box.hidden) return;
    const url = await resolvePosterUrl(typed);
    if (turn !== previewTurns[previewId]) return;
    const img = document.createElement('img'); img.alt = 'Rasm shunday chiqadi';
    img.addEventListener('error', () => { box.textContent = 'Bu havolada rasm ochilmadi.'; }, { once: true });
    img.src = url; box.replaceChildren(img);
  };
  $('book-cover-url').addEventListener('input', () => previewImage('book-cover-url', 'book-cover-preview'));
  $('media-poster-url').addEventListener('input', () => previewImage('media-poster-url', 'media-poster-preview'));

  // type="url" javascript: va data: havolalarni ham o‘tkazadi, ular esa saytda bosiladigan havola bo‘lib qoladi
  const externalUrl = (id, protocols = ['https:', 'http:']) => {
    const value = $(id).value.trim();
    if (!value) return null;
    let url = null; try { url = new URL(value); } catch {}
    if (!url?.hostname || !protocols.includes(url.protocol)) throw new FieldError(id, protocols.length > 1 ? 'Havola http:// yoki https:// bilan boshlansin.' : 'Havola https:// bilan boshlansin.');
    return url.href;
  };
  const text = (id) => $(id).value.trim();
  const number = (id) => ($(id).value ? Number($(id).value) : null);
  const position = (id) => Number($(id).value) || 0;
  const lines = (id) => $(id).value.split('\n').map((line) => line.trim()).filter(Boolean);
  const nextPosition = (items) => items.reduce((max, x) => Math.max(max, Number(x.position) || 0), -1) + 1;
  const now = () => new Date().toISOString();
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const save = (table, id, payload) => must(id ? client.from(table).update(payload).eq('id', id).select('id') : client.from(table).insert(payload).select('id'));
  const set = (values) => Object.entries(values).forEach(([id, value]) => { const el = $(id); if (el.type === 'checkbox') el.checked = !!value; else el.value = value ?? ''; });
  const colorPair = (pick, hex, value) => { $(pick).value = value; $(hex).value = value.toUpperCase(); };

  const defaultColors = { spotify: '#1DB954', yandex: '#FFCC00', apple: '#FA243C', youtube: '#FF0000' };
  const renderFolderPicker = () => {
    const current = $('playlist-track-folder').value;
    $('playlist-folder-options').innerHTML = [{ id: '', name: 'Foldersiz' }, ...data.folders].map((f) => `<button type="button" data-folder="${esc(f.id)}" aria-pressed="${f.id === current}">${f.id ? `<span class="rang-nuqta" style="--folder:${validHex(f.color) ? f.color : '#A8A5FF'}"></span>` : ''}${esc(f.name)}</button>`).join('');
  };
  // Har bir shakl: bo‘sh/to‘la holatni qo‘yish (fill) va bazaga yozish (save). x — yozuv yoki bo‘sh obyekt.
  const EDITORS = {
    update: { key: 'updates', fill: (x) => set({ 'update-title': x.title, 'update-content': x.content, 'update-url': x.external_url, 'update-source': x.source, 'update-date': x.published_on || today(), 'update-position': x.position || 0, 'update-published': x.is_published ?? true }),
      save: (id) => save('updates', id, { title: text('update-title'), content: text('update-content'), external_url: externalUrl('update-url'), source: text('update-source') || null, published_on: $('update-date').value, position: position('update-position'), is_published: $('update-published').checked }) },
    timeline: { key: 'timeline', fill: (x) => set({ 'timeline-year': x.year || new Date().getFullYear(), 'timeline-month': x.month, 'timeline-title': x.title, 'timeline-description': x.description, 'timeline-position': x.position ?? 0, 'timeline-current': x.is_current, 'timeline-published': x.is_published ?? true }),
      save: async (id) => {
        const current = $('timeline-current').checked;
        const [{ id: savedId }] = await save('timeline_events', id, { year: Number($('timeline-year').value), month: number('timeline-month'), title: text('timeline-title'), description: text('timeline-description'), position: position('timeline-position'), is_current: current, is_published: $('timeline-published').checked });
        if (current) { const { error } = await client.from('timeline_events').update({ is_current: false }).neq('id', savedId); if (error) throw error; }
      } },
    book: { key: 'books', fill: (x) => { set({ 'book-title': x.title, 'book-author': x.author, 'book-year': x.year, 'book-status': x.status || 'reading', 'book-url': x.external_url, 'book-cover-url': x.cover_url, 'book-note': x.note, 'book-published': x.is_published ?? true }); previewImage('book-cover-url', 'book-cover-preview'); },
      save: async (id) => save('books', id, { title: text('book-title'), author: text('book-author'), year: number('book-year'), status: $('book-status').value, external_url: externalUrl('book-url'), cover_url: (externalUrl('book-cover-url') && await resolvePosterUrl(text('book-cover-url'))) || null, note: text('book-note'), is_published: $('book-published').checked, ...(id ? {} : { position: nextPosition(data.books) }) }) },
    media: { key: 'media', fill: (x) => { set({ 'media-title': x.title, 'media-type': x.type || 'movie', 'media-status': x.status || 'watched', 'media-year': x.year, 'media-rating': x.rating, 'media-url': x.external_url, 'media-poster-url': x.poster_url, 'media-note': x.note, 'media-published': x.is_published ?? true }); previewImage('media-poster-url', 'media-poster-preview'); },
      save: async (id) => save('media_items', id, { title: text('media-title'), type: $('media-type').value, status: $('media-status').value, year: number('media-year'), rating: number('media-rating'), external_url: externalUrl('media-url'), poster_url: (externalUrl('media-poster-url') && await resolvePosterUrl(text('media-poster-url'))) || null, note: text('media-note'), is_published: $('media-published').checked, ...(id ? {} : { position: nextPosition(data.media) }) }) },
    word: { key: 'words', fill: (x) => { const list = (v) => (Array.isArray(v) ? v : []).join('\n'); set({ 'word-word': x.word, 'word-pronunciation': x.pronunciation, 'word-part-of-speech': x.part_of_speech, 'word-level': x.level, 'word-definition': x.definition, 'word-examples': list(x.examples), 'word-synonyms': list(x.synonyms), 'word-antonyms': list(x.antonyms), 'word-position': x.position ?? 0, 'word-published': x.is_published ?? true }); },
      save: async (id) => { try { await save('words', id, { word: text('word-word'), pronunciation: text('word-pronunciation'), part_of_speech: text('word-part-of-speech'), level: text('word-level'), definition: text('word-definition'), examples: lines('word-examples'), synonyms: lines('word-synonyms'), antonyms: lines('word-antonyms'), position: position('word-position'), is_published: $('word-published').checked, updated_at: now() }); } catch (error) { throw error.code === '23505' ? new FieldError('word-word', 'Bu so‘z lug‘atda bor.') : error; } } },
    'playlist-folder': { key: 'folders', fill: (x) => { set({ 'playlist-folder-name': x.name, 'playlist-folder-description': x.description, 'playlist-folder-position': x.position ?? nextPosition(data.folders), 'playlist-folder-published': x.is_published ?? true }); colorPair('playlist-folder-color-picker', 'playlist-folder-color', validHex(x.color) ? x.color : '#A8A5FF'); fillCover('playlist-folder', x.cover_url); },
      save: (id) => { const color = text('playlist-folder-color'); if (!validHex(color)) throw new FieldError('playlist-folder-color', 'Rangni #RRGGBB shaklida yozing, masalan #1DB954.'); return saveWithCover('playlist_folders', id, 'playlist-folder', 'folders', { name: text('playlist-folder-name'), description: text('playlist-folder-description'), color: color.toUpperCase(), position: position('playlist-folder-position'), is_published: $('playlist-folder-published').checked, updated_at: now() }); } },
    playlist: { key: 'tracks', fill: (x) => {
      set({ 'playlist-title': x.title, 'playlist-artist': x.artist, 'playlist-track-folder': x.folder_id, 'playlist-position': x.position ?? nextPosition(data.tracks), 'playlist-published': x.is_published ?? true });
      Object.entries(defaultColors).forEach(([key, color]) => { $(`playlist-${key}`).value = x.links?.[key] || ''; colorPair(`playlist-color-picker-${key}`, `playlist-color-hex-${key}`, validHex(x.platform_colors?.[key]) ? x.platform_colors[key] : color); });
      fillCover('playlist', x.cover_url); renderFolderPicker();
    }, save: (id) => {
      const links = {}, colors = {};
      Object.entries(defaultColors).forEach(([key, color]) => {
        const link = externalUrl(`playlist-${key}`, ['https:']); if (link) links[key] = link;
        const hex = text(`playlist-color-hex-${key}`); if (hex && !validHex(hex)) throw new FieldError(`playlist-color-hex-${key}`, 'Rangni #RRGGBB shaklida yozing, masalan #1DB954.');
        colors[key] = hex ? hex.toUpperCase() : color;
      });
      if (!Object.keys(links).length) throw new FieldError('playlist-spotify', 'Kamida bitta platforma havolasini qo‘ying.');
      return saveWithCover('playlist_tracks', id, 'playlist', 'tracks', { title: text('playlist-title'), folder_id: $('playlist-track-folder').value || null, artist: text('playlist-artist'), links, platform_colors: colors, position: position('playlist-position'), is_published: $('playlist-published').checked, updated_at: now() });
    } },
    'playlist-note': { key: 'notes', fill: (x) => set({ 'playlist-note-content': x.content, 'playlist-note-position': x.position ?? nextPosition(data.notes), 'playlist-note-published': x.is_published ?? true }),
      save: (id) => save('playlist_notes', id, { content: text('playlist-note-content'), position: position('playlist-note-position'), is_published: $('playlist-note-published').checked, updated_at: now() }) },
  };
  let editing = null;
  const openEditor = (prefix, item = {}) => {
    const dialog = $(`${prefix}-dialog`), form = $(`${prefix}-form`), editor = EDITORS[prefix], heading = $(`${prefix}-dialog-nom`);
    editing = { prefix, item };
    form.reset(); formError(form); all('[aria-invalid]', form).forEach((el) => fieldError(el)); all('details', form).forEach((d) => { d.open = false; });
    $(`${prefix}-id`).value = item.id || '';
    editor.fill(item);
    heading.textContent = item.id ? `${LISTS[editor.key].word[0].toUpperCase()}${LISTS[editor.key].word.slice(1)}ni tahrirlash` : dialog.dataset.yangi;
    markClean(form);
    dialog.showModal();
    form.querySelector('.yon-tana').scrollTop = 0;
    if (!item.id || !narrow.matches) form.querySelector('.yon-tana :is(input:not([type=hidden]), textarea, select)').focus();
  };
  const closeEditor = async (prefix) => {
    const dialog = $(`${prefix}-dialog`), form = $(`${prefix}-form`);
    if (isDirty(form) && !await ask({ title: 'Saqlamasdan yopilsinmi?', text: 'Bu oynada yozgan o‘zgarishlaringiz yo‘qoladi.', action: 'Saqlamasdan yopish', cancel: 'Davom etish', danger: true })) return;
    clean.delete(form); dialog.close();
  };
  Object.entries(EDITORS).forEach(([prefix, editor]) => {
    const dialog = $(`${prefix}-dialog`), form = $(`${prefix}-form`);
    dialog.addEventListener('cancel', (event) => { if (event.target !== dialog) return; event.preventDefault(); closeEditor(prefix); });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = form.querySelector('[type=submit]');
      if (button.disabled) return;
      formError(form);
      if (!validate(form)) return;
      const id = $(`${prefix}-id`).value;
      button.disabled = true; button.textContent = 'Saqlanmoqda…';
      try {
        await editor.save(id);
        clean.delete(form); dialog.close();
        if (!id) Object.assign(view[editor.key], { query: '', filter: '' });
        const box = document.querySelector(`[data-izla="${editor.key}"]`); if (box && !id) box.value = '';
        setStatus(id ? 'O‘zgarish saqlandi.' : 'Qo‘shildi.');
        await load([editor.key]);
      } catch (error) {
        console.error(`${prefix} saqlanmadi:`, error);
        if (error instanceof FieldError) showFieldError(error.el, error.message); else formError(form, explain(error));
      } finally { button.disabled = false; button.textContent = 'Saqlash'; }
    });
  });

  // Palitra va HEX maydoni bir-biriga ergashadi
  const COLOR_PAIRS = [['playlist-folder-color-picker', 'playlist-folder-color'], ['about-quote-picker', 'about-quote-color'], ...Object.keys(defaultColors).map((k) => [`playlist-color-picker-${k}`, `playlist-color-hex-${k}`])];
  COLOR_PAIRS.forEach(([pick, hex]) => {
    $(pick).addEventListener('input', () => { $(hex).value = $(pick).value.toUpperCase(); fieldError($(hex)); });
    $(hex).addEventListener('input', () => { if (validHex($(hex).value)) $(pick).value = $(hex).value; });
  });
  $('reset-playlist-folder-color').addEventListener('click', () => colorPair('playlist-folder-color-picker', 'playlist-folder-color', '#A8A5FF'));
  $('reset-quote-color').addEventListener('click', () => { $('about-quote-color').value = ''; $('about-quote-picker').value = '#a8a5ff'; fieldError($('about-quote-color')); touch($('about-form')); });

  /* ── 6. Sahifa shakllari ─────────────────────────────────── */
  const toLocalDateTime = (value) => { const date = new Date(value || NaN); if (Number.isNaN(date.getTime())) return ''; const pad = (n) => String(n).padStart(2, '0'); return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`; };
  const fullHex = (color, fallback) => (/^#[0-9a-fA-F]{3}$/.test(color || '') ? `#${[...color.slice(1)].map((c) => c + c).join('')}` : validHex(color) ? color : fallback);
  const left = (ms) => { const m = Math.floor(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return d ? `${d} kun ${h} soat` : h ? `${h} soat ${m % 60} daqiqa` : `${m % 60} daqiqa`; };
  const previewCountdown = () => {
    const ms = new Date($('countdown-ends-at').value) - Date.now();
    $('sanoq-badge').textContent = $('countdown-badge').value; $('sanoq-matn').textContent = $('countdown-message').value;
    $('sanoq-vaqt').textContent = Number.isNaN(ms) ? '' : ms > 0 ? left(ms) : 'vaqti tugagan';
    document.querySelector('.sanoq-namuna').classList.toggle('ochiq-emas', !$('countdown-published').checked || !(ms > 0));
  };
  const removeButton = (label) => `<button class="tugma belgi" type="button" data-qator-ochir aria-label="${esc(label)}">${icon('kotar')}</button>`;
  const editorRow = (box, className, html) => { const el = document.createElement('div'); el.className = `tahrir-qator ${className}`; el.innerHTML = html; $(box).append(el); return el; };
  const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'native'];
  const addFact = (x = {}) => editorRow('about-facts-editor', 'fakt', `<input class="fakt-nom" aria-label="Fakt nomi" placeholder="universitet" value="${esc(x.label)}"><input class="fakt-qiymat" aria-label="Qiymati" placeholder="Chirchiq davlat pedagogika universiteti" value="${esc(x.value)}">${removeButton('Faktni olib tashlash')}`);
  const addLanguage = (x = {}) => editorRow('about-languages-editor', 'til', `<input class="til-nom" aria-label="Til" placeholder="Ingliz tili" value="${esc(x.name)}"><select class="til-daraja" aria-label="Daraja">${levels.map((l) => `<option value="${l}"${x.level === l ? ' selected' : ''}>${l === 'native' ? 'Ona tili' : l}</option>`).join('')}</select>${removeButton('Tilni olib tashlash')}`);
  const addInterest = (x = {}) => {
    const item = typeof x === 'string' ? { name: x } : x || {};
    return editorRow('about-interests-editor', 'qiziqish', `<input class="q-nom" aria-label="Qiziqish" placeholder="Kino" value="${esc(item.name)}"><div class="maydon"><input class="q-rasm" type="url" aria-label="Rasm havolasi" placeholder="Rasm havolasi, ixtiyoriy" value="${esc(item.image_url)}" autocomplete="off"></div><div class="maydon rang"><input class="q-pick" type="color" value="${fullHex(item.color, '#808080')}" aria-label="Rangni palitradan tanlash"><input class="q-rang" aria-label="Rang kodi" placeholder="sayt rangi" value="${esc(item.color)}" pattern="^#[0-9A-Fa-f]{3}([0-9A-Fa-f]{3})?$" data-xato="Rangni #RRGGBB shaklida yozing yoki bo‘sh qoldiring." maxlength="7" autocomplete="off" spellcheck="false"></div>${removeButton('Qiziqishni olib tashlash')}`);
  };
  const refill = (box, items, add) => { $(box).replaceChildren(); (items || []).forEach(add); };
  const rows = (box, map) => all('.tahrir-qator', $(box)).map(map);
  const val = (root, selector) => root.querySelector(selector).value.trim();
  const interestImage = (input) => {
    const raw = input.value.trim(); if (!raw) return '';
    let url = null; try { url = new URL(raw); } catch {}
    if (!url?.hostname || url.protocol !== 'https:' || url.username || url.password) throw new FieldError(input, 'Rasm havolasi https:// bilan boshlansin.');
    return url.href;
  };
  const PAGE_FORMS = [
    { key: 'settings', form: $('settings-form'), fill: () => set({ 'focus-title': data.settings.focus_title, 'focus-subtitle': data.settings.focus_subtitle }),
      save: () => must(client.from('now_settings').update({ focus_title: text('focus-title'), focus_subtitle: text('focus-subtitle'), updated_at: now() }).eq('id', 'default').select('id')) },
    { key: 'countdown', form: $('countdown-form'), fill: () => { const c = data.countdown; set({ 'countdown-badge': c?.badge || 'Countdown', 'countdown-message': c?.message || 'Fall semester ends in', 'countdown-ends-at': toLocalDateTime(c?.ends_at), 'countdown-published': c ? c.is_published : true }); previewCountdown(); },
      save: () => {
        const endsAt = new Date($('countdown-ends-at').value), published = $('countdown-published').checked;
        if (published && endsAt <= Date.now()) throw new FieldError('countdown-ends-at', 'Bu vaqt o‘tib ketgan. Keyingi sanani tanlang yoki sanoqni yashiring.');
        return must(client.from('countdown_ribbon').upsert({ id: 'default', badge: text('countdown-badge'), message: text('countdown-message'), ends_at: endsAt.toISOString(), is_published: published, updated_at: now() }).select('id'));
      } },
    { key: 'about', form: $('about-form'), fill: () => {
      const a = data.about, list = (v) => (v || []).join('\n');
      set({ 'about-bio-input': a.bio_intro, 'about-goal-input': a.bio_goal, 'about-tech-input': a.bio_tech, 'about-hard-input': list(a.hard_skills), 'about-soft-input': list(a.soft_skills), 'about-quote-input': a.quote, 'about-quote-color': a.quote_color, 'about-quote-picker': fullHex(a.quote_color, '#a8a5ff') });
      refill('about-facts-editor', a.education_facts, addFact); refill('about-languages-editor', a.languages, addLanguage); refill('about-interests-editor', a.interests, addInterest);
    }, save: () => must(client.from('about_content').update({
      bio_intro: text('about-bio-input'),
      education_facts: rows('about-facts-editor', (r) => {
        const fact = { label: val(r, '.fakt-nom'), value: val(r, '.fakt-qiymat') };
        if (!fact.label !== !fact.value) throw new FieldError(r.querySelector(fact.label ? '.fakt-qiymat' : '.fakt-nom'), 'Ikkala katakni ham to‘ldiring yoki qatorni olib tashlang.');
        return fact;
      }).filter((x) => x.label),
      bio_goal: text('about-goal-input'), hard_skills: lines('about-hard-input'), soft_skills: lines('about-soft-input'),
      languages: rows('about-languages-editor', (r) => ({ name: val(r, '.til-nom'), level: r.querySelector('.til-daraja').value })).filter((x) => x.name),
      interests: rows('about-interests-editor', (r) => ({ name: val(r, '.q-nom'), color: val(r, '.q-rang'), image_url: interestImage(r.querySelector('.q-rasm')) })).filter((x) => x.name),
      quote_color: text('about-quote-color'), bio_tech: text('about-tech-input'), quote: text('about-quote-input'), updated_at: now(),
    }).eq('id', 'default').select('id')) },
  ];
  const dirtyForms = () => [...PAGE_FORMS.map((p) => p.form), ...all('dialog[open] form')].filter(isDirty);
  const touch = (form) => {
    form.classList.toggle('ozgargan', isDirty(form));
    const section = form.closest('.bolim'); if (section) document.querySelector(`[data-bolim="${section.id.slice(2)}"]`).classList.toggle('saqlanmagan', isDirty(form));
  };
  PAGE_FORMS.forEach(({ key, form, fill, save: write }) => {
    form.addEventListener('input', () => touch(form));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = form.querySelector('[type=submit]'), label = button.textContent;
      if (button.disabled) return;
      if (!loaded.has(key)) return formError(form, 'Avval ma’lumot yuklansin, aks holda eskisi o‘chib ketadi. Sahifani yangilang.');
      formError(form);
      if (!validate(form)) return;
      button.disabled = true; button.textContent = 'Saqlanmoqda…';
      try { await write(); markClean(form); touch(form); await load([key]); setStatus('Saqlandi.'); } catch (error) {
        console.error(`${key} saqlanmadi:`, error);
        if (error instanceof FieldError) showFieldError(error.el, error.message); else formError(form, explain(error));
      } finally { button.disabled = false; button.textContent = label; }
    });
    form.querySelector('[data-qaytar]').addEventListener('click', () => { all('[aria-invalid]', form).forEach((el) => fieldError(el)); formError(form); fill(); markClean(form); touch(form); setStatus('Oxirgi saqlangan holatga qaytdi.'); });
  });
  $('countdown-form').addEventListener('input', previewCountdown);
  setInterval(() => { if (!$('b-sanoq').hidden) previewCountdown(); }, 30000);
  [['add-fact', addFact], ['add-language', addLanguage], ['add-interest', addInterest]].forEach(([id, add]) => $(id).addEventListener('click', () => { add().querySelector('input').focus(); touch($('about-form')); }));
  $('about-form').addEventListener('input', (event) => {
    const r = event.target.closest('.qiziqish'); if (!r) return;
    if (event.target.matches('.q-pick')) { r.querySelector('.q-rang').value = event.target.value.toUpperCase(); touch($('about-form')); }
    if (event.target.matches('.q-rang')) r.querySelector('.q-pick').value = fullHex(event.target.value, '#808080');
  });
  addEventListener('beforeunload', (event) => { if (currentUserId && dirtyForms().length) event.preventDefault(); });

  /* ── 7. Umumiy, qidiruv, menyu, ko‘rinish ────────────────── */
  let unread = 0;
  const ago = (value) => {
    const s = (Date.now() - new Date(value)) / 1000, d = Math.floor(s / 86400);
    return s < 90 ? 'hozirgina' : s < 3600 ? `${Math.round(s / 60)} daqiqa oldin` : s < 86400 ? `${Math.round(s / 3600)} soat oldin` : d < 30 ? `${d} kun oldin` : d < 365 ? `${Math.floor(d / 30)} oy oldin` : `${Math.floor(d / 365)} yil oldin`;
  };
  const names = (items, list) => items.slice(0, 3).map(list.name).join(', ') + (items.length > 3 ? ` va yana ${items.length - 3} ta` : '');
  const renderOverview = () => {
    const todo = [], add = (rang, title, note, href, filter = '') => todo.push(`<li data-rang="${rang}"><a href="#${href}"${filter ? ` data-filtr-bilan="${filter}"` : ''}><strong>${esc(title)}</strong><span>${esc(note)}</span></a></li>`);
    if (unread) add('chat', `${unread} ta o‘qilmagan xabar`, 'Mehmonlar javob kutyapti.', 'suhbatlar');
    dirtyForms().forEach((f) => { const id = f.closest('.bolim')?.id.slice(2); if (id) add('', 'Saqlanmagan o‘zgarish', $(`h-${id}`).textContent, id); });
    const c = data.countdown, ms = c && new Date(c.ends_at) - Date.now();
    if (c?.is_published && ms <= 0) add('uy', 'Sanoq vaqti tugagan', 'Yangi sana qo‘ying yoki yashiring.', 'sanoq');
    else if (c?.is_published && ms < 7 * 864e5) add('uy', `Sanoq tugashiga ${left(ms)} qoldi`, c.message, 'sanoq');
    ['updates', 'timeline', 'books', 'media', 'words', 'folders', 'tracks', 'notes'].forEach((key) => { const list = LISTS[key], hidden = data[key].filter((x) => !x.is_published); if (hidden.length) add(list.rang, `${SOURCE_NAMES[key]}: ${hidden.length} tasi yashirin`, names(hidden, list), list.section, list.filters || list.status ? 'yoq' : ''); });
    const noCover = data.books.filter((x) => !x.cover_url), noPoster = data.media.filter((x) => !x.poster_url), emptyFolders = data.folders.filter((x) => x.is_published && !tracksIn(x.id));
    if (noCover.length) add('hozir', `${noCover.length} ta kitobda muqova yo‘q`, names(noCover, LISTS.books), 'kitoblar');
    if (noPoster.length) add('hozir', `${noPoster.length} ta kinoda poster yo‘q`, names(noPoster, LISTS.media), 'kinolar');
    if (emptyFolders.length) add('playlist', `${emptyFolders.length} ta folder bo‘sh`, names(emptyFolders, LISTS.folders), 'folderlar');
    $('etibor').innerHTML = todo.join('') || `<li class="bosh-holat">${loaded.size < Object.keys(SOURCES).length ? (failed.size ? 'Ma’lumot to‘liq yuklanmadi.' : 'Yuklanmoqda…') : 'Hammasi joyida, qiladigan ish yo‘q.'}</li>`;
    const recent = [...Object.keys(LISTS).flatMap((key) => data[key].map((x) => ({ key, x, name: LISTS[key].name(x), at: x.updated_at || x.created_at }))), ...['about', 'settings', 'countdown'].filter((k) => data[k]?.updated_at).map((k) => ({ href: { about: 'haqimda', settings: 'diqqat', countdown: 'sanoq' }[k], name: SOURCE_NAMES[k], at: data[k].updated_at }))].filter((r) => r.at).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 8);
    $('oxirgi').innerHTML = recent.map((r) => `<li>${r.key ? `<button type="button" data-id="${esc(r.x.id)}" data-key="${r.key}" data-och>` : `<a href="#${r.href}">`}<strong>${esc(r.name)}</strong><span>${r.key ? `${SOURCE_NAMES[r.key]}, ` : ''}${ago(r.at)}</span>${r.key ? '</button>' : '</a>'}</li>`).join('') || '<li class="bosh-holat">Hali o‘zgarish yo‘q.</li>';
  };
  Object.values(LISTS).forEach((list) => { list.rang = $(`b-${list.section}`).dataset.rang; });
  document.addEventListener('admin:unread', (event) => { unread = event.detail; document.querySelector('[data-son="suhbatlar"]').textContent = unread || ''; renderOverview(); });
  document.addEventListener('admin:servers', (event) => { document.querySelector('[data-son="serverlar"]').textContent = event.detail || ''; });

  const sideMenu = $('yon-menyu');
  const setMenu = (open) => {
    const on = open && narrow.matches;
    sideMenu.classList.toggle('ochiq', on); $('menyu-parda').hidden = !on; $('menyu-och').setAttribute('aria-expanded', String(on));
    sideMenu.inert = narrow.matches && !on; $('main').inert = on; document.querySelector('.tepa').inert = on;
    if (on) sideMenu.querySelector('[aria-current]')?.focus();
  };
  $('menyu-och').addEventListener('click', () => setMenu(true));
  const closeMenu = () => { if (!sideMenu.classList.contains('ochiq')) return; setMenu(false); $('menyu-och').focus(); };
  $('menyu-yop').addEventListener('click', closeMenu); $('menyu-parda').addEventListener('click', closeMenu);
  narrow.addEventListener('change', () => setMenu(false)); setMenu(false);

  const route = (focus = false) => {
    const id = $(`b-${location.hash.slice(1)}`) ? location.hash.slice(1) : 'umumiy';
    all('.bolim').forEach((section) => { section.hidden = section.id !== `b-${id}`; });
    all('[data-bolim]').forEach((a) => (a.dataset.bolim === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    const name = $(`h-${id}`).textContent;
    document.title = `${name} — Admin`; $('tepa-nom').textContent = name;
    if (id === 'umumiy') renderOverview();
    if (id === 'sanoq') previewCountdown();
    setMenu(false); scrollTo(0, 0);
    if (focus) $(`h-${id}`).focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('admin:section', { detail: id }));
  };
  addEventListener('hashchange', () => route(true));

  const searchDialog = $('qidiruv'), searchInput = $('qidiruv-matn'), searchList = $('qidiruv-royxat');
  let found = [], active = 0;
  const renderSearch = () => {
    const q = searchInput.value.trim().toLowerCase();
    const sections = all('[data-bolim]').map((a) => ({ name: a.querySelector('span').textContent, note: 'bo‘lim', go: () => { location.hash = a.dataset.bolim; } }));
    const creators = Object.keys(EDITORS).map((p) => ({ name: $(`${p}-dialog`).dataset.yangi + (p === 'playlist-note' ? ' (playlist)' : ''), note: 'qo‘shish', go: () => openEditor(p) }));
    const items = Object.entries(LISTS).flatMap(([key, list]) => data[key].map((x) => ({ name: list.name(x), note: SOURCE_NAMES[key], more: list.meta(x), go: () => openEditor(list.form, x) })));
    found = q ? [...items, ...sections, ...creators].filter((x) => `${x.name} ${x.more || ''}`.toLowerCase().includes(q)).sort((a, b) => b.name.toLowerCase().startsWith(q) - a.name.toLowerCase().startsWith(q)).slice(0, 12) : [...creators, ...sections];
    active = 0;
    searchList.innerHTML = found.map((x, i) => `<div role="option" id="topildi-${i}" data-n="${i}" aria-selected="${i === 0}"><span>${esc(x.name)}</span><small>${esc(x.note)}</small></div>`).join('') || '<p class="bosh-holat">Hech narsa topilmadi.</p>';
    found.length ? searchInput.setAttribute('aria-activedescendant', 'topildi-0') : searchInput.removeAttribute('aria-activedescendant');
  };
  const openSearch = () => { if (!currentUserId || document.querySelector('dialog[open]')) return; setMenu(false); searchInput.value = ''; renderSearch(); searchDialog.showModal(); searchInput.focus(); };
  const choose = (i) => { const x = found[i]; if (!x) return; searchDialog.close(); x.go(); };
  searchInput.addEventListener('input', renderSearch);
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); return choose(active); }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]; if (!step || !found.length) return;
    event.preventDefault(); active = (active + step + found.length) % found.length;
    all('[role=option]', searchList).forEach((el, i) => { el.setAttribute('aria-selected', String(i === active)); if (i === active) el.scrollIntoView({ block: 'nearest' }); });
    searchInput.setAttribute('aria-activedescendant', `topildi-${active}`);
  });
  searchList.addEventListener('click', (event) => { const el = event.target.closest('[data-n]'); if (el) choose(Number(el.dataset.n)); });
  searchDialog.addEventListener('click', (event) => { if (event.target === searchDialog) searchDialog.close(); });
  $('qidiruv-yop').addEventListener('click', () => searchDialog.close());

  const isDark = () => (document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  const paintTheme = () => { $('mavzu').innerHTML = `${icon(isDark() ? 'quyosh' : 'oy')}<span>${isDark() ? 'Yorug‘' : 'Qorong‘i'}</span>`; };
  $('mavzu').addEventListener('click', () => { const next = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = next; try { localStorage.setItem('theme', next); } catch {} paintTheme(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintTheme); paintTheme();

  document.addEventListener('click', (event) => {
    const t = event.target.closest?.('button, a'); if (!t) return;
    const d = t.dataset;
    if (d.add && EDITORS[d.add]) return openEditor(d.add);
    if (d.cancel && EDITORS[d.cancel]) return closeEditor(d.cancel);
    if ('och' in d) { const target = itemOf(t); return openEditor(target.list.form, target.item); }
    if ('amal' in d) return openMenu(t);
    if ('qidiruv' in d) return openSearch();
    if (d.qiymat !== undefined) { const key = t.closest('[data-filtr]').dataset.filtr; view[key].filter = d.qiymat; renderList(key); document.querySelector(`[data-filtr="${key}"] [data-qiymat="${d.qiymat}"]`)?.focus(); return; }
    if ('tozala' in d) { const key = t.closest('[data-royxat]').dataset.royxat; Object.assign(view[key], { query: '', filter: '' }); document.querySelector(`[data-izla="${key}"]`).value = ''; return renderList(key); }
    if (d.filtrBilan) { const key = Object.keys(LISTS).find((k) => LISTS[k].section === t.hash.slice(1)); Object.assign(view[key], { query: '', filter: d.filtrBilan }); document.querySelector(`[data-izla="${key}"]`).value = ''; return renderList(key); }
    if (d.tartib) { view[d.tartib].order = [...data[d.tartib]]; renderList(d.tartib); document.querySelector(`#${d.tartib}-list [data-surish]:not(:disabled)`)?.focus(); return; }
    if (d.tartibBekor) { view[d.tartibBekor].order = null; return renderList(d.tartibBekor); }
    if (d.tartibSaqla) return saveOrder(d.tartibSaqla, t);
    if (d.surish) return moveItem(t);
    if (d.folder !== undefined) { $('playlist-track-folder').value = d.folder; renderFolderPicker(); document.querySelector(`[data-folder="${d.folder}"]`).focus(); return; }
    if (d.resetPlaylistColor) return colorPair(`playlist-color-picker-${d.resetPlaylistColor}`, `playlist-color-hex-${d.resetPlaylistColor}`, defaultColors[d.resetPlaylistColor]);
    if ('qatorOchir' in d) { const r = t.closest('.tahrir-qator'), next = r.nextElementSibling || r.previousElementSibling, box = r.parentElement; r.remove(); (next?.querySelector('input') || box.nextElementSibling).focus(); return touch($('about-form')); }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sideMenu.classList.contains('ochiq')) return closeMenu();
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (event.code === 'KeyS') {   // Ctrl+S: ochiq oyna yoki shu bo‘limdagi shaklni saqlaydi
      const form = document.querySelector('dialog.yon[open] form') || document.querySelector('.bolim:not([hidden]) form.ozgargan');
      if (currentUserId) event.preventDefault();
      form?.requestSubmit();
    } else if (event.code === 'KeyK') { event.preventDefault(); openSearch(); }
  });

  document.addEventListener('keydown', (event) => {   // chatda Enter yuboradi, Shift+Enter yangi qator; telefonda Enter har doim yangi qator
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || !event.target.matches?.('.yozish textarea') || matchMedia('(pointer: coarse)').matches) return;
    event.preventDefault(); event.target.form.requestSubmit();
  });

  client.auth.onAuthStateChange((_event, session) => {
    // Supabase ichida turib so‘rov yuborib bo‘lmaydi, shuning uchun keyingi navbatga qo‘yiladi
    setTimeout(async () => {
      if (session && session.user?.id === currentUserId) return;
      try {
        const { data: { user } } = session ? await client.auth.getUser() : { data: {} };
        await showDashboard(user || null);
      } catch (error) {
        console.error('Hisobni tekshirib bo‘lmadi:', error);
        if (!currentUserId) showLogin();
        setStatus('Hisobni tekshirib bo‘lmadi. Sahifani yangilang.', true);
      }
    }, 0);
  });
})();
