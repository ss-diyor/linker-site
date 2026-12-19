// Applies the saved theme before first paint. Kept as a file (not an inline script)
// so pages with a strict Content-Security-Policy, such as /admin, can load it.
(() => {
  let savedTheme = null;
  try { savedTheme = localStorage.getItem('theme'); } catch {}
  document.documentElement.dataset.theme = savedTheme === 'light' ? 'light' : 'dark';
})();
