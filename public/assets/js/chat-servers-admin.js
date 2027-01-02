(() => {
  const config = window.supabaseConfig;
  const $ = (id) => document.getElementById(id);
  const panel = $('chat-server-admin');
  if (!panel || !config || !window.supabase) return;
  const client = window.supabase.createClient(config.url, config.publishableKey);
  const list = $('chat-server-admin-list');
  const count = $('chat-server-admin-count');
  const errorBox = $('chat-server-admin-error');
  const form = $('chat-server-form');
  const dialog = $('chat-server-dialog');
  const room = $('chat-server-room');
  const pane = $('server-ikki');
  const formErrorBox = form.querySelector('.form-xato');
  const inboxMessages = $('chat-server-inbox-messages');
  const inboxEmpty = $('chat-server-inbox-empty');
  const inboxForm = $('chat-server-inbox-form');
  const inboxInput = $('chat-server-inbox-input');
  let servers = [];
  let currentUser = null;
  let activeServerId = '';
  let channel = null;
  let initGeneration = 0;
  let initPromise = null;

  const error = (text = '') => { errorBox.textContent = text; errorBox.hidden = !text; };
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (value) => { const d = new Date(value), clock = `${pad(d.getHours())}:${pad(d.getMinutes())}`; return d.toDateString() === new Date().toDateString() ? clock : `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${clock}`; };
  let formStart = '';
  const formState = () => ['id', 'name', 'description', 'color', 'position', 'published', 'locked'].map((key) => { const el = $(`chat-server-${key}`); return el.type === 'checkbox' ? el.checked : el.value; }).join('\u0001');
  const formError = (text = '') => { formErrorBox.textContent = text; formErrorBox.hidden = !text; };

  const resetForm = () => {
    form.reset();
    $('chat-server-id').value = '';
    $('chat-server-color').value = '#A8A5FF';
    $('chat-server-position').value = servers.reduce((max, server) => Math.max(max, Number(server.position) || 0), -1) + 1;
    $('chat-server-published').checked = true;
    $('chat-server-locked').checked = false;
  };

  const fillForm = (server) => {
    $('chat-server-id').value = server.id;
    $('chat-server-name').value = server.name;
    $('chat-server-description').value = server.description || '';
    $('chat-server-color').value = /^#[0-9a-f]{6}$/i.test(server.color || '') ? server.color : '#A8A5FF';
    $('chat-server-position').value = server.position || 0;
    $('chat-server-published').checked = Boolean(server.is_published);
    $('chat-server-locked').checked = Boolean(server.is_locked);
  };

  const openForm = (server) => {
    if (server) fillForm(server); else resetForm();
    $('chat-server-dialog-nom').textContent = server ? 'Server sozlamalari' : dialog.dataset.yangi;
    formError();
    formStart = formState();
    dialog.showModal();
    $('chat-server-name').focus();
  };
  const closeForm = async () => {
    if (formState() !== formStart && !await window.adminUI.ask({ title: 'Saqlamasdan yopilsinmi?', text: 'Bu oynada yozgan o‘zgarishlaringiz yo‘qoladi.', action: 'Saqlamasdan yopish', cancel: 'Davom etish', danger: true })) return;
    dialog.close();
  };

  const stateText = (server) => [server.is_published ? 'Saytda ochiq' : 'Yashirin', server.is_locked ? 'yozish yopiq' : ''].filter(Boolean).join(', ');
  const render = () => {
    count.textContent = `${servers.length} ta server`;
    document.dispatchEvent(new CustomEvent('admin:servers', { detail: servers.length }));
    if (!servers.some((server) => server.id === activeServerId)) activeServerId = '';
    list.replaceChildren();
    if (!servers.length) {
      const blank = document.createElement('p'); blank.className = 'bosh-holat'; blank.textContent = 'Hali server yo‘q. Mehmonlar yozishadigan birinchi joyni oching.'; list.append(blank);
    }
    for (const server of servers) {
      const item = document.createElement('div');
      item.className = 'server-qator';
      const open = document.createElement('button');
      open.type = 'button'; open.className = 'chat-conversation-item'; open.dataset.openCommunityServer = server.id;
      if (server.id === activeServerId) open.setAttribute('aria-current', 'true');
      const name = document.createElement('strong'); name.textContent = server.name;
      name.style.setProperty('--folder', /^#[0-9a-f]{6}$/i.test(server.color || '') ? server.color : '#A8A5FF');
      const meta = document.createElement('span'); meta.className = 'oxirgi-xabar'; meta.textContent = server.description || 'Tavsif yozilmagan';
      open.append(name, meta);
      const actions = document.createElement('div');
      actions.className = 'server-kalit';
      for (const [key, text, on] of [['toggleCommunityPublish', 'Saytda', server.is_published], ['toggleCommunityLock', 'Yozish yopiq', server.is_locked]]) {
        const label = document.createElement('label'), input = document.createElement('input');
        input.type = 'checkbox'; input.className = 'kalit'; input.setAttribute('role', 'switch'); input.checked = on; input.dataset[key] = server.id;
        input.setAttribute('aria-label', `${server.name}: ${text}`);
        label.append(input, text); actions.append(label);
      }
      item.append(open, actions);
      list.append(item);
    }
    const active = servers.find((server) => server.id === activeServerId);
    if (active) { $('chat-server-room-name').textContent = active.name; $('chat-server-room-state').textContent = stateText(active); }
  };

  const loadServers = async () => {
    const { data, error: queryError } = await client.from('chat_servers').select('*').order('position').order('created_at');
    if (queryError) throw queryError;
    if (!currentUser) return;
    servers = data || [];
    render();
  };

  const loadInbox = async () => {
    if (!activeServerId) {
      room.hidden = true; inboxEmpty.hidden = false; pane.classList.remove('tanlangan');
      inboxMessages.replaceChildren();
      return;
    }
    inboxEmpty.hidden = true; room.hidden = false; pane.classList.add('tanlangan');
    const serverId = activeServerId;
    // Fetch the newest 300 (not the oldest) so recent messages stay visible for moderation.
    const { data: newestFirst, error: queryError } = await client.from('chat_server_messages')
      .select('id,visitor_id,sender_type,body,created_at').eq('server_id', activeServerId)
      .order('created_at', { ascending: false }).limit(300);
    if (queryError) throw queryError;
    if (serverId !== activeServerId) return;
    const data = (newestFirst || []).reverse();
    inboxMessages.replaceChildren();
    if (!data?.length) {
      const blank = document.createElement('p'); blank.className = 'bosh-holat';
      blank.textContent = 'Bu serverda hali xabar yo‘q.'; inboxMessages.append(blank); return;
    }
    for (const message of data) {
      const row = document.createElement('article'); row.className = `community-message ${message.sender_type === 'admin' ? 'is-admin' : ''}`;
      const body = document.createElement('div'); body.className = 'community-message-body';
      const heading = document.createElement('div'); heading.className = 'community-message-heading';
      const author = document.createElement('strong');
      author.textContent = message.sender_type === 'admin' ? 'Siz' : `Mehmon ${String(message.visitor_id).slice(0, 4).toUpperCase()}`;
      const date = document.createElement('time'); date.dateTime = message.created_at; date.textContent = fmt(message.created_at);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'community-message-delete';
      remove.dataset.deleteCommunityMessage = message.id;
      remove.setAttribute('aria-label', 'Xabarni o‘chirish');
      remove.title = 'Xabarni o‘chirish';
      remove.innerHTML = '<svg aria-hidden="true"><use href="#i-kotar"/></svg>';
      const text = document.createElement('p'); text.textContent = message.body;
      heading.append(author, date, remove); body.append(heading, text); row.append(body); inboxMessages.append(row);
    }
    inboxMessages.scrollTop = inboxMessages.scrollHeight;
  };

  const refresh = async () => {
    try { error(''); await loadServers(); await loadInbox(); }
    catch (loadError) {
      error('Serverlar yuklanmadi. Internetni tekshirib, sahifani yangilang.');
      console.error('Server admin load failed:', loadError);
    }
  };

  const init = () => {
    const generation = initGeneration;
    if (initPromise) return initPromise;
    initPromise = (async () => {
      const { data: { user }, error: userError } = await client.auth.getUser();
      if (userError) throw userError;
      if (!user || generation !== initGeneration) return;
      const { data: admin, error: adminError } = await client.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
      if (adminError) throw adminError;
      if (!admin || generation !== initGeneration) return;
      currentUser = user;
      panel.hidden = false;
      await refresh();
      if (generation !== initGeneration) return;
      if (channel) void client.removeChannel(channel);
      channel = client.channel('chat-server-admin-inbox')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_server_messages' }, () => { void loadInbox().catch((e) => console.error(e)); })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_servers' }, () => { void refresh(); })
        .subscribe();
    })().catch((initError) => {
      error('Serverlar bo‘limi ochilmadi. Sahifani yangilang.');
      console.error('Server admin init failed:', initError);
    }).finally(() => { initPromise = null; });
    return initPromise;
  };

  const reset = () => {
    initGeneration += 1; currentUser = null; servers = []; activeServerId = '';
    if (channel) { void client.removeChannel(channel); channel = null; }
    panel.hidden = true; list.replaceChildren(); pane.classList.remove('tanlangan');
    inboxMessages.replaceChildren(); room.hidden = true; inboxEmpty.hidden = false;
    resetForm(); error('');
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    formError();
    if (!$('chat-server-name').value.trim()) { formError('Server nomini yozing.'); $('chat-server-name').focus(); return; }
    const id = $('chat-server-id').value;
    const record = {
      name: $('chat-server-name').value.trim(), description: $('chat-server-description').value.trim(),
      color: $('chat-server-color').value, position: Number($('chat-server-position').value) || 0,
      is_published: $('chat-server-published').checked, is_locked: $('chat-server-locked').checked,
    };
    const button = form.querySelector('[type="submit"]'); button.disabled = true;
    try {
      const result = id
        ? await client.from('chat_servers').update(record).eq('id', id)
        : await client.from('chat_servers').insert(record);
      if (result.error) throw result.error;
      dialog.close(); await refresh(); window.adminUI.setStatus(id ? 'O‘zgarish saqlandi.' : 'Server ochildi.');
    } catch (saveError) {
      formError(window.adminUI.explain(saveError));
      console.error('Server save failed:', saveError);
    } finally { button.disabled = false; }
  });

  const openRoom = (id) => {
    activeServerId = id; error(''); inboxMessages.replaceChildren(); render();
    return loadInbox().catch((loadError) => { error('Server xabarlari yuklanmadi.'); console.error(loadError); });
  };
  list.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-open-community-server]') : null;
    if (button) void openRoom(button.dataset.openCommunityServer);
  });
  list.addEventListener('change', async (event) => {
    const input = event.target, isPublish = Boolean(input.dataset.toggleCommunityPublish);
    const server = servers.find((item) => item.id === (input.dataset.toggleCommunityPublish || input.dataset.toggleCommunityLock));
    if (!server) return;
    const update = isPublish ? { is_published: !server.is_published } : { is_locked: !server.is_locked };
    input.disabled = true;
    try {
      const { error: updateError } = await client.from('chat_servers').update(update).eq('id', server.id);
      if (updateError) throw updateError;
      await refresh();
      window.adminUI.setStatus(isPublish ? (update.is_published ? 'Server saytda ochildi.' : 'Server saytdan yashirildi.') : (update.is_locked ? 'Yozish yopildi.' : 'Yozish ochildi.'));
    } catch (updateError) { render(); error('Server holati o‘zgarmadi. Qayta urinib ko‘ring.'); console.error(updateError); }
  });

  document.querySelector('[data-add="chat-server"]').addEventListener('click', () => openForm());
  $('chat-server-edit').addEventListener('click', () => { const server = servers.find((item) => item.id === activeServerId); if (server) openForm(server); });
  $('chat-server-back').addEventListener('click', () => { const id = activeServerId; void openRoom('').then(() => list.querySelector(`[data-open-community-server="${id}"]`)?.focus()); });
  dialog.querySelectorAll('[data-cancel]').forEach((button) => button.addEventListener('click', closeForm));
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); void closeForm(); });
  inboxMessages.addEventListener('click', async (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-delete-community-message]') : null;
    if (!button) return;
    const messageId = button.dataset.deleteCommunityMessage;
    if (!await window.adminUI.ask({ title: 'Xabar o‘chirilsinmi?', text: 'U serverdan butunlay o‘chadi, qaytarib bo‘lmaydi.', action: 'O‘chirish', danger: true })) return;
    button.disabled = true;
    error('');
    try {
      const { error: deleteError } = await client.from('chat_server_messages').delete().eq('id', messageId);
      if (deleteError) throw deleteError;
      await loadInbox();
    } catch (deleteError) {
      error('Xabar o‘chirilmadi. Qayta urinib ko‘ring.');
      console.error('Community message delete failed:', deleteError);
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  });
  inboxForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = inboxInput.value.trim(); if (!body || !activeServerId || !currentUser) return;
    const button = inboxForm.querySelector('button'); button.disabled = true;
    try {
      const { error: sendError } = await client.from('chat_server_messages').insert({
        server_id: activeServerId, visitor_id: currentUser.id, sender_type: 'admin', body,
      });
      if (sendError) throw sendError;
      inboxInput.value = ''; await loadInbox();
    } catch (sendError) { error('Xabar yuborilmadi, matn joyida turibdi. Qayta urinib ko‘ring.'); console.error(sendError); }
    finally { button.disabled = false; }
  });

  document.addEventListener('admin:authenticated', () => { void init(); });
  document.addEventListener('admin:unauthenticated', reset);
  if (!$('dashboard-view').hidden) void init();
})();
