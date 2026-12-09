'use client';
import { useEffect, useRef, useState } from 'react';

// Pixel geometry of /logo.webp (760×615). The real logo is sliced into three non-overlapping parts
// so each can move on its own: cow medallion, ring + "Sri Venkateshwara", ribbon + "Dairy Delights".
// The seam steps up around the milk cans so they travel with the ribbon; the bell stays with the cow.
// The ribbon slice reaches 8 units above the seam and is drawn underneath, so the rise and the
// anti-aliased clip edges never open a hairline gap (same for the cow, 1.5 units past the ring).
const CX = 378.5, CY = 285, R = 204;
const TILAK = [378.5, 170];
const ABOVE = 'M0 0H760V342H530V377H228V342H0Z';
const BELOW = 'M0 334H220V369H538V334H760V615H0Z';
const RING = `M0 0H760V615H0Z M${CX - R} ${CY}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z`;
const AR = 245, AY = 420, ADX = Math.sqrt(AR * AR - (AY - CY) ** 2); // mask arc through the middle of the ring
const ARC = `M${CX - ADX} ${AY}A${AR} ${AR} 0 1 1 ${CX + ADX} ${AY}`;
const LOGO = { href: '/logo.webp', width: 760, height: 615 };
const END = 2.45; // seconds; the .55s CSS curtain lift brings the whole intro to 3s

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const expoOut = (p) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p));
const inOut = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
// Under-damped spring step response (ω 14, ζ .6): ~9% overshoot, settles in ~.5s
function spring(t, w = 14, z = 0.6) {
  if (t <= 0) return 0;
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}

export default function Splash() {
  const rootRef = useRef(null);
  const exitRef = useRef(null);
  const [phase, setPhase] = useState('play'); // play → out → gone

  useEffect(() => {
    const html = document.documentElement;
    // The head script in layout.js sets intro-off (seen this session / reduced motion / failsafe)
    if (html.classList.contains('intro-off') || html.classList.contains('intro-done')) { setPhase('gone'); return; }

    const q = (s) => rootRef.current.querySelector(s);
    const hair = q('.splash-hair'), cow = q('.sp-cow'), iris = q('.sp-iris'), ring = q('.sp-ring');
    const arc = q('.sp-arc'), rib = q('.sp-rib'), unfurl = q('.sp-unfurl'), sheen = q('.sp-sheen');
    const arcLen = arc.getTotalLength();
    arc.style.strokeDasharray = `${arcLen} ${arcLen}`;
    let raf = 0, t0 = 0, done = false, slow = 0;

    // Overlapping beats: cow irises open from the tilak → lettering is written along the ring → ribbon unfurls
    function frame(t) {
      iris.setAttribute('r', 290 * expoOut(seg(t, 0.1, 0.8)));
      const s = 0.94 + 0.06 * spring(t - 0.1);
      cow.setAttribute('transform', `translate(${CX} ${CY}) scale(${s}) translate(${-CX} ${-CY})`);
      ring.setAttribute('opacity', t >= 0.5 ? 1 : 0);
      arc.style.strokeDashoffset = arcLen * (1 - inOut(seg(t, 0.5, 1.2)));
      const u = expoOut(seg(t, 0.95, 1.55));
      unfurl.setAttribute('x', 380 - 550 * u);
      unfurl.setAttribute('width', 1100 * u);
      rib.setAttribute('transform', `translate(0 ${10 * (1 - spring(t - 0.95))})`);
      sheen.setAttribute('x', -300 + 1400 * inOut(seg(t, 1.45, END)));
      hair.style.transform = `scaleX(${Math.min(1, t / END)})`;
    }
    function exit() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      clearTimeout(slow);
      frame(END);
      html.classList.add('intro-done'); // releases scroll + the hero entrance right behind the curtain
      try { sessionStorage.setItem('svd-splash', '1'); } catch {}
      setPhase('out');
    }
    function tick(now) {
      t0 ||= now;
      const t = (now - t0) / 1000;
      frame(t);
      if (t >= END) exit();
      else raf = requestAnimationFrame(tick);
    }

    exitRef.current = exit;
    const onKey = (e) => { if (e.key === 'Escape') exit(); };
    window.addEventListener('keydown', onKey);
    // Don't hold the site hostage on a slow network: no decoded logo within 1.2s → straight to the exit
    slow = setTimeout(exit, 1200);
    const img = new Image();
    img.src = LOGO.href;
    img.decode().then(() => {
      if (done) return;
      clearTimeout(slow);
      raf = requestAnimationFrame(tick);
    }, exit);

    return () => {
      done = true;
      cancelAnimationFrame(raf);
      clearTimeout(slow);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  if (phase === 'gone') return null;
  return (
    <div ref={rootRef} className={phase === 'out' ? 'splash out' : 'splash'}
         onTransitionEnd={(e) => { if (e.target === rootRef.current && e.propertyName === 'transform') setPhase('gone'); }}>
      <div className="splash-hair" />
      <div className="splash-stage" aria-hidden="true">
        <div className="halo" />
        <svg className="splash-logo" viewBox="0 0 760 615">
          <defs>
            <clipPath id="sp-above"><path d={ABOVE} /></clipPath>
            <clipPath id="sp-below"><path d={BELOW} /></clipPath>
            <clipPath id="sp-medal"><circle cx={CX} cy={CY} r={R + 1.5} /></clipPath>
            <clipPath id="sp-outside"><path d={RING} clipRule="evenodd" /></clipPath>
            <radialGradient id="sp-feather">
              <stop offset="0.8" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sp-soft">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.12" stopColor="#fff" />
              <stop offset="0.88" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="sp-glint">
              <stop offset="0" stopColor="#fff6d0" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff6d0" stopOpacity="0.75" />
              <stop offset="1" stopColor="#fff6d0" stopOpacity="0" />
            </linearGradient>
            <mask id="sp-m-cow"><circle className="sp-iris" cx={TILAK[0]} cy={TILAK[1]} r="0" fill="url(#sp-feather)" /></mask>
            <mask id="sp-m-ring"><path className="sp-arc" d={ARC} fill="none" stroke="#fff" strokeWidth="140" strokeLinecap="round" /></mask>
            <mask id="sp-m-rib"><rect className="sp-unfurl" x="380" y="300" width="0" height="330" fill="url(#sp-soft)" /></mask>
            {/* luminance mask: the glint catches the cream and gold, barely touches the green */}
            <mask id="sp-m-logo"><image {...LOGO} /></mask>
          </defs>
          <g className="sp-rib" mask="url(#sp-m-rib)">
            <image {...LOGO} clipPath="url(#sp-below)" />
          </g>
          <g className="sp-ring" mask="url(#sp-m-ring)" opacity="0">
            <g clipPath="url(#sp-above)"><image {...LOGO} clipPath="url(#sp-outside)" /></g>
          </g>
          <g className="sp-cow" mask="url(#sp-m-cow)" transform={`translate(${CX} ${CY}) scale(0.94) translate(${-CX} ${-CY})`}>
            <g clipPath="url(#sp-above)"><image {...LOGO} clipPath="url(#sp-medal)" /></g>
          </g>
          <g mask="url(#sp-m-logo)">
            <rect className="sp-sheen" x="-300" y="0" width="240" height="615" fill="url(#sp-glint)" transform="skewX(-18)" />
          </g>
        </svg>
      </div>
      <button type="button" className="splash-skip" onClick={() => exitRef.current?.()}>Skip intro</button>
      <svg className="splash-edge" viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,0 H1440 V40 C1200,100 960,90 720,50 C480,10 240,110 0,60 Z" />
      </svg>
    </div>
  );
}
