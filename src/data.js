// Sample data. graph.js loads this into a property graph and searches it.

/** Ontology: each node has one parent. Searching a node also matches everything below it. */
export const ontology = [
  { id: 'object', parent: null },
  { id: 'vehicle', parent: 'object', syn: ['vehicles'] },
  { id: 'car', parent: 'vehicle', syn: ['cars', 'automobile', 'auto'] },
  { id: 'sedan', parent: 'car' },
  { id: 'suv', parent: 'car' },
  { id: 'taxi', parent: 'car', syn: ['cab'] },
  { id: 'truck', parent: 'vehicle', syn: ['lorry'] },
  { id: 'pickup', parent: 'truck' },
  { id: 'bicycle', parent: 'vehicle', syn: ['bike'] },
  { id: 'person', parent: 'object', syn: ['people', 'human', 'man', 'woman'] },
  { id: 'delivery worker', parent: 'person', syn: ['courier'] },
  { id: 'animal', parent: 'object', syn: ['pet'] },
  { id: 'dog', parent: 'animal' },
  { id: 'cat', parent: 'animal' },
  { id: 'package', parent: 'object', syn: ['parcel', 'box'] },
]
export const colors = ['red', 'blue', 'white', 'black', 'silver', 'yellow', 'green']

export const stages = ['Frames', 'Detect', 'Embed', 'Track', 'Store']

export const initialVideos = [
  { id: 'v1', name: 'driveway-2026-12-07.mp4', source: 'Frigate · driveway', duration: 754, stage: 5 },
]

// frame = which still to show (see src/frames.js); box = [left, top, width, height] in percent of the frame.
// One track can have several detections: the red sedan is seen twice.
export const detections = [
  { id: 1, video: 'v1', t: 96, label: 'pickup', color: 'white', frame: 'truck', box: [24.6, 19, 57, 58], score: 0.9, track: 'T-004' },
  { id: 2, video: 'v1', t: 388, label: 'sedan', color: 'red', frame: 'courier', box: [29.3, 21.5, 45.6, 48], score: 0.91, track: 'T-011' },
  { id: 3, video: 'v1', t: 388, label: 'delivery worker', color: null, frame: 'courier', box: [75.6, 22.3, 7.4, 34.4], score: 0.88, track: 'T-012' },
  { id: 4, video: 'v1', t: 388, label: 'package', color: null, frame: 'courier', box: [75.9, 32.6, 4.4, 5.8], score: 0.81, track: 'T-013' },
  { id: 5, video: 'v1', t: 655, label: 'sedan', color: 'red', frame: 'sedan', box: [29.3, 21.5, 45.6, 48], score: 0.93, track: 'T-011' },
]

export const descendants = (id) => {
  const out = [id]
  for (const n of ontology) if (n.parent === id) out.push(...descendants(n.id))
  return out
}
export const ancestors = (id) => {
  const node = ontology.find((n) => n.id === id)
  return node?.parent ? [node.parent, ...ancestors(node.parent)] : []
}

/** "red car" -> { cls: 'car', color: 'red' }. Picks the longest class name or synonym found. */
export function parseQuery(query) {
  const q = ` ${query.toLowerCase().trim()} `
  const has = (term) => q.includes(` ${term} `)
  const color = colors.find(has) ?? null
  let cls = null
  let best = 0
  for (const n of ontology) {
    for (const term of [n.id, ...(n.syn ?? [])]) {
      if (has(term) && term.length > best) { cls = n.id; best = term.length }
    }
  }
  if (!cls && color) cls = 'object'
  return { cls, color }
}
