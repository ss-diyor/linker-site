(() => {
  const ribbon = document.querySelector('[data-countdown-ribbon]');
  const config = window.supabaseConfig;
  if (!ribbon || !config || !window.supabase) return;

  const db = window.supabase.createClient(config.url, config.publishableKey);
  const badge = ribbon.querySelector('[data-countdown-badge]');
  const message = ribbon.querySelector('[data-countdown-message]');
  const values = {
    days: ribbon.querySelector('[data-countdown-days]'),
    hours: ribbon.querySelector('[data-countdown-hours]'),
    minutes: ribbon.querySelector('[data-countdown-minutes]'),
    seconds: ribbon.querySelector('[data-countdown-seconds]')
  };
  let timer;

  const pad = (value) => String(Math.max(0, value)).padStart(2, '0');
  const hide = () => {
    ribbon.hidden = true;
    if (timer) clearInterval(timer);
  };
  const render = (record) => {
    const end = new Date(record.ends_at).getTime();
    if (!Number.isFinite(end)) return hide();
    badge.textContent = record.badge || 'Countdown';
    message.textContent = record.message || '';
    ribbon.hidden = false;
    const tick = () => {
      const remaining = Math.max(0, end - Date.now());
      const totalSeconds = Math.floor(remaining / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      values.days.textContent = String(days);
      values.hours.textContent = pad(hours);
      values.minutes.textContent = pad(minutes);
      values.seconds.textContent = pad(seconds);
      if (remaining <= 0) hide();
    };
    tick();
    timer = setInterval(tick, 1000);
  };

  db.from('countdown_ribbon')
    .select('badge, message, ends_at')
    .eq('id', 'default')
    .maybeSingle()
    .then(({ data, error }) => {
      if (!error && data) render(data);
      else hide();
    });
})();
