import Button from '../../components/Button.jsx'
import { axisTicks, formatCompact, formatRupiah } from '../../lib/transactions.js'

// points: [{ key, short, long, value }]. A null value is a period that has not happened yet.
function LineChart({ points, activeKey, onSelect, tone, dense }) {
  const ticks = axisTicks(points.map((p) => p.value ?? 0))
  const low = ticks[0]
  const span = ticks.at(-1) - low
  // Positions in percent. Each point sits in the middle of its column.
  const x = (i) => ((i + 0.5) / points.length) * 100
  const y = (value) => 100 - ((value - low) / span) * 100
  const drawn = points.flatMap((p, i) => (p.value === null ? [] : [{ ...p, x: x(i), y: y(p.value) }]))
  const line = drawn.map((p) => `${p.x},${p.y}`).join(' ')

  return (
    <div className={`linechart ${tone}${dense ? ' dense' : ''}`}>
      <div className="scale" aria-hidden="true">
        {ticks.map((t) => <span key={t} style={{ top: `${y(t)}%` }}>{formatCompact(t)}</span>)}
      </div>
      <div className="plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {ticks.map((t) => <line key={t} className={t === 0 ? 'zero' : undefined} x1="0" x2="100" y1={y(t)} y2={y(t)} />)}
          {drawn.length > 0 && (
            <>
              <polygon points={`${drawn[0].x},${y(0)} ${line} ${drawn.at(-1).x},${y(0)}`} />
              <polyline points={line} />
            </>
          )}
        </svg>
        {drawn.map((p) => (
          <i key={p.key} className={p.key === activeKey ? 'dot active' : 'dot'} style={{ left: `${p.x}%`, top: `${p.y}%` }} />
        ))}
        <div className="hits">
          {points.map((p) => (
            <Button
              key={p.key}
              variant="hit"
              aria-pressed={p.key === activeKey}
              aria-label={`${p.long}: ${formatRupiah(p.value ?? 0)}`}
              onClick={() => onSelect(p.key)}
              onMouseEnter={() => onSelect(p.key)}
            >
              <span>{p.short}</span>
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default LineChart
