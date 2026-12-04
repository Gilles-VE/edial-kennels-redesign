// Edial Kennels: a dog walks down the right edge as you scroll, in place of the scrollbar.
// On a computer (anything but a touch screen) the browser's scrollbar is hidden. Every ~22px of travel a new paw print
// appears where the dog has got to (left foot, right foot, toes pointing the way you scroll); prints older than four steps
// fade away. Drag along the right edge or click it to scroll. Phones and tablets keep their own scrollbar; wheel,
// keyboard and screen readers scroll the page as always. The print is assets/paw.svg (a CSS mask in site.css).
const root = document.documentElement;
const touch = matchMedia('(pointer: coarse)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastY = scrollY;
root.dataset.scroll = 'down';

if (!touch) {
  const STEP = 24, KEEP = 4, POOL = 10, SIZE = 16, PAD = 10;
  const trail = document.createElement('div');
  trail.className = 'pawtrail';
  trail.setAttribute('aria-hidden', 'true');
  const prints = Array.from({ length: POOL }, () => trail.appendChild(document.createElement('i')));
  document.body.append(trail);
  root.classList.add('has-pawtrail');

  let next = 0, foot = 0, lastAt = null, live = [];
  const topOf = () => trail.getBoundingClientRect().top;
  const dogAt = () => {                           // where the dog is on the trail, 0 at the top
    const range = root.scrollHeight - innerHeight;
    const len = trail.clientHeight - SIZE - 2 * PAD;
    return PAD + (range > 0 ? len * scrollY / range : 0);
  };
  const ground = (y) => {                         // yellow prints on the green grounds, green everywhere else
    const x = innerWidth - 14;
    for (const el of document.elementsFromPoint(x, topOf() + y + SIZE / 2)) {
      if (el.closest('.pawtrail')) continue;
      return el.closest('.ground-inverse') ? 'on-green' : '';
    }
    return '';
  };
  const step = (y, dir) => {
    const p = prints[next]; next = (next + 1) % POOL;
    live = live.filter(q => q !== p);
    p.className = '';
    p.style.top = y + 'px';
    p.style.left = (foot ? 13 : 3) + 'px';
    p.style.rotate = dir === 'down' ? '180deg' : '0deg';
    foot ^= 1;
    void p.offsetWidth;                           // start the fade-in from nothing
    p.className = 'is-on ' + ground(y);
    live.push(p);
    while (live.length > KEEP) live.shift().classList.remove('is-on');
  };
  const recolour = () => { for (const p of live) p.classList.toggle('on-green', ground(parseFloat(p.style.top)) === 'on-green'); };

  const walk = () => {
    const y = dogAt();
    const dir = root.dataset.scroll;
    if (lastAt === null || Math.abs(y - lastAt) > STEP * 6) {   // first look, or a jump: one fresh print where the dog is
      for (const p of live) p.classList.remove('is-on');
      live = []; step(y, dir); lastAt = y; return;
    }
    while (Math.abs(y - lastAt) >= STEP) {
      lastAt += Math.sign(y - lastAt) * STEP;
      step(lastAt, dir);
    }
    recolour();
  };

  // drag along the trail, or click it, to scroll there
  let dragging = false;
  const scrollToPointer = (e) => {
    const len = trail.clientHeight - SIZE - 2 * PAD;
    const t = Math.min(1, Math.max(0, (e.clientY - topOf() - PAD - SIZE / 2) / len));
    scrollTo({ top: t * (root.scrollHeight - innerHeight), behavior: 'instant' });
  };
  trail.addEventListener('pointerdown', e => { e.preventDefault(); dragging = true; trail.setPointerCapture(e.pointerId); trail.classList.add('is-dragging'); scrollToPointer(e); });
  trail.addEventListener('pointermove', e => { if (dragging) scrollToPointer(e); });
  const stop = () => { dragging = false; trail.classList.remove('is-dragging'); };
  trail.addEventListener('pointerup', stop);
  trail.addEventListener('pointercancel', stop);

  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; walk(); }); } }, { passive: true });
  addEventListener('resize', () => { lastAt = null; walk(); });
  walk();
  if (calm) trail.classList.add('is-calm');
}

addEventListener('scroll', () => {
  const y = scrollY;
  if (Math.abs(y - lastY) < 4) return;
  const dir = y > lastY ? 'down' : 'up';
  if (root.dataset.scroll !== dir) root.dataset.scroll = dir;
  lastY = y;
}, { passive: true, capture: true });
