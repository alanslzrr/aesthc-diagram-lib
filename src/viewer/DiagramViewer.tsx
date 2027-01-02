import { createCanvasTextMeasurer } from '../geometry/text'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type {
  DiagramDocument,
  EntityRef,
  Locale,
  ResolveRendererRegistry,
  Viewport,
} from '../editor-core/types'
import { resolveDocument } from '../editor-core/scene'
import { findReach, findRoute, graphSnapshot } from '../graph'
import { escapeXml, renderSvg } from '../render'
import {
  downloadArtifact,
  exportCard,
  exportDocument,
  exportStoryWebm,
  webmCapability,
} from '../export'
import type { ExportArtifact } from '../export'
import { Evidence } from './Evidence'
import { Finder } from './Finder'
import { Inspector } from './Inspector'
import { Minimap } from './Minimap'
import { Presentation } from './Presentation'
import { StoryPlayback, createMotionOwnerGuard } from './motion'
import { validateDeploymentProfile } from '../editor-core'
import { lensFacets, lensMatches, resolveView } from './views'
import type { ViewerLens } from './views'
import {
  exportQuerySvg,
  isQueryStale,
  queryEdgeIds,
  queryHighlight,
  querySummary,
  type ViewerQueryState,
} from './query'

export interface ViewerExportRequest {
  format: 'svg' | 'card' | 'webm'
  quality: 'edit' | 'publish'
  query?: import('../export').CardQueryReceipt
}
export interface DiagramViewerProps {
  document: DiagramDocument
  locale?: Locale
  className?: string
  /** Trusted per-instance custom node renderers; never loaded from the document. */
  registry?: ResolveRendererRegistry
  /** Host export UI override; no editor store is created. */
  onExportRequest?: (request: ViewerExportRequest) => void
}
const ZOOM_MIN = 0.1
const ZOOM_MAX = 4

interface Box {
  x: number
  y: number
  w: number
  h: number
}
/** Where the line between the centres of two boxes leaves the first one. */
function borderPoint(box: Box, other: Box) {
  const x = box.x + box.w / 2
  const y = box.y + box.h / 2
  const dx = other.x + other.w / 2 - x
  const dy = other.y + other.h / 2 - y
  if (!dx && !dy) return { x, y }
  const ratio = Math.min(box.w / 2 / Math.abs(dx), box.h / 2 / Math.abs(dy))
  return { x: x + dx * ratio, y: y + dy * ratio }
}
const PROXY_LABEL_HEIGHT = 18
/** A 9px monospaced ID with its padding, for relations without a label. */
const proxyLabelWidth = (id: string) => Math.max(36, id.length * 5.4 + 14)
/** Centre of a label just inside the group and clear of the outside card. */
function proxyLabelPoint(group: Box, outside: Box, width: number) {
  const grow = (box: Box, sign: 1 | -1): Box => {
    const x = sign * (width / 2 + 4)
    const y = sign * (PROXY_LABEL_HEIGHT / 2 + 4)
    return { x: box.x - x, y: box.y - y, w: box.w + 2 * x, h: box.h + 2 * y }
  }
  const card = borderPoint(outside, group)
  // A card that overlaps the group already covers the border of the group.
  const covered =
    card.x > group.x && card.x < group.x + group.w && card.y > group.y && card.y < group.y + group.h
  return covered ? borderPoint(grow(outside, 1), group) : borderPoint(grow(group, -1), outside)
}
/** Read-only semantic viewer: finder, inspector, exact route/reach highlight,
 * receipt-bound export, lenses, minimap, finite story and presentation.
 * Never mutates the document or the store. */
