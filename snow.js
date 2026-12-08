(() => {
  const canvas = document.getElementById('snowLayer');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flakes = [];
  let width = 0;
  let height = 0;
  let animationFrame = 0;

  const randomFlake = (initial = false) => ({
    x: Math.random() * width,
    y: initial ? Math.random() * height : -12,
    radius: Math.random() * 2.4 + 0.8,
    speed: Math.random() * 1.15 + 0.35,
    drift: Math.random() * 0.7 + 0.25,
    phase: Math.random() * Math.PI * 2,
    opacity: Math.random() * 0.55 + 0.3
  });

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(110, Math.max(34, Math.floor(width / 14)));
    flakes.length = 0;
    for (let index = 0; index < count; index += 1) flakes.push(randomFlake(true));
    draw();
  };

  const draw = () => {
    context.clearRect(0, 0, width, height);
    context.fillStyle = document.documentElement.dataset.theme === 'light' ? '#6262bd' : '#ffffff';
    for (const flake of flakes) {
      context.globalAlpha = flake.opacity;
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  };

  const animate = (time) => {
    for (const flake of flakes) {
      flake.y += flake.speed;
      flake.x += Math.sin(time * 0.0007 + flake.phase) * flake.drift * 0.18;
      if (flake.y > height + 12) {
        Object.assign(flake, randomFlake(false));
      }
      if (flake.x < -12) flake.x = width + 12;
      if (flake.x > width + 12) flake.x = -12;
    }
    draw();
    animationFrame = window.requestAnimationFrame(animate);
  };

  window.addEventListener('resize', resize, { passive: true });
  resize();
  if (!reduceMotion) animationFrame = window.requestAnimationFrame(animate);
  window.addEventListener('pagehide', () => window.cancelAnimationFrame(animationFrame), { once: true });
})();
