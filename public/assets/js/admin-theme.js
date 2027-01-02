// Saqlangan ko‘rinishni sahifa chizilishidan oldin qo‘yadi. Hech narsa saqlanmagan bo‘lsa, qurilma sozlamasi ishlaydi.
// /admin sahifasida inline skript taqiqlangani uchun alohida fayl.
try {
  const t = localStorage.getItem('theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch {}
