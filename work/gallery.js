document.querySelectorAll('.work-gallery').forEach(gallery => {
  const row = gallery.querySelector('.work-row');
  const controls = gallery.querySelector('.work-controls');
  const [prev, next] = controls.querySelectorAll('button');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  function update() {
    const max = row.scrollWidth - row.clientWidth;
    controls.hidden = max <= 1;
    prev.disabled = row.scrollLeft <= 1;
    next.disabled = row.scrollLeft >= max - 1;
  }

  function move(direction) {
    const stride = row.children[1].offsetLeft - row.children[0].offsetLeft;
    row.scrollBy({ left: direction * stride, behavior: motion.matches ? 'instant' : 'smooth' });
  }

  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  row.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(row);
  update();
});
