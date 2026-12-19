(() => {
  const section = document.querySelector('#nimadir, .updates-section');
  if (!section || !window.supabaseConfig || !window.supabase) return;
  const db = window.supabase.createClient(window.supabaseConfig.url, window.supabaseConfig.publishableKey);
  const esc = (value = '') => String(value).replace(/[&<>'"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  // HTML escaping does not stop javascript: links, so only http(s) URLs become hrefs.
  const safeHref = (value) => { const raw = String(value ?? '').trim(); if (!raw) return ''; try { const url = new URL(raw, location.origin); return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''; } catch { return ''; } };
  const sourceClass = (source = '') => {
    const value = source.toLowerCase();
    if (value.includes('telegram')) return 'tg';
    if (value.includes('github')) return 'gh';
    if (value.includes('mutolaa')) return 'mt';
    return 'op';
  };
  const render = (item, index) => {
    const date = item.published_on ? new Date(`${item.published_on}T00:00:00`).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }) : '';
    const source = item.source ? `<span class="tag ${sourceClass(item.source)}"><i></i>${esc(item.source)}</span>` : '';
    const href = safeHref(item.external_url);
    const link = href ? `<a class="open-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">ochish ↗</a>` : '';
    return `<article class="post${index ? ' extra' : ''}" style="--k:${Math.max(0, index - 1)}"><time datetime="${esc(item.published_on || '')}">${esc(date)}</time><div><h3>${esc(item.title)}</h3><p>${esc(item.content || '')}</p>${link}</div><div class="side">${source}</div></article>`;
  };
  const load = async () => {
    const { data, error } = await db.from('updates').select('*').eq('is_published', true).order('published_on', { ascending: false }).order('position').order('created_at', { ascending: false });
    const list = document.getElementById('updates-list');
    if (!list) return;
    if (error) { list.innerHTML = '<p class="p-empty">Ma’lumotlarni yuklab bo‘lmadi.</p>'; return; }
    list.innerHTML = data?.length ? data.map(render).join('') : '<p class="p-empty">Hozircha bu yerda hech narsa yo‘q.</p>';
  };
  load();
})();
