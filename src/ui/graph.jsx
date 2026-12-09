import { Fragment } from 'react'
import { Chip } from './video.jsx'

const COL = 190, ROW = 40, W = 124, H = 26, PAD = 18

// Tidy tree: leaves take one row each, parents sit midway between their children.
function layout(classes) {
  const pos = {}
  let row = 0
  const place = (id, depth) => {
    const kids = classes.filter((c) => c.parent === id)
    const y = kids.length ? (() => { const ys = kids.map((k) => place(k.id, depth + 1)); return (ys[0] + ys[ys.length - 1]) / 2 })() : row++
    pos[id] = { x: PAD + depth * COL, y: PAD + y * ROW }
    return y
  }
  classes.filter((c) => c.parent === null).forEach((r) => place(r.id, 0))
  const depth = Math.max(...Object.values(pos).map((p) => p.x))
  return { pos, width: depth + W + 70 + PAD, height: PAD * 2 + row * ROW - (ROW - H) }
}

/**
 * Ontology drawn as a graph: Class nodes joined by SUBCLASS_OF, with tracked objects
 * (INSTANCE_OF) as small squares beside their class.
 * classes: {id, parent}[]; tracks: {classId: trackName[]}
 * root: queried class; matchedClasses / matchedTracks: what the current search touched
 */
export function OntologyGraph({ classes, tracks = {}, root, matchedClasses = [], matchedTracks = [], onPick }) {
  const { pos, width, height } = layout(classes)
  const hitClass = new Set(matchedClasses)
  const hitTrack = new Set(matchedTracks)
  return (
    <div className="og-wrap">
      <svg className="og" viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Ontology graph">
        {classes.filter((c) => c.parent).map((c) => {
          const a = pos[c.parent], b = pos[c.id], mid = a.x + W + (COL - W) / 2
          const hit = hitClass.has(c.id) && hitClass.has(c.parent)
          return <path key={c.id} className={`og-edge${hit ? ' hit' : ''}`} d={`M${a.x + W},${a.y + H / 2} H${mid} V${b.y + H / 2} H${b.x}`} />
        })}
        {classes.map((c) => {
          const p = pos[c.id]
          const state = c.id === root ? ' root' : hitClass.has(c.id) ? ' hit' : ''
          return (
            <Fragment key={c.id}>
              <g
                className={`og-node${state}`} role="button" tabIndex={0} aria-label={`Search ${c.id}`}
                onClick={() => onPick?.(c.id)} onKeyDown={(e) => e.key === 'Enter' && onPick?.(c.id)}
              >
                <rect x={p.x} y={p.y} width={W} height={H} rx="3" />
                <text x={p.x + 10} y={p.y + 17}>{c.id}</text>
              </g>
              {(tracks[c.id] ?? []).map((t, i) => {
                const hit = hitTrack.has(t) && hitClass.has(c.id)
                const x = p.x + W + 10 + i * 18
                return (
                  <Fragment key={t}>
                    {i === 0 && <line className={`og-link${hit ? ' hit' : ''}`} x1={p.x + W} y1={p.y + H / 2} x2={x} y2={p.y + H / 2} />}
                    <rect className={`og-track${hit ? ' hit' : ''}`} x={x} y={p.y + H / 2 - 6} width="12" height="12"><title>{`Track ${t}`}</title></rect>
                  </Fragment>
                )
              })}
            </Fragment>
          )
        })}
      </svg>
    </div>
  )
}

export function GraphLegend() {
  return (
    <div className="legend">
      <span><i className="root" />queried class</span>
      <span><i className="hit" />reached by SUBCLASS_OF</span>
      <span><i />other class</span>
      <span><i className="track" />tracked object (INSTANCE_OF)</span>
    </div>
  )
}

/** steps: alternating node labels and relationship names, e.g. ['Detection 10:55', 'OF', 'Track T-036', ...] */
export function MatchPath({ steps }) {
  return (
    <div className="path">
      {steps.map((s, i) => i % 2 === 0
        ? <Chip key={i} accent={i === steps.length - 1}><b>{s}</b></Chip>
        : <span key={i} className="path-rel">─{s}→</span>)}
    </div>
  )
}
