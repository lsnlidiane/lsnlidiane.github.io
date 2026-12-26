(function () {
class PHD {
  constructor() {
    const $ = id => ({ current: document.getElementById(id) });
    this.tlRef = { current: document.querySelector('[data-ref="tl"]') };
    this.railRef = $('tlRail'); this.counterRef = $('tlCounter');
    this.trackRef = $('kitTrack'); this.prevRef = $('kitPrev'); this.nextRef = $('kitNext');
    this.active = 0;
    this.mq = window.matchMedia('(min-width: 761px)');
  }

  componentDidMount() {
    const tl = this.tlRef.current;
    this.panels = Array.from(tl.querySelectorAll('.tl-panel'));
    this.dots = Array.from(this.railRef.current.querySelectorAll('.tl-dot'));
    this.mphs = Array.from(tl.querySelectorAll('.tl-mph'));
    this.mphs.forEach(img => { const i = new Image(); i.src = img.src; });
    this.fitArt = () => {
      if (!this.mq.matches) { tl.style.removeProperty('--art'); return; }
      tl.style.removeProperty('--art');
      const h = Math.max(...Array.from(tl.querySelectorAll('.tl-text')).map(t => t.scrollHeight));
      tl.style.setProperty('--art', Math.max(260, Math.min(460, Math.ceil(h))) + 'px');
    };
    this.fitArt();
    window.addEventListener('resize', this.fitArt);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(this.fitArt);
    this.wheel = e => this.onWheel(e);
    window.addEventListener('wheel', this.wheel, { passive: false });
    tl.ownerDocument.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', e => {
      if (!this.mq.matches) return;
      e.preventDefault();
      this.goTo(parseInt(el.getAttribute('data-go'), 10));
    }));
    const track = tl.querySelector('.tl-panels');
    this.track = track;
    let raf = 0;
    ['touchstart', 'pointerdown', 'wheel'].forEach(ev => track.addEventListener(ev, () => { this.prog = null; clearTimeout(this.progT); }, { passive: true }));
    track.addEventListener('scroll', () => {
      if (this.mq.matches || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const step = Math.max(1, this.panels[0].offsetWidth + 12);
        const i = Math.max(0, Math.min(this.panels.length - 1, Math.round(track.scrollLeft / step)));
        if (this.prog != null) {
          if (i === this.prog && Math.abs(track.scrollLeft - this.prog * step) < 4) { this.prog = null; clearTimeout(this.progT); }
          return;
        }
        if (i !== this.active) { this.setActive(i); this.centerDot(); }
      });
    }, { passive: true });
    this.dots.forEach((d, k) => d.addEventListener('click', e => {
      e.preventDefault();
      if (this.mq.matches) { this.goTo(k); return; }
      this.prog = k;
      clearTimeout(this.progT);
      this.progT = setTimeout(() => { this.prog = null; }, 1200);
      this.setActive(k); this.centerDot();
      track.scrollTo({ left: k * (this.panels[0].offsetWidth + 12), behavior: 'smooth' });
    }));
    this.initCarousel();
  }


  centerDot() {
    const d = this.dots[this.active];
    if (d) d.parentElement.scrollTo({ left: d.offsetLeft - d.parentElement.clientWidth / 2 + d.offsetWidth / 2, behavior: 'smooth' });
  }

  align() {
    const tl = this.tlRef.current;
    const r = tl.getBoundingClientRect(), vh = window.innerHeight;
    const hh = parseFloat(getComputedStyle(tl).getPropertyValue('--hh')) || 72;
    const target = Math.max(hh, (vh + hh - r.height) / 2);
    if (Math.abs(r.top - target) > 6) window.scrollBy({ top: r.top - target, behavior: 'smooth' });
  }

  goTo(i) {
    this.setActive(Math.max(0, Math.min(this.panels.length - 1, i)));
    this.align();
    this.lockUntil = Date.now() + 700;
  }

  setActive(i) {
    if (i === this.active) return;
    this.active = i;
    const n = this.panels.length;
    this.panels.forEach((el, k) => el.classList.toggle('on', k === i));
    this.dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('done', k < i); });
    this.mphs.forEach((el, k) => el.classList.toggle('on', k === i));
    if (this.counterRef.current) this.counterRef.current.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
  }

  onWheel(e) {
    if (!this.mq.matches || !this.tlRef.current || e.ctrlKey) return;
    const r = this.tlRef.current.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.top > vh * 0.45 || r.bottom < vh * 0.55) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    const dir = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    if (!dir) return;
    const now = Date.now();
    const gap = now - (this.lastWheel || 0);
    const mag = Math.abs(dy);
    if (this.spent) { clearTimeout(this.spentT); this.spentT = setTimeout(() => { this.spent = false; }, 170); }
    const fresh = gap > 160 || dir !== this.lastDir || (!this.spent && mag > (this.lastMag || 0) * 1.6 + 8);
    this.lastWheel = now; this.lastDir = dir; this.lastMag = mag;
    const next = this.active + dir;
    if (next < 0 || next >= this.panels.length) {
      if (now < (this.lockUntil || 0)) e.preventDefault();
      return;
    }
    e.preventDefault();
    if (now < (this.lockUntil || 0)) return;
    if (fresh) this.acc = 0;
    this.acc = (this.acc || 0) + mag;
    if (this.acc < 24 || (this.spent && !fresh)) return;
    this.acc = 0;
    this.spent = true;
    clearTimeout(this.spentT);
    this.spentT = setTimeout(() => { this.spent = false; }, 170);
    this.goTo(next);
  }

  initCarousel() {
    const stage = this.trackRef.current;
    if (!stage) return;
    const cards = Array.from(stage.querySelectorAll('.kit-card'));
    const n = cards.length;
    const cls = ['l2', 'l1', 'c0', 'r1', 'r2'];
    let idx = 0, lock = 0;
    const prevOff = new Array(n).fill(null);
    const layout = () => {
      cards.forEach((c, i) => {
        let o = i - idx;
        if (o > n / 2) o -= n;
        if (o < -n / 2) o += n;
        const jump = prevOff[i] !== null && Math.abs(o - prevOff[i]) > 1;
        if (jump) c.classList.add('jump');
        cls.forEach(k => c.classList.remove(k));
        if (Math.abs(o) <= 2) c.classList.add(cls[o + 2]);
        if (jump) { void c.offsetWidth; c.classList.remove('jump'); }
        prevOff[i] = o;
      });
    };
    let hover = false, swiped = false;
    const restart = () => { clearInterval(this.kitTimer); this.kitTimer = setInterval(() => { if (!hover) go(idx + 1, true); }, 8000); };
    const go = (i, auto) => {
      const now = Date.now();
      if (now - lock < 450) return;
      lock = now;
      idx = (i + n) % n;
      layout();
      if (!auto) restart();
    };
    cards.forEach((c, i) => c.addEventListener('click', () => { if (swiped) { swiped = false; return; } if (i !== idx) go(i); }));
    this.prevRef.current.addEventListener('click', e => { e.preventDefault(); go(idx - 1); });
    this.nextRef.current.addEventListener('click', e => { e.preventDefault(); go(idx + 1); });
    let x0 = null;
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; swiped = false; });
    stage.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) { swiped = true; go(idx + (e.clientX < x0 ? 1 : -1)); } x0 = null; });
    stage.addEventListener('pointercancel', () => { x0 = null; });
    stage.addEventListener('mouseenter', () => { hover = true; });
    stage.addEventListener('mouseleave', () => { hover = false; });
    restart();
    layout();
  }

}
function start() { if (document.querySelector('[data-ref="tl"]')) new PHD().componentDidMount(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
