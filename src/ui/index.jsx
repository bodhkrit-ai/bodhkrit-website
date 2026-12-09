import { useEffect, useState } from 'react'

const cx = (...parts) => parts.filter(Boolean).join(' ')

/** Light/dark theme. Returns [theme, toggle]. */
export function useTheme(initial = 'light') {
  const [theme, setTheme] = useState(initial)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  return [theme, () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))]
}

/** variant: primary | outline | ghost. size: md | sm. Pass as="a" for links. */
export function Button({ variant = 'primary', size = 'md', as: Tag = 'button', className, ...props }) {
  return <Tag className={cx('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', className)} {...props} />
}

/** Small uppercase mono label that sits above headings and values. */
export function Eyebrow({ accent, className, children }) {
  return <div className={cx('eyebrow', accent && 'eyebrow-accent', className)}>{children}</div>
}

/** Page section with a dashed bottom rule and corner handles. flush removes padding. */
export function Frame({ flush, handles = true, className, children, ...props }) {
  return (
    <section className={cx('frame', flush && 'frame-flush', className)} {...props}>
      {handles && ['tl', 'tr', 'bl', 'br'].map((k) => <i key={k} className={`handle handle-${k}`} aria-hidden="true" />)}
      {children}
    </section>
  )
}

/** Hairline-ruled grid. cols sets the column count; collapses to one column on mobile. */
export function Cells({ cols = 3, tight, className, children }) {
  return (
    <div className={cx('cells', tight && 'cells-tight', className)} style={{ '--cols': cols }}>
      {children}
    </div>
  )
}
export function Cell({ className, children, ...props }) {
  return <div className={cx('cell', className)} {...props}>{children}</div>
}

/** items: string[] or {id, label}[] */
export function Tabs({ items, value, onChange, label = 'Tabs' }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((it) => {
        const id = it.id ?? it
        return (
          <button key={id} role="tab" className="tab" aria-selected={value === id} onClick={() => onChange(id)}>
            {it.label ?? it}
          </button>
        )
      })}
    </div>
  )
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} aria-pressed={value === o} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  )
}

export function Stepper({ value, onChange, min = 0, max = 100, step = 1, label = 'Value' }) {
  const clamp = (n) => Math.min(max, Math.max(min, n))
  return (
    <div className="stepper">
      <button aria-label={`Decrease ${label}`} onClick={() => onChange(clamp(value - step))}>−</button>
      <output aria-label={label}>{value}</output>
      <button aria-label={`Increase ${label}`} onClick={() => onChange(clamp(value + step))}>+</button>
    </div>
  )
}

export function Meter({ value, max, segments = 10 }) {
  const on = Math.round((value / max) * segments)
  return (
    <div className="meter" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      {Array.from({ length: segments }, (_, i) => <i key={i} className={i < on ? 'on' : ''} />)}
    </div>
  )
}

/** options: string[]; value: string[] of checked options */
export function CheckList({ options, value, onChange }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o])
  return (
    <div className="checks">
      {options.map((o) => (
        <label key={o}>
          <input type="checkbox" checked={value.includes(o)} onChange={() => toggle(o)} />
          {o}
        </label>
      ))}
    </div>
  )
}

/** trend: 'up' | 'down' colors the delta line */
export function Stat({ label, value, delta, trend }) {
  return (
    <div className="stat">
      <Eyebrow>{label}</Eyebrow>
      <div className="stat-value">{value}</div>
      {delta && <div className={cx('stat-delta', trend)}>{delta}</div>}
    </div>
  )
}

/** data: {label, value}[]. Single-series horizontal bars with direct value labels. */
export function BarChart({ data, max, format = (v) => v }) {
  const top = max ?? Math.max(...data.map((d) => d.value))
  return (
    <div className="bars">
      {data.map((d) => (
        <div className="bar-row" key={d.label}>
          <span>{d.label}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(d.value / top) * 100}%` }} />
          </div>
          <span className="bar-val">{format(d.value)}</span>
        </div>
      ))}
    </div>
  )
}

/** columns: {key, label, num?, render?}[]; rows: object[] */
export function Table({ columns, rows, rowKey = 'id' }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key} className={c.num ? 'num' : ''}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r[rowKey] ?? i}>
              {columns.map((c) => (
                <td key={c.key} className={c.num ? 'num' : ''}>{c.render ? c.render(r) : r[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** tone: ok | warn | bad | undefined */
export function Status({ tone, children }) {
  return <span className={cx('status', tone && `status-${tone}`)}>{children}</span>
}

export function CodeBlock({ children }) {
  return <pre className="code"><code>{children}</code></pre>
}

/** Product UI shell: left nav + header + body. nav: string[] */
export function Shell({ nav, current, onNavigate, header, children }) {
  return (
    <div className="shell">
      <nav className="shell-side" aria-label="Sections">
        {nav.map((n) => (
          <button key={n} aria-current={current === n ? 'page' : undefined} onClick={() => onNavigate(n)}>
            {n}
          </button>
        ))}
      </nav>
      <div>
        {header && <div className="shell-head">{header}</div>}
        <div className="shell-body">{children}</div>
      </div>
    </div>
  )
}

/** Placeholder image tile with a match score. Swap .thumb-img for a real <img>. */
export function Thumb({ label, score, rank }) {
  return (
    <div className="thumb">
      <div className="thumb-img">{label}</div>
      <div className="thumb-meta"><span>#{rank}</span><span>{score}%</span></div>
    </div>
  )
}

export function Ticker({ words }) {
  const line = Array.from({ length: 8 }, () => words.join(' · ')).join(' · ') + ' · '
  return (
    <div className="ticker" aria-hidden="true">
      <div>{line}{line}</div>
    </div>
  )
}