export function DiagramViewer({
  document,
  locale = 'en',
  className,
  registry,
  onExportRequest,
}: DiagramViewerProps) {
  const t = (en: string, es: string) => (locale === 'es' ? es : en)
  const measurer = useMemo(() => createCanvasTextMeasurer(), [])
  const [fontGeneration, setFontGeneration] = useState(0)
  useEffect(() => {
    let active = true
    if (typeof window !== 'undefined' && window.document.fonts) {
      void Promise.all([
        window.document.fonts.load('16px Geist'),
        window.document.fonts.load('16px "Geist Mono"'),
      ]).then(
        () => {
          if (active) {
            measurer?.clear?.()
            setFontGeneration((generation) => generation + 1)
          }
        },
        () => {},
      )
    }
    return () => {
      active = false
    }
  }, [measurer])
  const graph = useMemo(() => graphSnapshot(document), [document])
  const scene = useMemo(
    () =>
      resolveDocument(document, {
        quality: 'edit',
        requestId: 'viewer',
        measureText: measurer,
        skipDiagnostics: true,
        renderers: registry,
      }),
    [document, registry, measurer, fontGeneration],
  )
  const [selection, setSelection] = useState<EntityRef | null>(null)
  const [origin, setOrigin] = useState<string | null>(null)
  const [destination, setDestination] = useState<string | null>(null)
  const [direction, setDirection] = useState<'upstream' | 'downstream'>('downstream')
  const [query, setQuery] = useState<ViewerQueryState | null>(null)
  const [camera, setCamera] = useState<Viewport>({ x: 0, y: 0, zoom: 1 })
  const [viewSize, setViewSize] = useState({ width: 960, height: 420 })
  const canvasHost = useRef<HTMLDivElement>(null)
  const pan = useRef<{ pointer: number; x: number; y: number; camera: Viewport } | null>(null)
  const collapseSelect = useRef<HTMLSelectElement>(null)
  const presentTrigger = useRef<HTMLButtonElement>(null)
  const [lens, setLens] = useState<ViewerLens>({})
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [storyIndex, setStoryIndex] = useState(-1)
  const [storyPlaying, setStoryPlaying] = useState(false)
  const [storyFocus, setStoryFocus] = useState<{ nodes: Set<string>; edges: Set<string> } | null>(
    null,
  )
  const [profileShown, setProfileShown] = useState(true)
  const [publishIssue, setPublishIssue] = useState<string[] | null>(null)
  const [recording, setRecording] = useState(false)
  const [motionIssue, setMotionIssue] = useState<string | null>(null)
  const [cardIssue, setCardIssue] = useState<string | null>(null)
  const recordAbort = useRef<AbortController | null>(null)
  const webm = useMemo(() => webmCapability(), [])
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const stale = isQueryStale(query, document)
  const queryHighlightSet = stale || !query ? undefined : queryHighlight(query)
  const highlight = storyFocus ?? queryHighlightSet
  const lensSet = useMemo(() => {
    if (!lens.nodeRoles?.length && !lens.tags?.length) return undefined
    const dim = new Set<string>()
    for (const node of graph.nodes) if (!lensMatches(document, node.id, lens)) dim.add(node.id)
    return dim.size ? dim : undefined
  }, [document, graph, lens])
  // Collapse: viewer state bound to original edge IDs through proxy overlays.
  const collapse = useMemo(() => {
    if (collapsed.size === 0 || !scene.ok) return null
    const members = new Set<string>()
    const queue = [...collapsed]
    for (let i = 0; i < queue.length; i++) {
      const group = document.scene.groups.find((g) => g.id === queue[i])
      group?.nodeIds.forEach((id) => members.add(id))
      document.scene.groups
        .filter((g) => g.parentGroup === queue[i])
        .forEach((g) => queue.push(g.id))
    }
    const rects = new Map<string, { x: number; y: number; w: number; h: number }>()
    for (const container of scene.value.layout.containers ?? [])
      if (collapsed.has(container.id)) rects.set(container.id, container)
    const stacks = new Map<string, number>()
    const proxies = graph.edges
      .filter((edge) => members.has(edge.from) !== members.has(edge.to))
      .map((edge) => {
        const outsideId = members.has(edge.from) ? edge.to : edge.from
        const insideId = members.has(edge.from) ? edge.from : edge.to
        const group = [...rects.entries()].find(([, rect]) => {
          const inside = scene.value.layout.nodeById[insideId]
          return (
            inside &&
            inside.x >= rect.x &&
            inside.y >= rect.y &&
            inside.x <= rect.x + rect.w &&
            inside.y <= rect.y + rect.h
          )
        })
        const outside = scene.value.layout.nodeById[outsideId]
        if (!outside || !group) return null
        const rect = group[1]
        const text = edge.label || edge.id
        const drawn = scene.value.layout.edges.find((candidate) => candidate.id === edge.id)
        const labelWidth = edge.label && drawn ? drawn.labelWidth : proxyLabelWidth(edge.id)
        const labelPoint = proxyLabelPoint(rect, outside, labelWidth)
        // Relations with the same card stack their labels toward the group's middle.
        const pair = `${group[0]}\n${outsideId}`
        const stacked = stacks.get(pair) ?? 0
        stacks.set(pair, stacked + 1)
        const inward = labelPoint.y <= rect.y + rect.h / 2 ? 1 : -1
        labelPoint.y += inward * stacked * (PROXY_LABEL_HEIGHT + 4)
        return { edge, outsidePoint: borderPoint(outside, rect), labelPoint, labelWidth, text }
      })
      .filter((proxy): proxy is NonNullable<typeof proxy> => proxy !== null)
    return { members, proxies, rects }
  }, [collapsed, document, graph, scene])
  const exclude = useMemo(() => {
    if (!collapse) return undefined
    // The overlay stands in for the relations that leave the group; drawing them
    // as well would repeat each one with a line that ends at a hidden card.
    const edges = new Set(collapse.proxies.map((proxy) => proxy.edge.id))
    for (const edge of graph.edges)
      if (collapse.members.has(edge.from) && collapse.members.has(edge.to)) edges.add(edge.id)
    return { nodes: collapse.members, edges }
  }, [collapse, graph])
  const svg = useMemo(
    () =>
      scene.ok
        ? renderSvg(document, scene.value, {
            instanceId: 'viewer',
            theme: document.presentation.theme.mode,
            highlight,
            dim: lensSet,
            exclude,
            // The interactive surface owns a viewport-wide backdrop below the
            // stage; the exported artifact keeps the document's own policy.
            background: 'transparent',
            grid: 'none',
          })
        : '',
    [document, scene, highlight, lensSet, exclude],
  )
  // Activation is authored, never a viewer checkbox.
  const profileReport = useMemo(() => validateDeploymentProfile(document), [document])
  const relationsEnabled = graph.edges.length > 0
  const summary = querySummary(query, graph, t)
  const edgeIds = queryEdgeIds(query)
  const facets = useMemo(() => lensFacets(document), [document])
  const story = document.story

  // Camera: fit on document change, measure the canvas, resize handling.
  const fit = useMemo(
    () => () => {
      if (!scene.ok) return
      const layout = scene.value.layout
      const width = canvasHost.current?.clientWidth ?? viewSize.width
      const height = canvasHost.current?.clientHeight ?? viewSize.height
      const zoom = Math.min(width / layout.width, height / layout.height, 1)
      setCamera({
        x: layout.width / 2,
        y: layout.height / 2,
        zoom: Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom)),
      })
    },
    [scene],
  )
  useEffect(() => {
    const host = canvasHost.current
    if (!host) return
    const measure = () => {
      const rect = host.getBoundingClientRect()
      if (rect.width > 0) setViewSize({ width: rect.width, height: rect.height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    fit()
    return () => observer.disconnect()
  }, [fit, document.id, document.revision])

  // Single motion owner: story playback owns the camera; queries release it.
  const owner = useRef(createMotionOwnerGuard())
  const playback = useRef<StoryPlayback | null>(null)
  useEffect(() => {
    playback.current?.dispose()
    playback.current = null
    setStoryIndex(-1)
    setStoryPlaying(false)
    setStoryFocus(null)
    if (story.length === 0) return
    playback.current = new StoryPlayback(story, {
      onStep: (index) => {
        const step = story[index]
        if (!step) return
        const view = resolveView(document, step.viewId)
        if (!view.ok) return
        setStoryIndex(index)
        setStoryFocus({ nodes: view.value.focusNodes, edges: view.value.focusEdges })
        if (view.value.view.camera) setCamera(view.value.view.camera)
      },
      onEnd: () => {
        setStoryPlaying(false)
        setStoryIndex(-1)
        setStoryFocus(null)
        owner.current.release('story')
      },
      onStop: () => {
        setStoryPlaying(false)
        setStoryIndex(-1)
        setStoryFocus(null)
        owner.current.release('story')
      },
    })
    return () => playback.current?.dispose()
  }, [document, story])
  function stopStory() {
    playback.current?.stop()
    setStoryPlaying(false)
    setStoryFocus(null)
  }
  function playStory() {
    if (!playback.current || reducedMotion) return
    if (!owner.current.claim('story')) {
      stopStory()
      return
    }
    setQuery(null)
    setStoryPlaying(true)
    playback.current.play()
  }
  // Stop conditions: Escape, hidden tab, print and manual interaction.
  useEffect(() => {
    if (!storyPlaying) return
    const stop = () => stopStory()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stop()
    }
    const onVisibility = () => {
      if (window.document.hidden) stop()
    }
    window.document.addEventListener('keydown', onKey)
    window.document.addEventListener('visibilitychange', onVisibility)
    window.document.addEventListener('beforeprint', stop)
    canvasHost.current?.addEventListener('pointerdown', stop, { once: true })
    return () => {
      window.document.removeEventListener('keydown', onKey)
      window.document.removeEventListener('visibilitychange', onVisibility)
      window.document.removeEventListener('beforeprint', stop)
    }
  }, [storyPlaying])
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => {
      setReducedMotion(media.matches)
      if (media.matches) stopStory()
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  function runRoute() {
    if (!origin || !destination) return
    stopStory()
    const route = findRoute(graph, origin, destination)
    if (!route.ok) return
    setQuery({ kind: 'route', origin, destination, result: route.value })
  }
  function runReach() {
    if (!origin) return
    stopStory()
    const reach = findReach(graph, origin, direction)
    if (!reach.ok) return
    setQuery({ kind: 'reach', origin, direction, result: reach.value })
  }
  function clearQuery() {
    stopStory()
    setQuery(null)
    setOrigin(null)
    setDestination(null)
    setSelection(null)
  }
  function queryReceipt() {
    if (!query || stale) return undefined
    return {
      documentId: document.id,
      revision: document.revision,
      nodeIds: [...query.result.nodeIds],
      edgeIds: [...query.result.edgeIds],
      label: summary ?? '',
    }
  }
  function exportQuery() {
    if (!query || stale || !scene.ok) return
    if (onExportRequest) {
      onExportRequest({ format: 'svg', quality: 'edit', query: queryReceipt() })
      return
    }
    const artifact: ExportArtifact = {
      bytes: new TextEncoder().encode(
        exportQuerySvg(document, scene.value, query, {
          theme: document.presentation.theme.mode,
        }),
      ),
      receipt: {
        documentId: document.id,
        revision: document.revision,
        format: 'svg',
        mimeType: 'image/svg+xml',
        bytes: 0,
        scope: 'document',
        canonical: false,
        sourceIncluded: false,
        verified: false,
        diagnostics: [],
      },
    }
    artifact.receipt.bytes = artifact.bytes.byteLength
    downloadArtifact(artifact, 'query.svg')
  }
  async function exportCardPng() {
    if (!query || stale || !scene.ok) return
    if (onExportRequest) {
      onExportRequest({ format: 'card', quality: 'edit', query: queryReceipt() })
      return
    }
    setCardIssue(null)
    const artifact = await exportCard(document, {
      theme: document.presentation.theme.mode,
      registry,
      query: {
        documentId: document.id,
        revision: document.revision,
        nodeIds: [...query.result.nodeIds],
        edgeIds: [...query.result.edgeIds],
        label: summary ?? '',
      },
    })
    if (!artifact.ok) {
      setCardIssue(artifact.diagnostics.map((diagnostic) => diagnostic.code).join(', '))
      return
    }
    downloadArtifact(artifact.value, 'card.png')
  }
  /** Stops an in-flight recording; the recorder releases tracks and URLs. */
  function cancelRecording() {
    recordAbort.current?.abort()
  }
  async function exportWebm() {
    if (onExportRequest) {
      onExportRequest({ format: 'webm', quality: 'edit' })
      return
    }
    setMotionIssue(null)
    const controller = new AbortController()
    recordAbort.current = controller
    setRecording(true)
    const result = await exportStoryWebm(document, {
      signal: controller.signal,
      reducedMotion,
      theme: document.presentation.theme.mode,
      renderers: registry,
    })
    recordAbort.current = null
    setRecording(false)
    if (!result.ok) {
      setMotionIssue(result.diagnostics.map((diagnostic) => diagnostic.code).join(', '))
      return
    }
    const url = URL.createObjectURL(
      new Blob([result.value.bytes as BlobPart], { type: result.value.receipt.mimeType }),
    )
    const link = window.document.createElement('a')
    link.href = url
    link.download = 'story.webm'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function exportPublish() {
    if (onExportRequest) {
      onExportRequest({ format: 'svg', quality: 'publish' })
      return
    }
    setPublishIssue(null)
    if (!scene.ok) return
    const report = validateDeploymentProfile(document)
    if (!report.ok) {
      setPublishIssue(report.diagnostics.map((diagnostic) => diagnostic.code))
      return
    }
    if (report.value.enabled && report.value.diagnostics.length > 0) {
      // The profile is never auto-disabled; the first diagnostic navigates to
      // its exact subject and the publish export stays blocked.
      setPublishIssue(report.value.diagnostics.map((diagnostic) => diagnostic.code))
      const first = report.value.diagnostics[0].subject
      if (first) setSelection(first)
      return
    }
    const artifact = await exportDocument(document, {
      format: 'svg',
      scope: { type: 'document' },
      theme: document.presentation.theme.mode,
      quality: 'publish',
      background: 'theme',
      scale: 1,
      includeSource: false,
      metadata: 'minimal',
      fontPolicy: 'fallback',
      renderers: registry,
    })
    if (!artifact.ok) {
      setPublishIssue(artifact.diagnostics.map((diagnostic) => diagnostic.code))
      return
    }
    downloadArtifact(artifact.value, 'diagram.svg')
  }
  function zoomBy(factor: number) {
    setCamera((current) => ({
      ...current,
      zoom: Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, current.zoom * factor)),
    }))
  }
  function startPan(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || pan.current || !scene.ok) return
    pan.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, camera }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  /** Keeps the grabbed point under the pointer: displacement is always measured
   * from where the drag started, never added again on each event. */
  function movePan(event: ReactPointerEvent<HTMLDivElement>) {
    const start = pan.current
    if (start?.pointer !== event.pointerId) return
    setCamera({
      x: start.camera.x - (event.clientX - start.x) / start.camera.zoom,
      y: start.camera.y - (event.clientY - start.y) / start.camera.zoom,
      zoom: start.camera.zoom,
    })
  }
  function endPan(event: ReactPointerEvent<HTMLDivElement>) {
    if (pan.current?.pointer === event.pointerId) pan.current = null
  }
  const viewWorldSize = {
    width: viewSize.width / camera.zoom,
    height: viewSize.height / camera.zoom,
  }
  // Center the camera in the viewport: screen = origin + (world - camera) * zoom.
  const stageTransform = `translate(${viewSize.width / 2 - camera.x * camera.zoom}px, ${viewSize.height / 2 - camera.y * camera.zoom}px) scale(${camera.zoom})`
  const gridLayerId = useId().replaceAll(':', '')
  const STAGE_OFFSET = 16
  const viewportGrid = useMemo(() => {
    const grid = document.presentation.grid
    if (!grid.visible || !scene.ok) return null
    const palette = document.presentation.theme[document.presentation.theme.mode]
    const base = Number.isFinite(grid.size) && grid.size > 0 ? grid.size : 16
    let step = base
    let spacing = step * camera.zoom
    while (spacing < 10 && step < base * 16) {
      step *= 2
      spacing = step * camera.zoom
    }
    // Match the stage's own offset from the host border box (see
    // .adl-viewer-stage top/left) so dots keep world phase with the nodes.
    const originX = STAGE_OFFSET + viewSize.width / 2 - camera.x * camera.zoom
    const originY = STAGE_OFFSET + viewSize.height / 2 - camera.y * camera.zoom
    const phaseX = ((originX % spacing) + spacing) % spacing
    const phaseY = ((originY % spacing) + spacing) % spacing
    return {
      palette: palette.foreground,
      spacing,
      phaseX,
      phaseY,
    }
  }, [camera, document.presentation.grid, document.presentation.theme, scene.ok, viewSize])
  const proxyMarkup = useMemo(() => {
    if (!collapse || !scene.ok) return ''
    const theme = document.presentation.theme[document.presentation.theme.mode]
    // Last first, so the line to a stacked label stays under the ones before it.
    return [...collapse.proxies]
      .reverse()
      .map(
        (proxy) =>
          `<g class="adl-viewer-proxy" data-proxy-edge-id="${escapeXml(proxy.edge.id)}">` +
          `<line x1="${proxy.outsidePoint.x}" y1="${proxy.outsidePoint.y}" x2="${proxy.labelPoint.x}" y2="${proxy.labelPoint.y}" stroke="${theme.mutedForeground}" stroke-dasharray="3 4"/>` +
          `<rect x="${proxy.labelPoint.x - proxy.labelWidth / 2}" y="${proxy.labelPoint.y - PROXY_LABEL_HEIGHT / 2}" width="${proxy.labelWidth}" height="${PROXY_LABEL_HEIGHT}" rx="9" fill="${theme.card}" stroke="${theme.cobalt}"/>` +
          `<text x="${proxy.labelPoint.x}" y="${proxy.labelPoint.y + 3.5}" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9" fill="${theme.cobalt}">${escapeXml(proxy.text)}</text>` +
          `</g>`,
      )
      .join('')
  }, [collapse, document, scene])
  const overlayMarkup = useMemo(() => {
    if (!proxyMarkup || !scene.ok) return ''
    // Same size and origin as the drawn diagram. Without a size of its own the
    // layer collapses to 0 x 0 and paints nothing.
    const { layout, origin } = scene.value
    const { width, height } = layout
    return (
      `<svg class="adl-viewer-proxy-layer" width="${width}" height="${height}" ` +
      `viewBox="0 0 ${width} ${height}" aria-hidden="true">` +
      `<g transform="translate(${origin.x} ${origin.y})">${proxyMarkup}</g></svg>`
    )
  }, [proxyMarkup, scene])
  // React inserts the markup again whenever this object changes, even with the
  // same text, so panning would parse the whole diagram on every pointer move.
  const stageHtml = useMemo(() => ({ __html: svg }), [svg])
  const overlayHtml = useMemo(() => ({ __html: overlayMarkup }), [overlayMarkup])

  return (
    <section
      className={`adl-viewer${className ? ` ${className}` : ''}`}
      data-theme={document.presentation.theme.mode}
      aria-label={t('Semantic viewer', 'Visor semántico')}
    >
      <header className="adl-viewer-header">
        <div>
          <h2>{document.spec.caption || t('Untitled diagram', 'Diagrama sin título')}</h2>
          <p className="adl-viewer-muted">
            {t('Revision', 'Revisión')} {document.revision}
          </p>
        </div>
        <div className="adl-viewer-controls">
          <Finder
            graph={graph}
            label={t('Origin node', 'Nodo de origen')}
            placeholder={t('Origin…', 'Origen…')}
            disabled={!relationsEnabled}
            onSelect={(id) => {
              setOrigin(id)
              setSelection({ kind: 'node', id })
            }}
          />
          {origin && <span className="adl-viewer-origin">✓ {origin}</span>}
          {query?.kind !== 'reach' && (
            <Finder
              graph={graph}
              label={t('Destination node', 'Nodo de destino')}
              placeholder={t('Destination…', 'Destino…')}
              disabled={!relationsEnabled}
              onSelect={(id) => {
                setDestination(id)
                setSelection({ kind: 'node', id })
              }}
            />
          )}
          {destination && <span className="adl-viewer-origin">✓ {destination}</span>}
          <label className="adl-viewer-direction">
            {t('Direction', 'Dirección')}
            <select
              aria-label={t('Direction', 'Dirección')}
              value={direction}
              onChange={(event) => setDirection(event.target.value as 'upstream' | 'downstream')}
            >
              <option value="downstream">{t('Downstream', 'Descendente')}</option>
              <option value="upstream">{t('Upstream', 'Ascendente')}</option>
            </select>
          </label>
          <button
            type="button"
            onClick={runRoute}
            disabled={!relationsEnabled || !origin || !destination}
          >
            {t('Show route', 'Mostrar ruta')}
          </button>
          <button type="button" onClick={runReach} disabled={!relationsEnabled || !origin}>
            {t('Show reach', 'Mostrar alcance')}
          </button>
          <button type="button" onClick={clearQuery}>
            {t('Clear', 'Limpiar')}
          </button>
          <label className="adl-viewer-profile-toggle">
            <input
              type="checkbox"
              checked={profileShown}
              onChange={(event) => setProfileShown(event.target.checked)}
              aria-label={t('Show deployment profile', 'Mostrar perfil de despliegue')}
            />
            {t('Show deployment profile', 'Mostrar perfil de despliegue')}
          </label>
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true })
              void exportPublish()
            }}
          >
            {t('Publish export', 'Exportar publicación')}
          </button>
        </div>
      </header>
      {facets.roles.length > 0 || facets.tags.length > 0 ? (
        <div className="adl-viewer-lensbar">
          <label>
            {t('Roles', 'Roles')}
            <select
              aria-label={t('Role lens', 'Lente de roles')}
              value={lens.nodeRoles?.[0] ?? ''}
              onChange={(event) =>
                setLens((current) => ({
                  ...current,
                  nodeRoles: event.target.value ? [event.target.value] : undefined,
                }))
              }
            >
              <option value="">{t('All', 'Todos')}</option>
              {facets.roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('Tags', 'Etiquetas')}
            <select
              aria-label={t('Tag lens', 'Lente de etiquetas')}
              value={lens.tags?.[0] ?? ''}
              onChange={(event) =>
                setLens((current) => ({
                  ...current,
                  tags: event.target.value ? [event.target.value] : undefined,
                }))
              }
            >
              <option value="">{t('All', 'Todos')}</option>
              {facets.tags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </label>
          {document.scene.groups.length > 0 && (
            <label>
              {t('Collapse', 'Colapsar')}
              <select
                aria-label={t('Collapse group', 'Colapsar grupo')}
                defaultValue=""
                ref={collapseSelect}
                onChange={(event) => {
                  const id = event.target.value
                  if (id) {
                    setCollapsed((current) => new Set(current).add(id))
                    if (collapseSelect.current) collapseSelect.current.value = ''
                  }
                }}
              >
                <option value="">{t('None', 'Ninguno')}</option>
                {document.scene.groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {collapsed.size > 0 && (
            <button type="button" onClick={() => setCollapsed(new Set())}>
              {t('Expand all', 'Expandir todo')}
            </button>
          )}
        </div>
      ) : null}
      {!relationsEnabled && (
        <p className="adl-viewer-note">
          {t(
            'This diagram has no relations; route and reach are unavailable.',
            'Este diagrama no tiene relaciones; la ruta y el alcance no están disponibles.',
          )}
        </p>
      )}
      {stale && query && (
        <p className="adl-viewer-note" role="status">
          {t(
            'The document changed. The previous route, highlight and export were invalidated.',
            'El documento cambió. La ruta anterior, el resaltado y la exportación quedaron invalidados.',
          )}
        </p>
      )}
      <Presentation
        label={t('Exit presentation', 'Salir de presentación')}
        onExit={() => presentTrigger.current?.focus()}
        trigger={(activate) => (
          <button ref={presentTrigger} type="button" onClick={activate}>
            {t('Present', 'Presentar')}
          </button>
        )}
      >
        <div
          ref={canvasHost}
          className="adl-viewer-canvas"
          role="img"
          aria-label={document.spec.caption}
          onPointerDown={startPan}
          onPointerMove={movePan}
          onPointerUp={endPan}
          onPointerCancel={endPan}
          onLostPointerCapture={endPan}
        >
          {viewportGrid && (
            <svg
              className="adl-viewer-backdrop"
              aria-hidden="true"
              width="100%"
              height="100%"
              viewBox={`0 0 ${viewSize.width} ${viewSize.height}`}
            >
              <defs>
                <pattern
                  id={`adl-viewer-grid-${gridLayerId}`}
                  width={viewportGrid.spacing}
                  height={viewportGrid.spacing}
                  patternUnits="userSpaceOnUse"
                  patternTransform={`translate(${viewportGrid.phaseX} ${viewportGrid.phaseY})`}
                >
                  <circle cx="1" cy="1" r="1" fill={viewportGrid.palette} fillOpacity="0.12" />
                </pattern>
                <radialGradient
                  id={`adl-viewer-fade-${gridLayerId}`}
                  gradientUnits="userSpaceOnUse"
                  cx={viewSize.width / 2}
                  cy={viewSize.height / 2}
                  r={Math.max(viewSize.width, viewSize.height) * 0.72}
                >
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="65%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </radialGradient>
                <mask id={`adl-viewer-mask-${gridLayerId}`}>
                  <rect
                    width={viewSize.width}
                    height={viewSize.height}
                    fill={`url(#adl-viewer-fade-${gridLayerId})`}
                  />
                </mask>
              </defs>
              <rect
                data-viewer-grid="true"
                width={viewSize.width}
                height={viewSize.height}
                fill={`url(#adl-viewer-grid-${gridLayerId})`}
                mask={`url(#adl-viewer-mask-${gridLayerId})`}
              />
            </svg>
          )}
          {scene.ok ? (
            <div
              className="adl-viewer-stage"
              style={{
                width: scene.value.layout.width,
                height: scene.value.layout.height,
                transform: stageTransform,
                transformOrigin: '0 0',
              }}
              dangerouslySetInnerHTML={stageHtml}
            />
          ) : (
            <p className="adl-viewer-note" role="alert">
              {scene.diagnostics.map((diagnostic) => diagnostic.code).join(', ')}
            </p>
          )}
          {scene.ok && collapse && (
            <div
              className="adl-viewer-overlay"
              style={{ transform: stageTransform, transformOrigin: '0 0' }}
              dangerouslySetInnerHTML={overlayHtml}
            />
          )}
        </div>
        <div className="adl-viewer-camera">
          <button type="button" onClick={() => zoomBy(1.25)} aria-label={t('Zoom in', 'Acercar')}>
            +
          </button>
          <button
            type="button"
            onClick={() => zoomBy(1 / 1.25)}
            aria-label={t('Zoom out', 'Alejar')}
          >
            −
          </button>
          <button type="button" onClick={fit}>
            {t('Fit', 'Ajustar')}
          </button>
          <span className="adl-viewer-muted" role="status" aria-label={t('Zoom', 'Zoom')}>
            {Math.round(camera.zoom * 100)}%
          </span>
        </div>
      </Presentation>
      {story.length > 0 && (
        <div className="adl-viewer-story" role="group" aria-label={t('Story', 'Historia')}>
          {storyPlaying ? (
            <button type="button" onClick={() => playback.current?.pause()}>
              {t('Pause', 'Pausar')}
            </button>
          ) : (
            <button
              type="button"
              onClick={playStory}
              disabled={reducedMotion}
              title={
                reducedMotion
                  ? t(
                      'Reduced motion: use Next and Previous for static navigation.',
                      'Movimiento reducido: usa Siguiente y Anterior para la navegación estática.',
                    )
                  : undefined
              }
            >
              {t('Play', 'Reproducir')}
            </button>
          )}
          <button type="button" onClick={() => playback.current?.prev()}>
            {t('Previous', 'Anterior')}
          </button>
          <button type="button" onClick={() => playback.current?.next()}>
            {t('Next', 'Siguiente')}
          </button>
          <button type="button" onClick={stopStory}>
            {t('Stop', 'Detener')}
          </button>
          <span role="status">
            {storyIndex >= 0 ? `${storyIndex + 1}/${story.length}` : t('Stopped', 'Detenido')}
          </span>
          {reducedMotion && (
            <span className="adl-viewer-muted">
              {t('Reduced motion: static navigation.', 'Movimiento reducido: navegación estática.')}
            </span>
          )}
          {recording ? (
            <button type="button" onClick={cancelRecording}>
              {t('Cancel export', 'Cancelar exportación')}
            </button>
          ) : (
            <button
              type="button"
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true })
                void exportWebm()
              }}
              disabled={!webm.supported || reducedMotion}
              title={
                !webm.supported
                  ? t(
                      'WebM is unavailable in this browser.',
                      'WebM no está disponible en este navegador.',
                    )
                  : reducedMotion
                    ? t(
                        'Reduced motion: recording is disabled.',
                        'Movimiento reducido: la grabación está deshabilitada.',
                      )
                    : undefined
              }
            >
              {t('Export WebM', 'Exportar WebM')}
            </button>
          )}
          {!webm.supported && (
            <span className="adl-viewer-muted">
              {t(
                'WebM is unavailable in this browser.',
                'WebM no está disponible en este navegador.',
              )}
            </span>
          )}
          {motionIssue && (
            <span className="adl-viewer-muted" role="status">
              {motionIssue}
            </span>
          )}
        </div>
      )}
      {scene.ok && (
        <Minimap
          svg={svg}
          layoutWidth={scene.value.layout.width}
          layoutHeight={scene.value.layout.height}
          camera={camera}
          viewWorldSize={viewWorldSize}
          onNavigate={(center) => setCamera((current) => ({ ...current, ...center }))}
        />
      )}
      {(summary || query || storyIndex >= 0) && (
        <div className="adl-viewer-querybar">
          <p role="status">
            {storyIndex >= 0 && !query
              ? t(`Story step ${storyIndex + 1}.`, `Paso ${storyIndex + 1} de la historia.`)
              : (summary ?? '')}
          </p>
          {edgeIds.length > 0 && !storyFocus && (
            <ul className="adl-viewer-edgeids" aria-label={t('Relation IDs', 'IDs de relaciones')}>
              {edgeIds.map((edgeId) => (
                <li key={edgeId}>
                  <button
                    type="button"
                    className="adl-viewer-mono"
                    onClick={() => setSelection({ kind: 'edge', id: edgeId })}
                  >
                    {edgeId}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true })
              exportQuery()
            }}
            disabled={!query || stale || !scene.ok || !!storyFocus}
            aria-describedby={stale ? 'adl-viewer-stale' : undefined}
          >
            {t('Export query SVG', 'Exportar SVG de la consulta')}
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true })
              void exportCardPng()
            }}
            disabled={!query || stale || !scene.ok || !!storyFocus}
          >
            {t('Export card PNG', 'Exportar card PNG')}
          </button>
          <span id="adl-viewer-stale" hidden>
            {t('Export requires a current query.', 'La exportación requiere una consulta vigente.')}
          </span>
        </div>
      )}
      {publishIssue && (
        <p className="adl-viewer-note" role="alert">
          {publishIssue.join(', ')}
        </p>
      )}
      {cardIssue && (
        <p className="adl-viewer-note" role="alert">
          {cardIssue}
        </p>
      )}
      <Inspector
        document={document}
        graph={graph}
        entity={selection}
        onSelect={setSelection}
        t={t}
      />
      <Evidence
        document={document}
        entity={selection}
        profile={profileShown && profileReport.ok ? profileReport.value : null}
        onSelect={setSelection}
        t={t}
      />
    </section>
  )
}
