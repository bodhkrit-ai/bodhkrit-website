import { useMemo, useState } from 'react'
import { Button, Cell, Cells, CodeBlock, Eyebrow, Frame, Segmented, Stat, Status, Table, Tabs, Ticker, useTheme } from './ui/index.jsx'
import { Chip, FrameViewer, Lane, Timeline, fmtTime } from './ui/video.jsx'
import { GraphLegend, MatchPath, OntologyGraph } from './ui/graph.jsx'
import { ancestors, initialVideos, ontology, stages } from './data.js'
import { graphSearch, tracksByClass } from './graph.js'
import { frames } from './frames.js'
import logo from './assets/logo.png'

// ── Edit these ──────────────────────────────────────────────────────────────
const PRODUCT = 'Bodhkrit AI'
const CONTACT_EMAIL = 'devbox8434@gmail.com' // where "Request early access" sends people
// ────────────────────────────────────────────────────────────────────────────

const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${PRODUCT}: early access`)}`
const MODES = ['Ontology', 'Exact label']
const EXAMPLES = ['red car', 'white truck', 'person', 'package', 'vehicle']
const VIDEOS = initialVideos.filter((v) => v.stage === stages.length)

function SectionHead({ eyebrow, title, children }) {
  return (
    <div className="head">
      <Eyebrow accent>{eyebrow}</Eyebrow>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  )
}

function ScanVisual() {
  return (
    <div aria-hidden="true">
      <div className="scan-query"><span>query</span><b>“red car”</b><span>→ car › sedan</span></div>
      <div className="scan">
        <img className="scene" src={frames.courier} alt="" />
        <div className="bbox other" style={{ left: '75.6%', top: '22.3%', width: '7.4%', height: '34.4%' }}><span>person</span></div>
        <div className="bbox" style={{ left: '29.3%', top: '21.5%', width: '45.6%', height: '48%' }}><span>sedan · red</span></div>
        <div className="scan-line" />
      </div>
      <div className="scan-foot"><span>Illustrative frame</span><span>timestamp · frame · box</span></div>
    </div>
  )
}

