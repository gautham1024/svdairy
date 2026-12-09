// Props for the About pour, coloured from the logo: milk-can sky blue, temple gold, milk cream.
// About.js depends on two points: the pitcher's spout tip is (12, 18) of its 140×130 box,
// the glass is 120×150 with its mouth centred at x 60.

export function Pitcher() {
  return (
    <svg className="pour-pitcher" viewBox="0 0 140 130" aria-hidden="true">
      <defs>
        <linearGradient id="jug-body" x1="0" x2="1">
          <stop offset="0" stopColor="#d4effa" />
          <stop offset="0.5" stopColor="#92d2eb" />
          <stop offset="1" stopColor="#4f9fc4" />
        </linearGradient>
      </defs>
      {/* rotated about the spout tip, so the stream's origin never moves while it tips */}
      <g className="pitcher-tilt" transform="rotate(-20 12 18)">
        <path d="M100 40C134 38 136 94 102 102" fill="none" stroke="#4f9fc4" strokeWidth="9" strokeLinecap="round" />
        <path d="M12 18C22 17 34 18 42 21L99 24C100 32 98 40 96 46C116 64 116 100 98 116Q94 122 86 122L52 122Q44 122 40 116C22 100 22 64 42 46C38 36 24 24 12 18Z"
              fill="url(#jug-body)" stroke="#0d3318" strokeOpacity="0.5" strokeWidth="2" strokeLinejoin="round" />
        <path d="M42 47Q69 54 96 47" fill="none" stroke="#e8a917" strokeWidth="4" strokeLinecap="round" />
        <path d="M33 70C31 84 33 98 42 108" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="70" cy="24" rx="29" ry="5" fill="#fffbf1" stroke="#e8a917" strokeWidth="3" />
      </g>
    </svg>
  );
}

const OUTLINE = 'M14 10H106L94 132Q93 140 85 140H35Q27 140 26 132Z';
const WAVE = 'M-40 30q10-5 20 0' + 't20 0'.repeat(11) + 'V160H-40Z'; // 40-unit period, so a -40px loop is seamless

export function Glass() {
  return (
    <svg className="glass" viewBox="0 0 120 150" aria-hidden="true">
      <defs>
        <clipPath id="glass-in"><path d="M17 13H103L93 128H27Z" /></clipPath>
      </defs>
      <path d={OUTLINE} fill="#fff" fillOpacity="0.08" />
      {/* .glass-level is moved by About.js: translate(0 100) = empty, translate(0 0) = full */}
      <g clipPath="url(#glass-in)">
        <g className="glass-level" transform="translate(0 100)">
          <path className="glass-wave" d={WAVE} fill="#fbf7ec" />
        </g>
      </g>
      <g className="glass-level" transform="translate(0 100)">
        <ellipse className="glass-ripple" cx="60" cy="30" rx="24" ry="4" fill="none" stroke="#fff" strokeWidth="1.5" />
        <circle className="glass-drop" cx="56" cy="28" r="2.5" fill="#fff" />
        <circle className="glass-drop" cx="61" cy="27" r="2" fill="#fff" />
        <circle className="glass-drop" cx="65" cy="28" r="1.6" fill="#fff" />
      </g>
      <path d={OUTLINE} fill="none" stroke="#fffbf1" strokeOpacity="0.85" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M27 128H93" stroke="#fffbf1" strokeOpacity="0.5" strokeWidth="2" />
      <path d="M24 20L33 118" stroke="#fff" strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
