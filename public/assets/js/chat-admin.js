(() => {
  const config = window.supabaseConfig;
  if (!config || !window.supabase) return;

  const client = window.supabase.createClient(config.url, config.publishableKey);
  const panel = document.getElementById('chat-admin-panel');
  if (!panel) return;

  const list = document.getElementById('chat-conversation-list');
  const selected = document.getElementById('chat-admin-selected');
  const empty = document.getElementById('chat-admin-empty');
  const selectedId = document.getElementById('chat-admin-selected-id');
  const selectedStatus = document.getElementById('chat-admin-status');
  const messages = document.getElementById('chat-admin-messages');
  const form = document.getElementById('chat-admin-form');
  const input = document.getElementById('chat-admin-input');
  const unread = document.getElementById('chat-unread-count');
  const errorBox = document.getElementById('chat-admin-error');
  const closeConversationButton = document.getElementById('chat-admin-close-conversation');
  const pane = document.getElementById('suhbat-ikki');
  const closedNote = document.getElementById('chat-admin-closed-note');

  let conversations = [];
  let previews = new Map();
  let current = null;
  let inboxChannel = null;
  let initialized = false;
  let authGeneration = 0;
  let initPromise = null;
  let initPromiseGeneration = null;

  const setChatError = (text = '') => {
    errorBox.textContent = text;
    errorBox.hidden = !text;
  };

  const months = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
  const formatTime = (value, short = false) => {
    const date = new Date(value), clock = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    if (date.toDateString() === new Date().toDateString()) return clock;
    const day = `${date.getDate()}-${months[date.getMonth()]}${Date.now() - date < 300 * 864e5 ? '' : ` ${date.getFullYear()}`}`;
    return short ? day : `${day}, ${clock}`;
  };
  const statusLabel = (status) => ({ active: 'faol', closed: 'yakunlangan', spam: 'spam' })[status] || status;

  const renderMessages = (items) => {
    messages.replaceChildren();
    items.forEach((item) => {
      const bubble = document.createElement('article');
      bubble.className = `chat-bubble ${item.sender_type}`;
      bubble.textContent = item.body;
      const time = document.createElement('small');
      time.textContent = `${item.sender_type === 'admin' ? 'Siz, ' : ''}${formatTime(item.created_at)}`;
      bubble.append(time);
      messages.append(bubble);
    });
    messages.scrollTop = messages.scrollHeight;
  };

  const renderSelectedState = () => {
    if (!current) return;
    selectedId.textContent = current.id.slice(0, 4).toUpperCase();
    selectedStatus.textContent = `Suhbat ${statusLabel(current.status)}`;
    const isActive = current.status === 'active';
    selected.dataset.status = current.status;
    pane.classList.add('tanlangan');
    closeConversationButton.hidden = !isActive;
    form.hidden = !isActive;
    closedNote.hidden = isActive;
    closedNote.textContent = current.status === 'closed'
      ? 'Suhbat yakunlangan. Mehmon yozmoqchi bo‘lsa, yangi suhbat ochadi.'
      : 'Bu suhbat faol emas.';
  };

  const loadUnreadCount = async () => {
    const { count, error: countError } = await client
      .from('chat_messages')
      .select('id', { count: 'exact', head: true })
      .eq('sender_type', 'visitor')
      .eq('is_read', false);

    if (countError) {
      unread.textContent = '';
      setChatError('O‘qilmagan xabarlar soni yuklanmadi. Sahifani yangilang.');
      return;
    }
    unread.textContent = count ? `${count} ta o‘qilmagan xabar` : 'Hamma xabar o‘qilgan';
    document.dispatchEvent(new CustomEvent('admin:unread', { detail: count || 0 }));
  };

  const markConversationRead = async (conversationId) => {
    const { error: updateError } = await client
      .from('chat_messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .eq('sender_type', 'visitor')
      .eq('is_read', false);

    if (updateError) {
      setChatError('Xabarlarni o‘qilgan deb belgilab bo‘lmadi. Supabase’da supabase/chat-admin-fixes.sql migratsiyasini bajaring.');
      return;
    }
    await loadUnreadCount();
  };

  const loadSelected = async () => {
    if (!current) return;
    const selectedConversationId = current.id;
    const { data, error: queryError } = await client
      .from('chat_messages')
      .select('id, sender_type, body, created_at')
      .eq('conversation_id', selectedConversationId)
      .order('created_at');

    if (queryError) throw queryError;
    if (current?.id !== selectedConversationId) return;
    renderMessages(data || []);
    renderSelectedState();
    await markConversationRead(selectedConversationId);
    const preview = previews.get(selectedConversationId);
    if (preview?.unread) { preview.unread = 0; renderList(); }
  };

  const renderList = () => {
    list.replaceChildren();
    if (!conversations.length) {
      const message = document.createElement('p');
      message.className = 'bosh-holat';
      message.textContent = 'Hali hech kim yozmagan.';
      list.append(message);
      return;
    }

    conversations.forEach((item) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `chat-conversation-item${current?.id === item.id ? ' is-selected' : ''}`;
      button.dataset.status = item.status;
      button.dataset.chatAdminConversation = item.id;
      const preview = previews.get(item.id);
      const title = document.createElement('strong');
      title.textContent = `Mehmon ${item.id.slice(0, 4).toUpperCase()}`;
      const meta = document.createElement('small');
      meta.textContent = `${item.status === 'active' ? '' : `${statusLabel(item.status)}, `}${formatTime(preview?.at || item.updated_at, true)}`;
      const last = document.createElement('span');
      last.className = 'oxirgi-xabar';
      const lastText = document.createElement('span');
      lastText.textContent = preview ? `${preview.mine ? 'Siz: ' : ''}${preview.body}` : 'Hali xabar yo‘q';
      last.append(lastText);
      if (current?.id === item.id) button.setAttribute('aria-current', 'true');
      if (preview?.unread) {
        const badge = document.createElement('b');
        badge.textContent = preview.unread;
        badge.setAttribute('aria-label', `${preview.unread} ta o‘qilmagan`);
        last.append(badge);
      }
      button.append(title, meta, last);
      list.append(button);
    });
  };

  // Ro‘yxatda oxirgi xabar va o‘qilmaganlar soni ko‘rinishi uchun; yuklanmasa, ro‘yxat ularsiz chiqadi
  const loadPreviews = async () => {
    const { data, error: previewError } = await client
      .from('chat_messages')
      .select('conversation_id, sender_type, body, is_read, created_at')
      .order('created_at', { ascending: false })
      .limit(500);
    if (previewError) return;
    previews = new Map();
    (data || []).forEach((item) => {
      const entry = previews.get(item.conversation_id) || { body: item.body, mine: item.sender_type === 'admin', at: item.created_at, unread: 0 };
      if (item.sender_type === 'visitor' && !item.is_read) entry.unread += 1;
      previews.set(item.conversation_id, entry);
    });
  };

  const load = async () => {
    const generation = authGeneration;
    const { data, error: queryError } = await client
      .from('chat_conversations')
      .select('*')
      .order('updated_at', { ascending: false });
    if (queryError) throw queryError;

    await loadPreviews();
    if (generation !== authGeneration) return;   // shu orada hisobdan chiqilgan
    const previousId = current?.id;
    conversations = data || [];
    current = previousId ? conversations.find((item) => item.id === previousId) || null : null;
    renderList();

    if (current) {
      selected.hidden = false;
      empty.hidden = true;
      await loadSelected();
    } else {
      if (previousId) {
        selected.hidden = true;
        empty.hidden = false;
        messages.replaceChildren();
      }
      await loadUnreadCount();
    }
  };

  const refreshInbox = async () => {
    try {
      setChatError('');
      await load();
    } catch (loadError) {
      setChatError('Suhbatlar yuklanmadi. Internetni tekshirib, sahifani yangilang.');
      console.error('Chat admin load failed:', loadError);
    }
  };

  const open = async (id) => {
    current = conversations.find((item) => item.id === id) || null;
    if (!current) return;
    setChatError('');
    empty.hidden = true;
    selected.hidden = false;
    renderList();
    renderSelectedState();
    try {
      await loadSelected();
    } catch (loadError) {
      setChatError('Tanlangan suhbat xabarlarini yuklab bo‘lmadi.');
      console.error('Chat message load failed:', loadError);
    }
  };

  const closeConversation = async () => {
    if (!current || current.status !== 'active') return;
    const conversationId = current.id;
    if (!await window.adminUI.ask({ title: 'Suhbat yakunlansinmi?', text: 'Shu suhbatga boshqa yozib bo‘lmaydi. Xabarlar saqlanib qoladi.', action: 'Yakunlash' })) return;
    closeConversationButton.disabled = true;
    setChatError('');

    try {
      const { error: updateError } = await client
        .from('chat_conversations')
        .update({ status: 'closed' })
        .eq('id', conversationId)
        .eq('status', 'active');
      if (updateError) throw updateError;
      await refreshInbox();
    } catch (closeError) {
      setChatError('Suhbatni yopib bo‘lmadi. Qayta urinib ko‘ring.');
      console.error('Chat close failed:', closeError);
    } finally {
      closeConversationButton.disabled = false;
    }
  };

  const subscribeInbox = () => {
    if (inboxChannel) void inboxChannel.unsubscribe();
    inboxChannel = client
      .channel('admin-chat-inbox')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations',
      }, () => {
        void refreshInbox();
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'chat_messages',
      }, () => {
        void refreshInbox();
      })
      .subscribe((state) => {
        if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') {
          setChatError('Jonli ulanish uzildi, yangi xabarlar o‘zi chiqmaydi. Sahifani yangilang.');
        }
      });
  };

  const init = () => {
    if (initialized) return Promise.resolve();
    const generation = authGeneration;
    if (initPromise && initPromiseGeneration === generation) return initPromise;
    initPromiseGeneration = generation;

    initPromise = (async () => {
      const { data: { user }, error: userError } = await client.auth.getUser();
      if (userError) throw userError;
      if (!user || generation !== authGeneration) return;

      const { data: admin, error: adminError } = await client
        .from('admin_users')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (adminError) throw adminError;
      if (!admin || generation !== authGeneration) return;

      panel.hidden = false;
      initialized = true;
      await refreshInbox();
      if (generation === authGeneration) subscribeInbox();
    })()
      .catch((initError) => {
        if (generation === authGeneration) {
          setChatError('Chat admin bo‘limini ishga tushirib bo‘lmadi.');
          console.error('Chat admin init failed:', initError);
        }
      })
      .finally(() => {
        if (initPromiseGeneration === generation) {
          initPromise = null;
          initPromiseGeneration = null;
        }
      });

    return initPromise;
  };

  const resetForLogout = () => {
    authGeneration += 1;
    initialized = false;
    if (inboxChannel) {
      void inboxChannel.unsubscribe();
      inboxChannel = null;
    }
    conversations = [];
    previews = new Map();
    current = null;
    list.replaceChildren();
    messages.replaceChildren();
    selected.hidden = true;
    empty.hidden = false;
    panel.hidden = true;
    pane.classList.remove('tanlangan');
    unread.textContent = '';
    setChatError('');
  };

  document.addEventListener('admin:authenticated', () => {
    void init();
  });
  document.addEventListener('admin:unauthenticated', resetForLogout);

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const item = target.closest('[data-chat-admin-conversation]');
    if (item) {
      void open(item.dataset.chatAdminConversation);
      return;
    }
    if (target.closest('#chat-admin-close-conversation')) {
      void closeConversation();
      return;
    }
    if (target.closest('#chat-admin-close')) {
      const openedId = current?.id;
      current = null;
      selected.hidden = true;
      empty.hidden = false;
      pane.classList.remove('tanlangan');
      setChatError('');
      renderList();
      list.querySelector(`[data-chat-admin-conversation="${openedId}"]`)?.focus();
    }
  });

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!current || current.status !== 'active') return;
    const body = input.value.trim();
    if (!body) return;

    const conversationId = current.id;
    const button = form.querySelector('button');
    button.disabled = true;
    setChatError('');

    try {
      const { error: insertError } = await client
        .from('chat_messages')
        .insert({ conversation_id: conversationId, sender_type: 'admin', body });
      if (insertError) throw insertError;
      input.value = '';
      await refreshInbox();
    } catch (sendError) {
      setChatError('Javob yuborilmadi, matn joyida turibdi. Qayta urinib ko‘ring.');
      console.error('Chat reply failed:', sendError);
    } finally {
      button.disabled = false;
      if (!form.hidden) input.focus();
    }
  });

  // Kirish bu fayl yuklanishidan oldin tugagan bo‘lsa, yuqoridagi hodisa o‘tib ketgan bo‘ladi
  if (!document.getElementById('dashboard-view').hidden) void init();
})();