function SearchDemo({ videoId, setVideoId, query, setQuery, mode, setMode }) {
  const [draft, setDraft] = useState(query)
  const [picked, setPicked] = useState(null)

  const video = VIDEOS.find((v) => v.id === videoId)
  const result = useMemo(() => graphSearch(query, videoId, mode), [query, videoId, mode])
  const hit = result.hits.find((h) => h.id === picked) ?? result.hits[0] // default: most recent
  const run = (q) => { setDraft(q); setQuery(q); setPicked(null) }
  const expanded = result.labels.filter((l) => l !== result.cls)
  const pathSteps = hit && [
    `Detection ${fmtTime(hit.t)}`, 'OF', `Track ${hit.track}`, 'INSTANCE_OF',
    ...hit.path.flatMap((c, i) => (i === 0 ? [c] : ['SUBCLASS_OF', c])),
  ]

  return (
    <>
      <div className="demo-bar">
        <form className="searchbar" onSubmit={(e) => { e.preventDefault(); run(draft) }}>
          <select className="select" aria-label="Video" value={videoId} onChange={(e) => { setVideoId(e.target.value); setPicked(null) }}>
            {VIDEOS.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <input className="input" aria-label="Search query" placeholder='Describe an object, e.g. "red car"' value={draft} onChange={(e) => setDraft(e.target.value)} />
          <Segmented options={MODES} value={mode} onChange={(m) => { setMode(m); setPicked(null) }} label="Match mode" />
          <Button type="submit">Search</Button>
        </form>
        <div className="row">
          <span className="eyebrow">Try</span>
          {EXAMPLES.map((q) => <Chip key={q} onClick={() => run(q)}>{q}</Chip>)}
        </div>
        <div className="row">
          <span className="eyebrow">Resolved in graph</span>
          {result.cls ? (
            <>
              <Chip accent>Class <b>{result.cls}</b></Chip>
              {result.color && <Chip accent>Color <b>{result.color}</b></Chip>}
              {ancestors(result.cls).length > 0 && <Chip>subclass of <b>{ancestors(result.cls).join(' › ')}</b></Chip>}
              {expanded.length > 0 && <Chip>traversal reaches <b>{expanded.join(', ')}</b></Chip>}
            </>
          ) : (
            <Chip>no Class node matches “{query}”</Chip>
          )}
        </div>
      </div>

      <Cells cols={2}>
        <Cell>
          <FrameViewer
            src={hit && frames[hit.frame]}
            box={hit?.box}
            label={hit && `${hit.label} · ${hit.track}`}
            time={hit?.t ?? 0}
            empty={!hit && (mode === 'Exact label' && result.cls
              ? 'No object carries this exact label. Switch to Ontology to include its subclasses.'
              : 'No match in this video.')}
          />
          <Timeline duration={video.duration} marks={result.hits} selected={hit?.id} onSelect={setPicked} />
        </Cell>
        <Cell style={{ padding: 0 }}>
          {hit ? (
            <>
              <Cells cols={2} tight>
                <Cell><Stat label={hit === result.hits[0] ? 'Most recent match' : 'Earlier match'} value={fmtTime(hit.t)} delta={`of ${fmtTime(video.duration)}`} /></Cell>
                <Cell><Stat label="Similarity" value={hit.score.toFixed(2)} delta={`track ${hit.track}`} /></Cell>
              </Cells>
              <div style={{ padding: '14px 18px 6px' }}><Eyebrow>All appearances ({result.hits.length})</Eyebrow></div>
              <Table
                columns={[
                  { key: 't', label: 'Time', render: (r) => <span className="mono">{fmtTime(r.t)}</span> },
                  { key: 'label', label: 'Label', render: (r) => [r.color, r.label].filter(Boolean).join(' ') },
                  { key: 'score', label: 'Score', num: true, render: (r) => r.score.toFixed(2) },
                  { key: 'go', label: '', render: (r) => r.id === hit.id
                    ? <Status tone="ok">Showing</Status>
                    : <Button variant="outline" size="sm" onClick={() => setPicked(r.id)}>View</Button> },
                ]}
                rows={result.hits}
              />
            </>
          ) : (
            <div style={{ padding: 28 }} className="muted">The answer appears here: timestamp, frame and bounding box of the latest match.</div>
          )}
        </Cell>
      </Cells>

      {result.cypher && (
        <Cells cols={2}>
          <Cell style={{ padding: 0 }}>
            <div style={{ padding: '14px 18px' }}><Eyebrow>Graph query</Eyebrow></div>
            <CodeBlock>{result.cypher}</CodeBlock>
          </Cell>
          <Cell>
            <Eyebrow>Why this matched</Eyebrow>
            <div className="stack" style={{ marginTop: 14 }}>
              {hit ? (
                <>
                  <MatchPath steps={pathSteps} />
                  {result.color && <MatchPath steps={[`Track ${hit.track}`, 'HAS_COLOR', result.color]} />}
                  <p className="muted" style={{ fontSize: 14 }}>
                    {hit.path.length > 1
                      ? `The detector labelled this “${hit.label}”. The graph connects it to “${result.cls}” in ${hit.path.length - 1} hop${hit.path.length > 2 ? 's' : ''}.`
                      : `This object is a direct instance of “${result.cls}”.`}
                  </p>
                </>
              ) : (
                <p className="muted" style={{ fontSize: 14 }}>No path leads from a detection in this video to the queried class.</p>
              )}
            </div>
          </Cell>
        </Cells>
      )}
    </>
  )
}

function ConceptPreview() {
  const [tab, setTab] = useState('Search')
  const [videoId, setVideoId] = useState('v1')
  const [query, setQuery] = useState('red car')
  const [mode, setMode] = useState('Ontology')
  const result = useMemo(() => graphSearch(query, videoId, mode), [query, videoId, mode])
  const tracks = useMemo(() => tracksByClass(videoId), [videoId])

  return (
    <div className="demo">
      <div className="demo-head">
        <Tabs items={['Search', 'Graph']} value={tab} onChange={setTab} label="Preview" />
        <Eyebrow>Concept preview · sample data · illustrative frames</Eyebrow>
      </div>
      {tab === 'Search' ? (
        <SearchDemo videoId={videoId} setVideoId={setVideoId} query={query} setQuery={setQuery} mode={mode} setMode={setMode} />
      ) : (
        <div className="demo-pad">
          <p className="muted" style={{ fontSize: 15 }}>
            Highlighted: what the query “{query}” reaches. Squares are tracked objects. Click a class to search it.
          </p>
          <OntologyGraph
            classes={ontology} tracks={tracks} root={result.cls}
            matchedClasses={result.matchedClasses} matchedTracks={result.matchedTracks}
            onPick={(id) => { setQuery(id); setTab('Search') }}
          />
          <GraphLegend />
        </div>
      )}
    </div>
  )
}

const ROADMAP = [
  { phase: 'Phase 1', title: 'Design and prototype', body: 'Product design, graph schema and this interactive preview.', status: 'In progress', tone: 'ok', now: true },
  { phase: 'Phase 2', title: 'Ingestion pipeline', body: 'Frames, detection, embeddings and tracking written into the graph.', status: 'Planned' },
  { phase: 'Phase 3', title: 'Frigate integration', body: 'Search recordings and tracked objects from an existing Frigate setup.', status: 'Planned' },
  { phase: 'Phase 4', title: 'Private beta', body: 'Early users, feedback and a custom ontology editor.', status: 'Planned' },
]

export default function App() {
  const [theme, toggleTheme] = useTheme()

  return (
    <div className="page">
      <div className="announce"><b>Coming soon.</b> {PRODUCT} is in development.</div>
      <header className="topbar">
        <a className="brand" href="#top" aria-label={PRODUCT}><img className="brand-logo" src={logo} alt="" /><span>Bodhkrit <span className="accent">AI</span></span></a>
        <nav className="nav" aria-label="Main">
          <a href="#how">How it works</a>
          <a href="#preview">Preview</a>
          <a href="#architecture">Architecture</a>
          <a href="#roadmap">Roadmap</a>
        </nav>
        <Button variant="outline" size="sm" onClick={toggleTheme}>{theme === 'light' ? 'Dark' : 'Light'}</Button>
        <Button size="sm" as="a" href={MAILTO}>Get early access</Button>
      </header>

      <main id="top">
        <Frame>
          <div className="hero">
            <div className="stack" style={{ gap: 22 }}>
              <span className="pill">Coming soon</span>
              <h1>Ask your video <em>when it last saw</em> anything.</h1>
              <p className="lede">
                <b>Type “red car”. Get the moment it last appeared:</b> the timestamp, the frame and the box around it. Built on a knowledge graph, so it understands that a sedan is a car.
              </p>
              <div className="row">
                <Button as="a" href={MAILTO}>Request early access</Button>
                <Button variant="outline" as="a" href="#preview">Try the concept</Button>
              </div>
              <span className="textlink" style={{ textDecoration: 'none' }}>Designed to run on top of Frigate</span>
            </div>
            <ScanVisual />
          </div>
        </Frame>

        <Ticker words={['INGEST', 'DETECT', 'LINK', 'ASK']} />

        <Frame flush>
          <SectionHead eyebrow="The problem" title="Cameras record everything. Finding one thing is still manual.">
            Detectors tag footage with a fixed list of labels. People search in their own words, and the two rarely line up.
          </SectionHead>
          <Cells cols={3}>
            {[
              ['Labels are rigid', 'A detector that says “sedan” never answers a search for “car” or “vehicle”.'],
              ['Footage is long', 'Scrubbing hours of recordings to find one appearance does not scale.'],
              ['Answers are vague', 'A list of clips is not an answer. A timestamp, a frame and a box is.'],
            ].map(([title, body], i) => (
              <Cell key={title} className="num-cell">
                <Eyebrow>0{i + 1}</Eyebrow>
                <h3>{title}</h3>
                <p className="muted">{body}</p>
              </Cell>
            ))}
          </Cells>
        </Frame>

        <Frame flush id="how">
          <SectionHead eyebrow="How it works" title="Ingest once. Ask as often as you like.">
            Each video is processed a single time into a graph. Every search after that is a fast walk through it.
          </SectionHead>
          <Cells cols={3}>
            {[
              ['Step 01', 'Ingest the video', 'Frames are extracted, objects detected, embedded and tracked across time.'],
              ['Step 02', 'Link to the ontology', 'Each tracked object is attached to its class in a graph of concepts and attributes.'],
              ['Step 03', 'Ask in plain words', 'The query resolves to a concept, the graph is traversed, and the latest match comes back.'],
            ].map(([step, title, body]) => (
              <Cell key={step} className="num-cell">
                <Eyebrow accent>{step}</Eyebrow>
                <h3>{title}</h3>
                <p className="muted">{body}</p>
              </Cell>
            ))}
          </Cells>
        </Frame>

        <Frame flush id="preview">
          <SectionHead eyebrow="Concept preview" title="See the idea working">
            An interactive prototype on sample data. Search “red car” in Ontology mode, then switch to Exact label to see what a label-only search misses.
          </SectionHead>
          <ConceptPreview />
        </Frame>

        <Frame id="architecture">
          <div className="stack" style={{ gap: 26 }}>
            <div>
              <Eyebrow accent>Architecture</Eyebrow>
              <h2 style={{ marginTop: 14 }}>Two lanes, one graph</h2>
            </div>
            <div>
              <Lane title="Ingestion" note="Once per video" steps={['Upload or Frigate clip', 'Extract frames', 'Detect objects', 'Embed crops', 'Track', 'Link to ontology', 'Write graph']} />
              <div className="joint"><i /><span>writes nodes + edges</span><i /></div>
              <div className="store">
                <div className="store-head"><b>graph database</b><span>ontology + everything seen, in one graph</span></div>
                <div className="schema" style={{ padding: '16px 18px' }}>
                  <span>(Class)─<b>SUBCLASS_OF</b>→(Class) <span className="muted">· the ontology</span></span>
                  <span>(Track)─<b>INSTANCE_OF</b>→(Class) <span className="muted">· what an object is</span></span>
                  <span>(Track)─<b>HAS_COLOR</b>→(Color) <span className="muted">· attributes</span></span>
                  <span>(Track)─<b>SEEN_IN</b>→(Video) <span className="muted">· where it appeared</span></span>
                  <span>(Detection)─<b>OF</b>→(Track) <span className="muted">· timestamp, box, embedding</span></span>
                </div>
              </div>
              <div className="joint"><i /><span>traverses</span><i /></div>
              <Lane title="Query" note="Every search" steps={['Text query', 'Resolve to a concept', 'Traverse subclasses', 'Filter by video + attributes', 'Rank by embedding', 'Latest match']} />
            </div>
          </div>
        </Frame>

        <Frame flush id="roadmap">
          <SectionHead eyebrow="Roadmap" title="Where this is today">
            The product is not released. This page shows the design and a working concept; the pipeline behind it is next.
          </SectionHead>
          <Cells cols={4}>
            {ROADMAP.map((r) => (
              <Cell key={r.phase} className={`num-cell phase${r.now ? ' phase-now' : ''}`}>
                <Eyebrow accent={r.now}>{r.phase}</Eyebrow>
                <h3>{r.title}</h3>
                <p className="muted" style={{ fontSize: 15 }}>{r.body}</p>
                <Status tone={r.tone}>{r.status}</Status>
              </Cell>
            ))}
          </Cells>
        </Frame>

        <section className="band">
          <span className="eyebrow" style={{ color: 'inherit', opacity: 0.6 }}>Coming soon</span>
          <h2>Be first to search your footage by meaning.</h2>
          <p>Early access opens with the private beta. Get in touch to follow along or to talk about the project.</p>
          <Button className="btn-light btn-lg" as="a" href={MAILTO}>Request early access</Button>
        </section>
      </main>

      <footer className="footer spread">
        <span>© {new Date().getFullYear()} {PRODUCT}</span>
        <span>In development · preview uses sample data and illustrative frames</span>
      </footer>
    </div>
  )
}
