'use client';
import { useEffect, useRef, useState } from 'react';
import siteConfig from '../site.config';
import { Pitcher, Glass } from './MilkArt';

const N = 200;     // path samples for the y → length lookup
const HEAD = 0.62; // the stream's head rides at 62% of the viewport height
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// S-curves through the waypoints with a vertical tangent at each one, so y only ever increases (it falls)
function buildPath(pts) {
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], m = (b.y - a.y) / 2;
    d += ` C${a.x},${a.y + m} ${b.x},${b.y - m} ${b.x},${b.y}`;
  }
  return d;
}

export default function About({ settings }) {
  const fssai = settings?.fssaiNumber;
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const [hasVideo, setHasVideo] = useState(false);

  useEffect(() => {
    const sec = sectionRef.current, v = videoRef.current;
    const strokes = [...sec.querySelectorAll('.pour path')];
    const stream = strokes[1];
    const head = sec.querySelector('.pour-head');
    const jug = sec.querySelector('.pour-pitcher');
    const tilt = sec.querySelector('.pitcher-tilt');
    const glass = sec.querySelector('.glass');
    const levels = glass.querySelectorAll('.glass-level');
    const steps = [...sec.querySelectorAll('.pour-step')];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let L = 0, H = 0, vh = innerHeight, xs = [], ys = [], tops = [];
    const on = [];
    let headOn = false, rippling = false, videoOn = false;
    let target = 0, cur = 0, raf = 0, last = 0;

    // Geometry is only measured here (on resize), never inside the frame loop
    function rebuild() {
      const sr = sec.getBoundingClientRect();
      const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height }; };
      const j = box(jug), g = box(glass);
      const start = { x: j.x + (j.w * 12) / 140, y: j.y + (j.h * 18) / 130 };
      const wide = sr.width >= 900;
      const pts = [start, { x: start.x, y: start.y + 70 }];
      let bottom = 0;
      tops = steps.map((el, i) => {
        const r = box(el);
        // desktop: bow toward the block it is passing; mobile: a slight wander down the left rail
        const bow = wide ? (el.dataset.side === 'left' ? -56 : 56) : (i % 2 ? 6 : -6);
        pts.push({ x: start.x + bow, y: r.y + r.h / 2 });
        bottom = r.y + r.h;
        return r.y + Math.min(48, r.h / 3);
      });
      // stay on line until clear of the last block, then swing over and drop into the glass
      pts.push({ x: pts[pts.length - 1].x, y: bottom + 24 }, { x: g.x + g.w / 2, y: g.y - 60 }, { x: g.x + g.w / 2, y: g.y + g.h * 0.8 });
      const path = [];
      for (const p of pts) if (!path.length || p.y > path[path.length - 1].y + 1) path.push(p);

      const d = buildPath(path);
      strokes.forEach((s) => s.setAttribute('d', d));
      L = stream.getTotalLength();
      xs = []; ys = [];
      for (let i = 0; i <= N; i++) { const p = stream.getPointAtLength((L * i) / N); xs.push(p.x); ys.push(p.y); }
      console.assert(ys.every((y, i) => !i || y >= ys[i - 1] - 0.5), 'pour path must only run downward');
      strokes.forEach((s) => { s.style.strokeDasharray = `${L} ${L + 20}`; });
      H = sr.height;
      vh = innerHeight;
      render(reduce ? Infinity : cur);
    }

    // s = how far the section top has scrolled above the viewport top
    function render(s) {
      if (!L) return; // a scroll can land before the first ResizeObserver build
      const raw = s + vh * HEAD;
      const y = Math.min(Math.max(raw, ys[0]), ys[N]);
      let lo = 0, hi = N;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ys[mid] <= y) lo = mid; else hi = mid; }
      const k = ys[hi] > ys[lo] ? (y - ys[lo]) / (ys[hi] - ys[lo]) : 0;
      const len = (L * (lo + k)) / N;
      strokes.forEach((p) => { p.style.strokeDashoffset = L - len; });

      const flowing = len > 1 && raw < ys[N];
      if (flowing !== headOn) head.classList.toggle('on', (headOn = flowing));
      head.style.transform = `translate(${xs[lo] + (xs[hi] - xs[lo]) * k}px, ${y}px)`;
      tilt.setAttribute('transform', `rotate(${-20 - 16 * clamp01(len / (L * 0.15))} 12 18)`);
      steps.forEach((el, i) => { const now = raw >= tops[i]; if (now !== on[i]) el.classList.toggle('in', (on[i] = now)); });

      // once the head reaches the bottom of the glass, the next quarter viewport of scroll fills it
      const f = clamp01((raw - ys[N]) / (vh * 0.25));
      levels.forEach((g) => g.setAttribute('transform', `translate(0 ${(1 - f) * 100})`));
      if (f > 0.02 !== rippling) glass.classList.toggle('rippling', (rippling = f > 0.02));

      if (videoOn && v.readyState >= 1 && !v.seeking) {
        // scrub across the whole time the section is on screen; H - vh can be ≤ 0 now the section is short
        const t = clamp01((s + vh) / (H + vh)) * (v.duration || 0);
        if (Math.abs(v.currentTime - t) > 0.001) v.currentTime = t;
      }
    }

    // Ease toward the scroll position so wheel/touch steps glide instead of jumping
    function tick(now) {
      const dt = Math.min(now - (last || now), 50); last = now;
      cur += (target - cur) * (1 - Math.exp(-dt / 70));
      if (Math.abs(target - cur) < 0.5) cur = target;
      render(cur);
      raf = cur !== target || (videoOn && v.seeking) ? requestAnimationFrame(tick) : 0;
      if (!raf) last = 0;
    }
    function onScroll() {
      target = -sec.getBoundingClientRect().top;
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function onResize() { vh = innerHeight; onScroll(); }

    const ro = new ResizeObserver(rebuild);
    ro.observe(sec);
    if (!reduce) {
      cur = target = -sec.getBoundingClientRect().top;
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onResize);
    }

    // Video only on a decent connection, and only if it is ready to scrub within 5s; otherwise milk alone
    const c = navigator.connection;
    const weak = reduce || (c && (c.saveData || /2g|3g/.test(c.effectiveType || '')));
    let io, timer;
    const onReady = () => { clearTimeout(timer); videoOn = true; setHasVideo(true); onScroll(); };
    if (!weak) {
      io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        v.muted = true;
        v.src = v.canPlayType('video/webm') ? '/videos/about-scrub.webm' : '/videos/about-scrub.mp4';
        v.addEventListener('canplaythrough', onReady, { once: true });
        timer = setTimeout(() => { v.removeEventListener('canplaythrough', onReady); v.removeAttribute('src'); v.load(); }, 5000);
        v.load();
        // iOS won't paint seeked frames until the video has been played once
        v.play()?.then(() => v.pause()).catch(() => {});
      }, { rootMargin: '100% 0px' });
      io.observe(sec);
    }

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      io?.disconnect();
      ro.disconnect();
      v.removeEventListener('canplaythrough', onReady);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <section id="about" aria-label="About us" ref={sectionRef} className={hasVideo ? 'about has-video' : 'about'}>
      <div className="about-stage" aria-hidden="true">
        <video ref={videoRef} className="about-video" muted playsInline disablePictureInPicture disableRemotePlayback preload="none" tabIndex={-1} />
      </div>
      <svg className="pour" aria-hidden="true">
        <path className="pour-shadow" />
        <path className="pour-stream" />
        <path className="pour-gloss" />
      </svg>
      <span className="pour-head" aria-hidden="true" />
      <div className="container pour-story">
        <Pitcher />
        {siteConfig.about.map((p, i) => (
          <p key={p} className="pour-step story-point" data-side={i % 2 ? 'right' : 'left'}>{p}</p>
        ))}
        <div className="pour-finale">
          <Glass />
          {fssai && <span className="fssai">FSSAI No: {fssai}</span>}
        </div>
      </div>
      <svg className="hero-wave" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,60 C240,110 480,10 720,50 C960,90 1200,100 1440,40 L1440,100 L0,100 Z" />
      </svg>
    </section>
  );
}
