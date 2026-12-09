// In-memory property graph + traversal search.
// This mirrors what the graph database would hold, so the UI can run without a backend.
// Swap `graphSearch` for a call to your API (which runs the Cypher shown in `toCypher`).
//
// Schema
//   (:Class {name, syn})   -[:SUBCLASS_OF]-> (:Class)        the ontology
//   (:Track {name})        -[:INSTANCE_OF]-> (:Class)        what a tracked object is
//   (:Track)               -[:HAS_COLOR]->   (:Color {name}) attributes
//   (:Track)               -[:SEEN_IN]->     (:Video {id})   where it appeared
//   (:Detection {ts, bbox, score, embedding}) -[:OF]-> (:Track)   one sighting in one frame

import { colors, detections, initialVideos, ontology, parseQuery } from './data.js'

export const nodes = []
export const edges = []
const add = (id, type, props = {}) => nodes.push({ id, type, ...props })
const link = (from, rel, to) => edges.push({ from, rel, to })

ontology.forEach((c) => add(`class:${c.id}`, 'Class', { name: c.id, syn: c.syn ?? [] }))
ontology.forEach((c) => c.parent && link(`class:${c.id}`, 'SUBCLASS_OF', `class:${c.parent}`))
colors.forEach((c) => add(`color:${c}`, 'Color', { name: c }))
initialVideos.forEach((v) => add(`video:${v.id}`, 'Video', { name: v.name }))
detections.forEach((d) => {
  const track = `track:${d.video}:${d.track}`
  if (!nodes.some((n) => n.id === track)) {
    add(track, 'Track', { name: d.track })
    link(track, 'INSTANCE_OF', `class:${d.label}`)
    link(track, 'SEEN_IN', `video:${d.video}`)
    if (d.color) link(track, 'HAS_COLOR', `color:${d.color}`)
  }
  add(`det:${d.id}`, 'Detection', { ts: d.t, raw: d })
  link(`det:${d.id}`, 'OF', track)
})

const byId = Object.fromEntries(nodes.map((n) => [n.id, n]))
const out = (id, rel) => edges.filter((e) => e.from === id && e.rel === rel).map((e) => e.to)
const into = (id, rel) => edges.filter((e) => e.to === id && e.rel === rel).map((e) => e.from)

export const graphStats = {
  nodes: Object.entries(nodes.reduce((m, n) => ({ ...m, [n.type]: (m[n.type] ?? 0) + 1 }), {})),
  edges: Object.entries(edges.reduce((m, e) => ({ ...m, [e.rel]: (m[e.rel] ?? 0) + 1 }), {})),
}

/** The Cypher the backend would run for this search (Neo4j-style). */
export function toCypher({ cls, color, videoId, mode }) {
  return [
    mode === 'Ontology'
      ? `MATCH (c:Class {name: '${cls}'})<-[:SUBCLASS_OF*0..]-(sub:Class)`
      : `MATCH (sub:Class {name: '${cls}'})`,
    `MATCH (d:Detection)-[:OF]->(t:Track)-[:INSTANCE_OF]->(sub)`,
    `MATCH (t)-[:SEEN_IN]->(:Video {id: '${videoId}'})`,
    color && `MATCH (t)-[:HAS_COLOR]->(:Color {name: '${color}'})`,
    `RETURN d.ts, d.bbox, t.id, sub.name`,
    `ORDER BY d.ts DESC`,
    `LIMIT 1`,
  ].filter(Boolean).join('\n')
}

/**
 * Search by walking the graph:
 * 1. resolve the query to a Class node
 * 2. follow SUBCLASS_OF backwards to collect every subclass (Ontology mode)
 * 3. follow INSTANCE_OF backwards to tracks, keep those SEEN_IN the video with the right color
 * 4. follow OF backwards to detections, newest first
 * Each hit carries `path`: the class chain that connects it to the query, e.g. ['sedan', 'car'].
 */
export function graphSearch(query, videoId, mode) {
  const { cls, color } = parseQuery(query)
  if (!cls) return { cls, color, labels: [], hits: [], cypher: null, matchedClasses: [], matchedTracks: [] }

  const root = `class:${cls}`
  const paths = { [root]: [cls] }
  if (mode === 'Ontology') {
    const queue = [root]
    while (queue.length) {
      const current = queue.shift()
      for (const sub of into(current, 'SUBCLASS_OF')) {
        paths[sub] = [byId[sub].name, ...paths[current]]
        queue.push(sub)
      }
    }
  }

  const hits = []
  for (const classId of Object.keys(paths)) {
    for (const track of into(classId, 'INSTANCE_OF')) {
      if (!out(track, 'SEEN_IN').includes(`video:${videoId}`)) continue
      if (color && !out(track, 'HAS_COLOR').includes(`color:${color}`)) continue
      for (const det of into(track, 'OF')) hits.push({ ...byId[det].raw, path: paths[classId] })
    }
  }
  hits.sort((a, b) => b.t - a.t)

  return {
    cls,
    color,
    labels: Object.keys(paths).map((id) => byId[id].name),
    hits,
    cypher: toCypher({ cls, color, videoId, mode }),
    matchedClasses: Object.keys(paths).map((id) => byId[id].name),
    matchedTracks: hits.map((h) => h.track),
  }
}

/** Tracks per class for one video, for drawing instance nodes on the graph. */
export function tracksByClass(videoId) {
  const map = {}
  for (const d of detections) if (d.video === videoId && !(map[d.label] ??= []).includes(d.track)) map[d.label].push(d.track)
  return map
}
