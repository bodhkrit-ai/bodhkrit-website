import { Fragment, useState } from 'react'

const cx = (...parts) => parts.filter(Boolean).join(' ')

/** 655 -> "10:55" */
export const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function Chip({ accent, onClick, children }) {
  const Tag = onClick ? 'button' : 'span'
  return <Tag className={cx('chip', accent && 'chip-accent')} onClick={onClick}>{children}</Tag>
}

/**
 * Video frame with one bounding box.
 * src: frame image URL (optional; a hatched placeholder shows without it)
 * box: [left, top, width, height] in percent of the frame
 */
export function FrameViewer({ src, box, label, time, empty }) {
  return (
    <div className="viewer">
      {empty ? (
        <div className="viewer-empty">{empty}</div>
      ) : (
        <>
          {src && <img src={src} alt={`Frame at ${fmtTime(time)}`} />}
          {box && (
            <div className={box[0] > 60 ? 'bbox bbox-r' : 'bbox'} style={{ left: `${box[0]}%`, top: `${box[1]}%`, width: `${box[2]}%`, height: `${box[3]}%` }}>
              <span>{label}</span>
            </div>
          )}
          <div className="viewer-time">{fmtTime(time)}</div>
        </>
      )}
    </div>
  )
}

/** marks: {id, t}[]; selected: id of the active mark */
export function Timeline({ duration, marks, selected, onSelect }) {
  return (
    <div>
      <div className="timeline" role="group" aria-label="Appearances in video">
        {marks.map((m) => (
          <button
            key={m.id}
            style={{ left: `${(m.t / duration) * 100}%` }}
            aria-pressed={selected === m.id}
            aria-label={`Appearance at ${fmtTime(m.t)}`}
            title={fmtTime(m.t)}
            onClick={() => onSelect(m.id)}
          />
        ))}
      </div>
      <div className="timeline-ends"><span>00:00</span><span>{fmtTime(duration)}</span></div>
    </div>
  )
}

/** steps: string[]; done: how many steps have finished */
export function Stages({ steps, done }) {
  return (
    <div className="stages">
      {steps.map((s, i) => <span key={s} className={i < done ? 'done' : i === done ? 'now' : ''}>{s}</span>)}
    </div>
  )
}

export function Dropzone({ onFiles, accept = 'video/*', children }) {
  const [over, setOver] = useState(false)
  const take = (list) => { const files = [...list]; if (files.length) onFiles(files) }
  return (
    <label
      className={cx('drop', over && 'over')}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}
    >
      <input type="file" accept={accept} multiple onChange={(e) => { take(e.target.files); e.target.value = '' }} />
      {children}
    </label>
  )
}

/** nodes: {id, parent, syn?}[]; counts: {id: number}; onPick(id) */
export function Tree({ nodes, counts = {}, onPick, parent = null, depth = 0 }) {
  return nodes.filter((n) => n.parent === parent).map((n) => (
    <Fragment key={n.id}>
      <button className="tree-row" style={{ paddingLeft: 14 + depth * 22 }} onClick={() => onPick(n.id)}>
        {depth > 0 && <span className="branch">└</span>}
        <span>{n.id}</span>
        {n.syn && <span className="muted" style={{ fontSize: 13 }}>also: {n.syn.join(', ')}</span>}
        <span className="count">{counts[n.id] ?? 0}</span>
      </button>
      <Tree nodes={nodes} counts={counts} onPick={onPick} parent={n.id} depth={depth + 1} />
    </Fragment>
  ))
}

/** One row of the pipeline diagram */
export function Lane({ title, note, steps }) {
  return (
    <div className="lane">
      <div className="lane-title">
        <h3>{title}</h3>
        <div className="eyebrow" style={{ marginTop: 8 }}>{note}</div>
      </div>
      <div className="lane-steps">
        {steps.map((s, i) => (
          <Fragment key={s}>
            {i > 0 && <span className="lane-arrow">→</span>}
            <span className="lane-step">{s}</span>
          </Fragment>
        ))}
      </div>
    </div>
  )
}
