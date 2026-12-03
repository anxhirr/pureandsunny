import type { SVGProps } from 'react'

/** A single dandelion seed (pappus) — the motif taken from the logo. */
export function Seed(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 40 64" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden {...props}>
      <path d="M20 22 C20 36 21 48 20 62" strokeWidth="1.1" />
      <ellipse cx="20" cy="62" rx="1.6" ry="2.2" fill="currentColor" stroke="none" />
      {Array.from({ length: 13 }, (_, i) => {
        const a = (-160 + i * (140 / 12)) * (Math.PI / 180)
        const len = 15 + (i % 3) * 2.5
        // Rounded so server (JSC) and browser (V8) trig results serialise identically.
        const x = Math.round((20 + Math.cos(a) * len) * 100) / 100
        const y = Math.round((22 + Math.sin(a) * len) * 100) / 100
        return (
          <g key={i} strokeWidth="0.7" opacity={0.85}>
            <path d={`M20 22 L${x} ${y}`} />
            <circle cx={x} cy={y} r="0.9" fill="currentColor" stroke="none" />
          </g>
        )
      })}
    </svg>
  )
}

type SeedSpec = { left: string; top: string; size: number; dur: number; delay: number; dx: number; dy: number; rot: number; opacity: number }

// Deterministic positions so SSR and client markup match.
const SEEDS: SeedSpec[] = [
  { left: '8%', top: '78%', size: 26, dur: 19, delay: -3, dx: 260, dy: -420, rot: 50, opacity: 0.55 },
  { left: '22%', top: '88%', size: 18, dur: 23, delay: -11, dx: 320, dy: -500, rot: -30, opacity: 0.45 },
  { left: '38%', top: '70%', size: 30, dur: 17, delay: -6, dx: 220, dy: -380, rot: 70, opacity: 0.6 },
  { left: '55%', top: '92%', size: 20, dur: 25, delay: -15, dx: 280, dy: -520, rot: 25, opacity: 0.4 },
  { left: '68%', top: '76%', size: 24, dur: 21, delay: -1, dx: 200, dy: -440, rot: -55, opacity: 0.5 },
  { left: '82%', top: '86%', size: 16, dur: 27, delay: -9, dx: 160, dy: -480, rot: 35, opacity: 0.35 },
  { left: '14%', top: '40%', size: 14, dur: 24, delay: -18, dx: 300, dy: -260, rot: 40, opacity: 0.3 },
  { left: '74%', top: '38%', size: 18, dur: 22, delay: -13, dx: 180, dy: -300, rot: -20, opacity: 0.35 },
]

/** Seeds drifting upward and to the right, as if blown off the logo's dandelions. */
export function SeedField({ className, count = SEEDS.length }: { className?: string; count?: number }) {
  return (
    <div className={className} aria-hidden>
      {SEEDS.slice(0, count).map((s, i) => (
        <span
          key={i}
          className="seed pointer-events-none absolute text-ink-mute"
          style={
            {
              left: s.left,
              top: s.top,
              width: s.size,
              '--dur': `${s.dur}s`,
              '--delay': `${s.delay}s`,
              '--dx': `${s.dx}px`,
              '--dy': `${s.dy}px`,
              '--rot': `${s.rot}deg`,
              '--seed-opacity': s.opacity,
            } as React.CSSProperties
          }
        >
          <Seed className="w-full" />
        </span>
      ))}
    </div>
  )
}
