// Chat sahifasi: ochiq kanallar (chat_servers, chat_server_messages) va Diyorbek bilan shaxsiy suhbat
// (chat_conversations, chat_messages). Onlayn ro‘yxat va "yozmoqda" Supabase Realtime orqali, bazada saqlanmaydi.
(() => {
  const $ = (id) => document.getElementById(id);
  const config = window.supabaseConfig;
  const KALIT = '0x4AAAAAAFuyXzBFPW9rCtNg';
  const LIMIT = 300;
  const OYLAR = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const RANGLAR = ['#0f7c8a', '#6d7480', '#2d7d46', '#a15c00', '#c9353c', '#b83280'];
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const tor = matchMedia('(max-width: 820px)');
  const orta = matchMedia('(max-width: 1100px)');
  const xabarlar = $('xabarlar'), yozuv = $('yozuv'), yubor = $('yubor'), ilova = $('ilova');

  let kanallar = [], user = null, suhbat = null;
  let joy = null;            // { tur: 'kanal', id } yoki { tur: 'shaxsiy' }
  let qatorlar = [], chegara = null, yangiSoni = 0, yuborilmoqda = false;
  let jonli = null, suhbatJonli = null, hozir = null, kirish = null, vidjet = null;
  let onlayn = new Set();
  const yozayotgan = new Map(), qoralama = new Map(), yangi = new Map(), menga = new Map();
  let shaxsiyYangi = 0, yopildi = false;

  // ---------- yordamchilar ----------
  const el = (teg, sinf, matn) => { const e = document.createElement(teg); if (sinf) e.className = sinf; if (matn !== undefined) e.textContent = matn; return e; };
  const belgi = (nom, sinf) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', `#b-${nom}`); s.setAttribute('aria-hidden', 'true'); if (sinf) s.setAttribute('class', sinf); s.append(u); return s; };
  const xotira = { ol: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, qoy: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const mehmon = (id) => `Mehmon ${String(id).slice(0, 4).toUpperCase()}`;
  const rang = (id) => RANGLAR[[...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % RANGLAR.length];
  const ikki = (n) => String(n).padStart(2, '0');
  const soat = (d) => `${ikki(d.getHours())}:${ikki(d.getMinutes())}`;
  const kunKalit = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const vaqt = (d) => {
    const bugun = new Date(), kecha = new Date(); kecha.setDate(kecha.getDate() - 1);
    if (kunKalit(d) === kunKalit(bugun)) return `Bugun ${soat(d)}`;
    if (kunKalit(d) === kunKalit(kecha)) return `Kecha ${soat(d)}`;
    return `${ikki(d.getDate())}.${ikki(d.getMonth() + 1)}.${d.getFullYear()} ${soat(d)}`;
  };
  const avatar = (kim) => {
    const a = el('span', 'avatar'); a.setAttribute('aria-hidden', 'true');
    if (kim === 'egasi') { a.style.setProperty('--r', '#5865f2'); a.textContent = 'D'; } else { if (kim) a.style.setProperty('--r', rang(kim)); a.append(belgi('odam')); }
    return a;
  };
  const kalit = (j = joy) => j ? (j.tur === 'kanal' ? j.id : 'shaxsiy') : '';
  const kanal = (id = joy?.id) => kanallar.find((k) => k.id === id);
  const meniChaqirdi = (matn) => Boolean(user) && matn.includes(`@${mehmon(user.id)}`);
  const pastda = () => xabarlar.scrollHeight - xabarlar.scrollTop - xabarlar.clientHeight < 80;
  const pastga = () => { xabarlar.scrollTop = xabarlar.scrollHeight; };
  const xato = (matn = '') => { const past = pastda(); $('xato').textContent = matn; $('xato').hidden = !matn; if (past) pastga(); };
  const nishon = (e, n) => { e.textContent = n > 99 ? '99+' : n || ''; e.hidden = !n; };

  // ---------- matn: **qalin**, *kursiv*, __tagi__, ~~o‘chgan~~, `kod`, ||yashirin||, > iqtibos, havola, @eslatma ----------
  const QOLIP = /```(?:[a-z]*\n)?([\s\S]+?)```|`([^`\n]+)`|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|~~([\s\S]+?)~~|\|\|([\s\S]+?)\|\||\*([^*\s](?:[^*\n]*[^*\s])?)\*|(https?:\/\/[^\s<>"]+)|@(Diyorbek|Mehmon [0-9A-F]{4})(?![0-9A-Za-z])/g;
  const shakl = (matn, chuqur = 0) => {
    const f = document.createDocumentFragment(); let oxiri = 0;
    if (chuqur > 4) { f.append(matn); return f; }
    for (const m of matn.matchAll(QOLIP)) {
      f.append(matn.slice(oxiri, m.index)); oxiri = m.index + m[0].length;
      if (m[1] !== undefined) { const p = el('pre'); p.append(el('code', '', m[1].replace(/\n$/, ''))); f.append(p); if (matn[oxiri] === '\n') oxiri += 1; }
      else if (m[2] !== undefined) f.append(el('code', '', m[2]));
      else if (m[8] !== undefined) {
        let url = m[8], dum = url.match(/[.,!?;:'’‘)\]]+$/)?.[0] || '';
        if (dum.startsWith(')') && url.includes('(')) dum = dum.slice(1);
        if (dum) { url = url.slice(0, -dum.length); oxiri -= dum.length; }
        const a = el('a', '', url); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow ugc'; f.append(a);
      } else if (m[9] !== undefined) f.append(el('span', 'eslatma', `@${m[9]}`));
      else if (m[6] !== undefined) { const s = el('button', 'spoyler'); s.type = 'button'; s.setAttribute('aria-expanded', 'false'); s.setAttribute('aria-label', 'Yashirin matn, ochish uchun bosing'); const ich = el('span'); ich.append(shakl(m[6], chuqur + 1)); s.append(ich); f.append(s); }
      else { const i = m[3] !== undefined ? 3 : m[4] !== undefined ? 4 : m[5] !== undefined ? 5 : 7; const t = el({ 3: 'strong', 4: 'u', 5: 's', 7: 'em' }[i]); t.append(shakl(m[i], chuqur + 1)); f.append(t); }
    }
    f.append(matn.slice(oxiri)); return f;
  };
  const YIRIK = /^(?:\p{Extended_Pictographic}[\u{FE0F}\u{1F3FB}-\u{1F3FF}]?(?:\u{200D}\p{Extended_Pictographic}\u{FE0F}?)*\s*){1,8}$/u;
  const matnQil = (matn) => {
    const q = el('div', 'matn'); if (YIRIK.test(matn)) { q.classList.add('yirik'); q.textContent = matn; return q; }
    if (matn.includes('```')) { q.append(shakl(matn)); return q; }
    let oddiy = [], iqtibos = [];
    const tok = () => { if (iqtibos.length) { const b = el('blockquote'); b.append(shakl(iqtibos.join('\n'))); q.append(b); iqtibos = []; } if (oddiy.length) { q.append(shakl(oddiy.join('\n'))); oddiy = []; } };
    for (const qator of matn.split('\n')) { const i = qator.startsWith('> '); if (i ? oddiy.length : iqtibos.length) tok(); (i ? iqtibos : oddiy).push(i ? qator.slice(2) : qator); }
    tok(); return q;
  };

  // ---------- chizish ----------
  const boshi = () => {
    const d = el('div', 'boshi'), k = kanal();
    if (joy.tur === 'shaxsiy') {
      const b = el('div', 'katta', 'D'); b.style.setProperty('--r', '#5865f2');
      d.append(b, el('h3', '', 'Diyorbek'), el('p', '', yopildi ? 'Oldingi suhbat yopilgan. Yangi xabar yozsangiz, yangi suhbat ochiladi.' : 'Diyorbek bilan shaxsiy suhbatingiz shu yerdan boshlanadi. Xabarlaringizni faqat u ko‘radi.'));
    } else {
      const b = el('div', 'katta'); b.append(belgi('panjara')); if (/^#[0-9a-f]{6}$/i.test(k.color || '')) b.style.setProperty('--r', k.color);
      d.append(b, el('h3', '', `#${k.name} kanaliga xush kelibsiz`), el('p', '', k.is_locked ? 'Bu kanal faqat o‘qish uchun.' : qatorlar.length ? 'Suhbat shu yerdan boshlangan.' : 'Hali hech kim yozmagan. Birinchi xabarni siz yozing.'));
    }
    return d;
  };
  const egasimi = (r) => r.sender_type === 'admin';
  const muallif = (r) => egasimi(r) ? 'egasi' : r.visitor_id || user?.id || 'mehmon';
  const xabarQil = (r, davomi) => {
    const d = new Date(r.created_at), kim = muallif(r), men = !egasimi(r) && kim === user?.id, nom = egasimi(r) ? 'Diyorbek' : mehmon(kim);
    const a = el('article', `xabar${davomi ? '' : ' bosh-xabar'}${egasimi(r) ? ' egasi' : ''}${!men && meniChaqirdi(r.body) ? ' menga' : ''}`); a.dataset.id = r.id;
    const t = el('time', '', davomi ? soat(d) : vaqt(d)); t.dateTime = r.created_at; t.title = `${d.getDate()}-${OYLAR[d.getMonth()]} ${d.getFullYear()}, ${soat(d)}`;
    if (davomi) a.append(t); else {
      const h = el('header'); h.append(el('strong', '', nom));
      if (egasimi(r)) h.append(el('span', 'yorliq', 'Sayt egasi')); else if (men) h.append(el('span', 'yorliq', 'Siz'));
      h.append(t); a.append(avatar(kim), h);
    }
    a.append(matnQil(r.body));
    const am = el('div', 'amallar');
    const tugma = (ish, nomi, b) => { const x = el('button', 'belgi'); x.type = 'button'; x.dataset.ish = ish; x.setAttribute('aria-label', nomi); x.title = nomi; x.append(belgi(b)); am.append(x); };
    if (joy.tur === 'kanal' && !men && !kanal()?.is_locked) tugma('javob', `${nom}ga javob yozish`, 'javob');
    tugma('nusxa', 'Matnni nusxalash', 'nusxa'); a.append(am); return a;
  };
  const chiz = (majburPast) => {
    const past = majburPast || pastda(), oldin = xabarlar.scrollTop, f = document.createDocumentFragment();
    if (qatorlar.length < LIMIT) f.append(boshi());
    let avvalgi = null, chizildi = false;
    for (const r of qatorlar) {
      const d = new Date(r.created_at), yangiKun = !avvalgi || kunKalit(new Date(avvalgi.created_at)) !== kunKalit(d);
      if (yangiKun) f.append(el('div', 'kun', `${d.getDate()}-${OYLAR[d.getMonth()]}, ${d.getFullYear()}`));
      let uzuq = yangiKun;
      if (chegara && !chizildi && r.created_at > chegara && !(joy.tur === 'shaxsiy' ? !egasimi(r) : r.visitor_id === user?.id)) { f.append(el('div', 'kun yangilar', 'Yangi')); chizildi = uzuq = true; }
      const davomi = !uzuq && muallif(avvalgi) === muallif(r) && avvalgi.sender_type === r.sender_type && d - new Date(avvalgi.created_at) < 7 * 60e3;
      f.append(xabarQil(r, davomi)); avvalgi = r;
    }
    xabarlar.replaceChildren(f);
    if (past) pastga(); else xabarlar.scrollTop = oldin;
    azolarniChiz();
  };
  const pastgaTugma = () => { $('pastga').hidden = !yangiSoni; $('pastga').firstElementChild.textContent = `${yangiSoni} ta yangi xabar`; };
  const kanalTugma = (bel, nom, tanlangan, yangimi, soni, sinf = '') => {
    const b = el('button', `kanal${yangimi ? ' yangi' : ''}${sinf}`); b.type = 'button'; if (tanlangan) b.setAttribute('aria-current', 'page');
    b.append(bel, el('span', '', nom)); if (soni) b.append(el('b', 'nishon', soni)); return b;
  };
  const royxatniChiz = () => {
    const q = $('kanallar'), shaxsiy = joy?.tur === 'shaxsiy', fokus = q.contains(document.activeElement);
    $('royxat-bosh').textContent = shaxsiy ? 'Shaxsiy xabarlar' : 'Diyorbek Sultanov'; q.setAttribute('aria-label', shaxsiy ? 'Shaxsiy xabarlar' : 'Kanallar');
    if (shaxsiy) q.replaceChildren(kanalTugma(avatar('egasi'), 'Diyorbek', true, false, 0, ' kanal-odam'));
    else {
      const yopiqmi = q.querySelector('details') && !q.querySelector('details').open, d = el('details'), s = el('summary'); d.open = !yopiqmi; s.append(belgi('strelka'), 'Matn kanallari'); d.append(s);
      if (!kanallar.length) d.append(el('p', 'bosh-yoq', 'Hozircha ochiq kanal yo‘q.'));
      for (const k of kanallar) { const b = kanalTugma(belgi('panjara'), k.name, k.id === joy?.id, yangi.get(k.id), menga.get(k.id)); b.dataset.kanal = k.id; if (k.description) b.title = k.description; if (k.is_locked) b.append(belgi('qulf', 'qulf')); d.append(b); }
      q.replaceChildren(d);
    }
    if (fokus) q.querySelector('[aria-current]')?.focus();
    const chaqiriq = [...menga.values()].reduce((a, b) => a + b, 0);
    for (const [t, tanlangan, soni, bor] of [[$('t-shaxsiy'), shaxsiy, shaxsiyYangi, shaxsiyYangi], [$('t-server'), !shaxsiy, chaqiriq, [...yangi.values()].some(Boolean)]]) { if (tanlangan) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); t.classList.toggle('yangi', Boolean(bor)); nishon(t.querySelector('.nishon'), soni); }
    nishon($('och').querySelector('.nishon'), shaxsiyYangi + chaqiriq);
    document.title = `${shaxsiyYangi + chaqiriq ? `(${shaxsiyYangi + chaqiriq}) ` : ''}${shaxsiy ? 'Diyorbek' : kanal() ? `#${kanal().name}` : 'Chat'} — Diyorbek Sultanov`;
  };
  const sarlavha = () => {
    const k = kanal(), sh = joy?.tur === 'shaxsiy', yopiq = !sh && (!k || k.is_locked);
    $('bosh-belgi').replaceChildren(sh ? avatar('egasi') : belgi('panjara')); $('bosh-nom').textContent = sh ? 'Diyorbek' : k?.name || 'Chat'; $('bosh-mavzu').textContent = sh ? '' : k?.description || '';
    $('azolar-tugma').hidden = sh; azolarKorinishi();
    yozuv.disabled = yopiq; $('kulgi').disabled = yopiq; $('yozish').classList.toggle('yopiq', yopiq);
    yozuv.placeholder = sh ? 'Diyorbekka xabar yozing' : !k ? 'Kanal tanlanmagan' : yopiq ? 'Bu kanalda yozish yopiq' : `#${k.name} kanaliga yozing`; yozuvHolati();
  };
  const menniChiz = () => { $('men-avatar').replaceWith(Object.assign(avatar(user?.id), { id: 'men-avatar' })); $('men-avatar').classList.toggle('onlayn', Boolean(user) && onlayn.has(user.id)); $('men-nom').textContent = user ? mehmon(user.id) : 'Mehmon'; $('men-holat').textContent = !user ? 'Ulanmagan' : onlayn.has(user.id) ? 'Onlayn' : 'Ulanmoqda…'; };

  // ---------- a’zolar ----------
  let azolarOchiq = xotira.ol('chat-azolar') !== 'yopiq';
  const azolarniChiz = () => {
    const q = $('azolar'); if (joy?.tur !== 'kanal') return; const f = document.createDocumentFragment();
    const azo = (kim, izoh, sinf = '') => { const d = el('div', `azo${sinf}`), a = avatar(kim), m = el('div'), s = el('strong', '', kim === 'egasi' ? 'Diyorbek' : mehmon(kim)); if (onlayn.has(kim)) a.classList.add('onlayn'); if (kim === 'egasi') s.append(belgi('toj', 'toj')); m.append(s); if (izoh) m.append(el('br'), el('small', '', izoh)); d.append(a, m); f.append(d); };
    f.append(el('h3', '', 'Sayt egasi')); azo('egasi', '', ' egasi');
    const bor = [...onlayn].sort((a, b) => (b === user?.id) - (a === user?.id) || a.localeCompare(b));
    if (bor.length) { f.append(el('h3', '', `Onlayn — ${bor.length}`)); bor.slice(0, 100).forEach((id) => azo(id, id === user?.id ? 'Bu siz' : '')); }
    const yozgan = [...new Set(qatorlar.filter((r) => !egasimi(r)).map((r) => r.visitor_id).reverse())].filter((id) => !onlayn.has(id));
    if (yozgan.length) { f.append(el('h3', '', `Shu kanalda yozganlar — ${yozgan.length}`)); yozgan.slice(0, 100).forEach((id) => azo(id, '', ' ketgan')); }
    q.replaceChildren(f);
  };
  function azolarKorinishi() {
    const kanalda = joy?.tur === 'kanal', korin = kanalda && (orta.matches ? ilova.classList.contains('azo-ochiq') : azolarOchiq);
    $('azolar').hidden = !korin; $('azolar-tugma').setAttribute('aria-expanded', String(korin));
  }
  const pardani = () => { const ochiq = ilova.classList.contains('ochiq'), azo = ilova.classList.contains('azo-ochiq'); $('parda').hidden = !(ochiq || azo); $('asosiy').inert = ochiq; $('chap').inert = azo; $('och').setAttribute('aria-expanded', String(ochiq)); azolarKorinishi(); };
  const chapni = (ochiq) => { const edi = ilova.classList.contains('ochiq'); ilova.classList.toggle('ochiq', ochiq && tor.matches); ilova.classList.remove('azo-ochiq'); pardani(); if (ochiq) ($('kanallar').querySelector('[aria-current]') || $('t-server')).focus({ preventScroll: true }); else if (edi) $('och').focus({ preventScroll: true }); };

  // ---------- o‘qilganlik (faqat shu brauzerda) ----------
  const oqildi = () => {
    if (!joy || document.hidden || !pastda()) return; const oxirgi = qatorlar.at(-1)?.created_at, k = kalit();
    if (oxirgi) xotira.qoy(`chat-oqilgan-${k}`, oxirgi); yangiSoni = 0; pastgaTugma();
    if (joy.tur === 'shaxsiy' ? shaxsiyYangi : yangi.get(k) || menga.get(k)) { if (joy.tur === 'shaxsiy') shaxsiyYangi = 0; else { yangi.delete(k); menga.delete(k); } royxatniChiz(); }
  };

  if (!config || !window.supabase) { xato('Chat yuklanmadi. Internetni tekshirib, sahifani yangilang.'); yozuv.disabled = true; return; }
  const client = window.supabase.createClient(config.url, config.publishableKey);

  // ---------- kirish va Turnstile ----------
  const turnstileKut = async () => { for (let i = 0; i < 40 && !window.turnstile; i += 1) await new Promise((r) => setTimeout(r, 250)); if (!window.turnstile) throw new Error('captcha yuklanmadi'); };
  const tokenOl = () => new Promise((hal, rad) => {
    if (vidjet !== null) { try { window.turnstile.remove(vidjet); } catch {} vidjet = null; } $('turnstile').replaceChildren();
    vidjet = window.turnstile.render($('turnstile'), { sitekey: KALIT, theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', callback: hal, 'expired-callback': () => rad(new Error('captcha muddati tugadi')), 'error-callback': () => rad(new Error('captcha xatosi')) });
  });
  const kir = () => {
    if (user) return Promise.resolve(user);
    kirish ||= (async () => {
      const { data, error } = await client.auth.getSession(); if (error) throw error; let sessiya = data.session;
      if (!sessiya) {
        $('tekshiruv-xato').hidden = $('tekshiruv-qayta').hidden = true; $('tekshiruv').hidden = false; await turnstileKut();
        const r = await client.auth.signInAnonymously({ options: { captchaToken: await tokenOl() } }); if (r.error) throw r.error; sessiya = r.data.session;
      }
      user = sessiya.user; $('tekshiruv').hidden = true; menniChiz(); jonliUlan(); hozirUlan(); void oqilmaganlar(); return user;
    })().catch((e) => {
      console.error('Chat kirish:', e); $('tekshiruv').hidden = false; $('tekshiruv-qayta').hidden = false; $('tekshiruv-xato').hidden = false;
      $('tekshiruv-xato').textContent = /captcha|turnstile/i.test(e.message || '') ? 'Tekshiruv o‘tmadi. Qayta urinib ko‘ring.' : 'Chatga ulanib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.'; throw e;
    }).finally(() => { kirish = null; });
    return kirish;
  };

  // ---------- yuklash ----------
  const suhbatniTop = () => client.from('chat_conversations').select('*').eq('visitor_id', user.id).eq('status', 'active').order('updated_at', { ascending: false }).limit(1).maybeSingle();
  const qatorOl = async (j) => {
    if (j.tur === 'kanal') return client.from('chat_server_messages').select('id,server_id,visitor_id,sender_type,body,created_at').eq('server_id', j.id).order('created_at', { ascending: false }).limit(LIMIT);
    return suhbat ? client.from('chat_messages').select('id,sender_type,body,created_at').eq('conversation_id', suhbat.id).order('created_at', { ascending: false }).limit(LIMIT) : { data: [] };
  };
  const yukla = async (majburPast = false) => {
    const j = joy; if (!j || !user) return; const { data, error } = await qatorOl(j); if (joy !== j) return;
    if (error) { console.error('Xabarlar:', error); xato('Xabarlarni yuklab bo‘lmadi. Internetni tekshirib, sahifani yangilang.'); return; }
    const eski = new Set(qatorlar.map((r) => r.id)), past = majburPast || pastda(); const yangilar = (data || []).filter((r) => !eski.has(r.id)).length;
    qatorlar = (data || []).reverse(); if (!past) { yangiSoni += yangilar; pastgaTugma(); } chiz(past); oqildi();
  };
  const och = async (j) => {
    if (joy) qoralama.set(kalit(), yozuv.value);
    joy = j; qatorlar = []; xabarlar.replaceChildren(); yangiSoni = 0; pastgaTugma(); xato(); chegara = xotira.ol(`chat-oqilgan-${kalit()}`); yozuv.value = qoralama.get(kalit()) || '';
    const u = new URL(location.href); u.searchParams.delete('server'); u.searchParams.delete('shaxsiy'); if (j.tur === 'kanal') u.searchParams.set('server', j.id); else u.searchParams.set('shaxsiy', '');
    try { history.replaceState(null, '', u.pathname + u.search.replace('shaxsiy=', 'shaxsiy')); } catch {} royxatniChiz(); sarlavha(); yozmoqdaniChiz(); chapni(false); hozirAyt();
    if (j.tur === 'shaxsiy') {
      // Shaxsiy suhbat birinchi xabar yuborilganda ochiladi, tekshiruv ham o‘shanda so‘raladi.
      if (!user && !kirish) { const { data } = await client.auth.getSession(); if (data?.session) await kir().catch(() => {}); } else if (kirish) await kirish.catch(() => {});
      if (joy !== j) return; if (!user) { $('tekshiruv').hidden = true; chiz(true); } else await yukla(true);
    } else { try { await kir(); } catch { return; } if (joy !== j) return; await yukla(true); }
    if (joy === j && !tor.matches && !yozuv.disabled) yozuv.focus({ preventScroll: true });
  };
  const kanallarniOl = async () => {
    const { data, error } = await client.from('chat_servers').select('id,name,description,color,is_locked,position').eq('is_published', true).order('position').order('created_at');
    if (error) { console.error('Kanallar:', error); xato('Kanallar yuklanmadi. Internetni tekshirib, sahifani yangilang.'); return false; }
    kanallar = (data || []).map((k) => ({ ...k, name: (k.name || '').trim() || 'kanal', description: (k.description || '').trim() })); return true;
  };
  async function oqilmaganlar() {
    await Promise.all(kanallar.map(async (k) => {
      const o = xotira.ol(`chat-oqilgan-${k.id}`); if (!o || k.id === joy?.id) return;
      const { data } = await client.from('chat_server_messages').select('created_at,visitor_id').eq('server_id', k.id).order('created_at', { ascending: false }).limit(1);
      if (data?.[0] && data[0].created_at > o && data[0].visitor_id !== user.id) yangi.set(k.id, true);
    }));
    const { data } = await suhbatniTop(); if (data && !suhbat) suhbat = data;
    if (suhbat) { suhbatgaUlan(); const r = await client.from('chat_messages').select('created_at,sender_type').eq('conversation_id', suhbat.id).order('created_at', { ascending: false }).limit(50); const o = xotira.ol('chat-oqilgan-shaxsiy') || ''; if (joy?.tur === 'shaxsiy') void yukla(true); else shaxsiyYangi = (r.data || []).filter((m) => m.sender_type === 'admin' && m.created_at > o).length; }
    royxatniChiz();
  }

  // ---------- jonli yangilanish ----------
  const holat = (s) => { if (s === 'SUBSCRIBED') { if (!$('uzildi').hidden) void yukla(); $('uzildi').hidden = true; } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') $('uzildi').hidden = false; };
  function jonliUlan() {
    if (jonli) return;
    jonli = client.channel('chat-kanallar')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_server_messages' }, ({ new: r }) => {
        if (!r?.id) return; yozayotgan.delete(r.visitor_id); yozmoqdaniChiz();
        if (joy?.tur === 'kanal' && r.server_id === joy.id) { if (!qatorlar.some((x) => x.id === r.id)) void yukla(); if (!document.hidden) return; }
        if (r.visitor_id === user.id || !kanal(r.server_id)) return; yangi.set(r.server_id, true); if (meniChaqirdi(r.body || '')) menga.set(r.server_id, (menga.get(r.server_id) || 0) + 1); royxatniChiz();
      })
      // Kanal sozlamasi o‘zgarsa ham, admin xabar o‘chirsa ham shu hodisa keladi.
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_servers' }, async () => {
        if (!await kanallarniOl()) return; if (joy?.tur === 'kanal' && !kanal()) { if (kanallar[0]) void och({ tur: 'kanal', id: kanallar[0].id }); else { joy = null; qatorlar = []; xabarlar.replaceChildren(); royxatniChiz(); sarlavha(); } return; }
        royxatniChiz(); sarlavha(); void yukla();
      }).subscribe(holat);
  }
  function suhbatgaUlan() {
    if (suhbatJonli) void client.removeChannel(suhbatJonli); const id = suhbat.id;
    suhbatJonli = client.channel(`visitor-chat-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages', filter: `conversation_id=eq.${id}` }, (p) => {
        if (joy?.tur === 'shaxsiy') void yukla(); if (p.eventType === 'INSERT' && p.new?.sender_type === 'admin' && (joy?.tur !== 'shaxsiy' || document.hidden)) { shaxsiyYangi += 1; royxatniChiz(); }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_conversations', filter: `id=eq.${id}` }, (p) => { if (p.new?.id === suhbat?.id && p.new.status !== 'active') suhbatYopildi(); })
      .subscribe(holat);
  }
  function suhbatYopildi() { if (suhbatJonli) { void client.removeChannel(suhbatJonli); suhbatJonli = null; } suhbat = null; yopildi = true; shaxsiyYangi = 0; if (joy?.tur === 'shaxsiy') { qatorlar = []; chiz(true); } royxatniChiz(); }

  // ---------- onlayn va "yozmoqda" ----------
  function hozirUlan() {
    if (hozir) return; hozir = client.channel('chat-hozir', { config: { presence: { key: user.id }, broadcast: { self: false } } })
      .on('presence', { event: 'sync' }, () => { onlayn = new Set(Object.keys(hozir.presenceState()).filter((id) => UUID.test(id))); menniChiz(); azolarniChiz(); })
      .on('broadcast', { event: 'yozmoqda' }, ({ payload: p }) => { if (!UUID.test(p?.id || '') || p.id === user.id || typeof p.kanal !== 'string') return; clearTimeout(yozayotgan.get(p.id)?.t); yozayotgan.set(p.id, { kanal: p.kanal, t: setTimeout(() => { yozayotgan.delete(p.id); yozmoqdaniChiz(); }, 6000) }); yozmoqdaniChiz(); })
      .subscribe((s) => { if (s === 'SUBSCRIBED') hozirAyt(); });
  }
  function hozirAyt() { if (hozir && hozir.state !== 'closed') void Promise.resolve(hozir.track({ vaqt: Date.now() })).catch(() => {}); }
  let oxirgiAytish = 0;
  const yozayapman = () => { if (joy?.tur !== 'kanal' || !hozir || !user || Date.now() - oxirgiAytish < 3000) return; oxirgiAytish = Date.now(); void Promise.resolve(hozir.send({ type: 'broadcast', event: 'yozmoqda', payload: { id: user.id, kanal: joy.id } })).catch(() => {}); };
  function yozmoqdaniChiz() {
    const kim = joy?.tur === 'kanal' ? [...yozayotgan].filter(([, v]) => v.kanal === joy.id).map(([id]) => mehmon(id)) : [], q = $('yozmoqda'); if (!kim.length) { q.replaceChildren(); return; }
    const i = el('i'); i.append(el('span'), el('span'), el('span')); q.replaceChildren(i, el('strong', '', kim.length > 3 ? 'Bir necha kishi' : kim.join(', ')), ' yozmoqda…');
  }

  // ---------- yozish ----------
  function yozuvHolati() {
    const n = yozuv.value.length; yubor.disabled = yuborilmoqda || yozuv.disabled || !yozuv.value.trim(); $('sanoq').hidden = n < 1800; $('sanoq').textContent = 2000 - n; $('sanoq').classList.toggle('oz', n > 1950);
    if (!CSS.supports('field-sizing', 'content')) { yozuv.style.height = 'auto'; yozuv.style.height = `${Math.min(yozuv.scrollHeight, 320)}px`; }
  }
  const qosh = (matn) => { const [a, b] = [yozuv.selectionStart, yozuv.selectionEnd]; if (yozuv.value.length - (b - a) + matn.length > 2000) return; yozuv.setRangeText(matn, a, b, 'end'); yozuvHolati(); };
  yozuv.addEventListener('input', () => { const past = pastda(); yozuvHolati(); if (yozuv.value.trim()) yozayapman(); if (past) pastga(); });
  // Telefonda Enter yangi qator, kompyuterda yuboradi.
  yozuv.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.shiftKey || matchMedia('(pointer: coarse)').matches) return; e.preventDefault(); if (e.isComposing || e.keyCode === 229) return; $('yozish').requestSubmit(); });
  $('yozish').addEventListener('submit', async (e) => {
    e.preventDefault(); const body = yozuv.value.trim(), j = joy; if (!body || !j || yuborilmoqda || yozuv.disabled) return; yuborilmoqda = true; yozuvHolati(); xato();
    try {
      try { await kir(); } catch { return; } let r;
      if (j.tur === 'kanal') r = await client.from('chat_server_messages').insert({ server_id: j.id, visitor_id: user.id, sender_type: 'visitor', body });
      else {
        if (!suhbat) { const bor = await suhbatniTop(); if (bor.error) throw bor.error; suhbat = bor.data; if (!suhbat) { const yaratildi = await client.from('chat_conversations').insert({ visitor_id: user.id }).select().single(); if (yaratildi.error) throw Object.assign(yaratildi.error, { suhbatLimiti: yaratildi.error.code === '42501' }); suhbat = yaratildi.data; } yopildi = false; suhbatgaUlan(); }
        const id = suhbat.id; r = await client.from('chat_messages').insert({ conversation_id: id, sender_type: 'visitor', body });
        if (r.error?.code === '42501') { const { data } = await client.from('chat_conversations').select('status').eq('id', id).maybeSingle(); if (data && data.status !== 'active') { suhbatYopildi(); return; } }
      }
      if (r.error) throw r.error;
      if (joy === j) { if (yozuv.value.trim() === body) yozuv.value = ''; chegara = null; await yukla(true); } else qoralama.delete(kalit(j));
    } catch (err) {
      console.error('Yuborish:', err); if (joy === j) xato(err.suhbatLimiti ? 'Bir kunda uchtagacha yangi suhbat ochsa bo‘ladi. Ertaga yana yozing.' : err.code === '42501' ? 'Xabar yuborilmadi: juda tez yozyapsiz yoki yozish yopilgan. Bir daqiqadan keyin qayta yuboring.' : 'Xabar yuborilmadi. Internetni tekshirib, qayta yuboring.');
    } finally { yuborilmoqda = false; yozuvHolati(); if (joy === j && !yozuv.disabled && $('tekshiruv').hidden) yozuv.focus({ preventScroll: true }); }
  });

  // ---------- emoji ----------
  const EMOJI = '😀 😂 🤣 😅 😊 😍 😘 😎 🤔 🤨 😐 🙄 😏 😢 😭 😡 🤯 😱 🥳 🤩 😴 🤝 👍 👎 👏 🙏 💪 👋 ✌️ 👀 🧠 💯 ❤️ 🧡 💛 💚 💙 💜 🔥 ✨ 🎉 🎁 🏆 ⚽ 📚 📝 💻 🎧 ☕ 🍕 🌞 🌙 ⭐ 🌧️ 🌹 🇺🇿'.split(' ');
  const panjara = el('div'); EMOJI.forEach((x) => { const b = el('button', '', x); b.type = 'button'; b.setAttribute('aria-label', x); panjara.append(b); }); $('emojilar').append(panjara);
  $('emojilar').addEventListener('beforetoggle', (e) => { if (e.newState !== 'open') return; const q = $('yozish').getBoundingClientRect(); Object.assign($('emojilar').style, { right: `${Math.max(8, innerWidth - q.right)}px`, bottom: `${innerHeight - q.top + 8}px` }); });
  panjara.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; qosh(b.textContent); if (!e.shiftKey) { $('emojilar').hidePopover(); yozuv.focus(); } });
  panjara.addEventListener('keydown', (e) => { const qadam = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 8, ArrowUp: -8 }[e.key]; if (!qadam) return; e.preventDefault(); const b = [...panjara.children]; b[Math.min(b.length - 1, Math.max(0, b.indexOf(document.activeElement) + qadam))].focus(); });

  // ---------- bosishlar ----------
  $('kanallar').addEventListener('click', (e) => { const b = e.target.closest('.kanal'); if (!b) return; if (!b.dataset.kanal || b.dataset.kanal === joy?.id) chapni(false); else void och({ tur: 'kanal', id: b.dataset.kanal }); });
  const panelda = (j) => { const ochiq = ilova.classList.contains('ochiq'); void och(j); if (ochiq) chapni(true); };
  let oxirgiKanal = null;
  $('t-shaxsiy').addEventListener('click', () => { if (joy?.tur !== 'shaxsiy') { oxirgiKanal = joy?.id; panelda({ tur: 'shaxsiy' }); } });
  $('t-server').addEventListener('click', () => { const k = kanal(oxirgiKanal) || kanallar[0]; if (joy?.tur !== 'kanal' && k) panelda({ tur: 'kanal', id: k.id }); });
  $('och').addEventListener('click', () => chapni(true));
  $('parda').addEventListener('click', () => chapni(false));
  $('azolar-tugma').addEventListener('click', () => { if (orta.matches) { ilova.classList.toggle('azo-ochiq'); pardani(); } else { azolarOchiq = !azolarOchiq; xotira.qoy('chat-azolar', azolarOchiq ? 'ochiq' : 'yopiq'); azolarKorinishi(); } });
  for (const m of [tor, orta]) m.addEventListener('change', () => { ilova.classList.remove('ochiq', 'azo-ochiq'); pardani(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('parda').hidden) chapni(false); });
  $('pastga').addEventListener('click', () => { pastga(); oqildi(); });
  $('tekshiruv-qayta').addEventListener('click', () => { if (joy?.tur === 'kanal') { const j = joy; kir().then(() => joy === j && yukla(true), () => {}); } else void kir().catch(() => {}); });
  xabarlar.addEventListener('scroll', () => { if (pastda()) oqildi(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) oqildi(); });
  xabarlar.addEventListener('click', async (e) => {
    const sp = e.target.closest('.spoyler'); if (sp) { sp.setAttribute('aria-expanded', 'true'); sp.removeAttribute('aria-label'); return; }
    const b = e.target.closest('[data-ish]'); if (!b) return; const r = qatorlar.find((x) => x.id === b.closest('.xabar').dataset.id); if (!r) return;
    if (b.dataset.ish === 'javob') { const bosh = yozuv.value && !/\s$/.test(yozuv.value) ? ' ' : ''; yozuv.focus(); yozuv.setSelectionRange(yozuv.value.length, yozuv.value.length); qosh(`${bosh}@${egasimi(r) ? 'Diyorbek' : mehmon(r.visitor_id)} `); return; }
    try { await navigator.clipboard.writeText(r.body); b.replaceChildren(belgi('belgi')); b.classList.add('tayyor'); setTimeout(() => { b.replaceChildren(belgi('nusxa')); b.classList.remove('tayyor'); }, 1500); } catch { xato('Nusxalab bo‘lmadi. Matnni belgilab, qo‘lda nusxalang.'); }
  });
  // Telefonda barmoq bilan surish: o‘ngga — kanallar, chapga — yopish.
  let bosish = null;
  ilova.addEventListener('touchstart', (e) => { bosish = e.touches.length === 1 && !e.target.closest('pre, textarea') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  ilova.addEventListener('touchend', (e) => { if (!bosish || !tor.matches) return; const dx = e.changedTouches[0].clientX - bosish.x, dy = e.changedTouches[0].clientY - bosish.y; bosish = null; if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) / 2 || String(getSelection())) return; if (ilova.classList.contains('azo-ochiq')) { if (dx > 0) chapni(false); } else if (dx > 0 !== ilova.classList.contains('ochiq')) chapni(dx > 0); }, { passive: true });
  const mavzuNomi = () => $('mavzu').setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? 'Yorug‘ mavzuga o‘tish' : 'Qorong‘i mavzuga o‘tish');
  $('mavzu').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; xotira.qoy('theme', t); mavzuNomi(); });

  // ---------- boshlash ----------
  (async () => {
    mavzuNomi(); menniChiz(); royxatniChiz(); sarlavha(); pardani(); const ok = await kanallarniOl(), p = new URLSearchParams(location.search), k = kanal(p.get('server')) || kanallar[0];
    if (p.has('shaxsiy')) { oxirgiKanal = k?.id; return och({ tur: 'shaxsiy' }); }
    if (k) return och({ tur: 'kanal', id: k.id });
    royxatniChiz(); sarlavha(); if (ok) { const d = el('div', 'boshi'); d.append(el('h3', '', 'Hozircha ochiq kanal yo‘q'), el('p', '', 'Diyorbekka chapdagi “Shaxsiy xabarlar” orqali yozishingiz mumkin.')); xabarlar.replaceChildren(d); }
  })();
})();
