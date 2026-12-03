import { useState } from 'react'
import { formatLek } from '#/lib/format'

type Day = { day: string; revenue: number; n: number }
const MONTHS = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'kor', 'gus', 'sht', 'tet', 'nën', 'dhj']
const label = (d: string) => {
  const [, m, day] = d.split('-')
  return `${Number(day)} ${MONTHS[Number(m) - 1]}`
}

/** Single-series daily revenue bars (30 days) with a per-bar hover tooltip and a table fallback. */
export function RevenueChart({ data }: { data: Day[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...data.map((d) => d.revenue))
  const W = 600
  const H = 160
  const step = W / data.length
  const bw = step - 2 // 2px surface gap between bars
  const h = hover != null ? data[hover] : null
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label="Të ardhurat ditore për 30 ditët e fundit">
        {[0.5, 1].map((t) => (
          <line key={t} x1={0} x2={W} y1={H - H * t} y2={H - H * t} stroke="var(--line)" strokeWidth={1} />
        ))}
        <line x1={0} x2={W} y1={H} y2={H} stroke="var(--ink-mute)" strokeOpacity={0.4} strokeWidth={1} />
        {data.map((d, i) => {
          const bh = d.revenue > 0 ? Math.max(3, (d.revenue / max) * (H - 8)) : 0
          const x = i * step + 1
          const r = Math.min(4, bw / 2, bh)
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {/* Hit target taller and wider than the mark */}
              <rect x={i * step} y={0} width={step} height={H} fill="transparent" />
              {bh > 0 && (
                <path
                  d={`M${x},${H} V${H - bh + r} Q${x},${H - bh} ${x + r},${H - bh} H${x + bw - r} Q${x + bw},${H - bh} ${x + bw},${H - bh + r} V${H} Z`}
                  fill="#a85d79"
                  opacity={hover == null || hover === i ? 1 : 0.45}
                />
              )}
            </g>
          )
        })}
        {[0, Math.floor(data.length / 2), data.length - 1].map((i) =>
          data[i] ? (
            <text key={i} x={i * step + step / 2} y={H + 14} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} fontSize={10} fill="var(--ink-mute)">
              {label(data[i]!.day)}
            </text>
          ) : null,
        )}
      </svg>
      {h && hover != null && (
        <div
          className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs whitespace-nowrap shadow-sm"
          style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}
        >
          <p className="font-semibold">{label(h.day)}</p>
          <p className="text-ink-soft">
            {formatLek(h.revenue)} · {h.n} porosi
          </p>
        </div>
      )}
      <details className="mt-2 text-xs text-ink-soft">
        <summary className="cursor-pointer">Shiko si tabelë</summary>
        <table className="mt-2 w-full">
          <tbody>
            {data
              .filter((d) => d.n > 0)
              .map((d) => (
                <tr key={d.day} className="border-t border-line">
                  <td className="py-1">{label(d.day)}</td>
                  <td className="py-1 text-right">{d.n} porosi</td>
                  <td className="py-1 text-right tabular-nums">{formatLek(d.revenue)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
