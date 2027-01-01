// A single inquiry, its follow-up rule, and the connection that runs it.
const drawings = {
  idea: (
    <>
      <g transform="rotate(-10 90 52)">
        <rect x="32" y="22" width="92" height="57" rx="7" className="sketch-back" />
        <path d="m34 25 44 32 44-32" />
      </g>
      <g className="sketch-letter">
        <rect x="45" y="29" width="94" height="58" rx="7" className="sketch-front" />
        <path d="m48 84 32-26m56 26-32-26" />
        <path d="m47 32 39 30q6 5 12 0l39-30" className="sketch-color" />
        <rect x="106" y="9" width="48" height="29" rx="12" className="sketch-badge" />
        <path d="M119 24h.1m10 0h.1m10 0h.1" strokeWidth="4" stroke="var(--cta-text)" />
      </g>
    </>
  ),
  plan: (
    <>
      <rect x="39" y="17" width="90" height="68" rx="8" className="sketch-front" />
      <path d="M39 36h90M58 11v12m51-12v12" />
      <path d="M56 49h4m11 0h4m11 0h4m11 0h4M56 60h4m11 0h4m11 0h4M56 71h4m11 0h4" strokeWidth="3" />
      <rect x="67" y="54" width="12" height="12" rx="3" className="sketch-badge" />
      <circle cx="124" cy="65" r="25" className="sketch-front" />
      <path d="M124 65l11 5" strokeWidth="3" />
      <path className="sketch-hand sketch-color" d="M124 65V48" strokeWidth="3" />
    </>
  ),
  build: (
    <>
      <rect x="29" y="15" width="111" height="68" rx="7" className="sketch-front" />
      <path d="M29 32h111M39 24h1m6 0h1m6 0h1" />
      <path className="sketch-code sketch-color" pathLength="1" d="m62 47-11 10 11 10m22-23-11 26m22-23 11 10-11 10" strokeWidth="3" />
      <g className="sketch-confirm">
        <circle cx="136" cy="69" r="21" className="sketch-badge" />
        <path d="m127 69 6 6 12-14" stroke="var(--cta-text)" strokeWidth="3" />
      </g>
    </>
  ),
  testing: (
    <>
      <rect x="36" y="13" width="90" height="74" rx="6" className="sketch-front" />
      <path d="M36 29h90M45 21h1m6 0h1m6 0h1" />
      {[42, 58, 74].map((y) => (
        <g transform={`translate(48 ${y})`} key={y}>
          <path d="M18 0h34" className="sketch-back" />
          <path className="sketch-tick sketch-color" pathLength="1" d="M0 0l4 4 6-8" strokeWidth="3" />
        </g>
      ))}
      <g className="sketch-test">
        <path d="M118 20h20m-16 0v23l-18 32q-4 9 6 9h36q10 0 6-9l-18-32V20Z" className="sketch-front" />
        <path d="M116 62h24l9 16q1 3-3 3h-36q-4 0-3-3Z" className="sketch-badge" />
        <path d="M122 74h1m7-6h1m6 8h1" stroke="var(--cta-text)" strokeWidth="3" />
      </g>
    </>
  ),
  solution: (
    <>
      <path d="M45 27h17c24 0 7 23 32 23h22M45 73h17c24 0 7-23 32-23" />
      <path className="sketch-route sketch-color" pathLength="1" d="M45 27h17c24 0 7 23 32 23h22M45 73h17c24 0 7-23 32-23" strokeWidth="3" />
      {[15, 61].map((y) => (
        <g key={y} transform={`translate(7 ${y})`}>
          <rect width="38" height="24" rx="4" className="sketch-front" />
          <path d="m2 3 17 12L36 3" />
        </g>
      ))}
      <g className="sketch-bell">
        <path d="M104 65q9-8 9-23a19 19 0 0 1 38 0q0 15 9 23Z" className="sketch-badge" />
        <path d="M125 72q7 10 14 0M132 16v5m24 3q7 5 8 15m-56-15q-7 5-8 15" className="sketch-color" strokeWidth="3" />
      </g>
    </>
  ),
};

export function FlowArt({ scene }: { scene: keyof typeof drawings }) {
  return <svg aria-hidden="true" viewBox="0 0 180 100" className="workflow-art">{drawings[scene]}</svg>;
}
