// Swimlane layout: horizontal labelled lanes whose nodes advance through
// global columns assigned by topological order, so the flow reads left to
// right across every lane and cross-lane handoffs are short S-curves instead
// of long backward sweeps. Edges that return to an earlier column, or that
// skip columns with a card in the way, travel reserved tracks along the lane
// borders. Lane rows are emitted as containers so the canvas can draw them
// behind the nodes.

import type { DiagramEdge, PortSide, SwimlaneDiagramSpec } from '../types'
import { CARD_W, LANE_R, PILL_H, SWIMLANE_HEADER_W, SWIMLANE_PAD, SWIMLANE_ROW_PAD } from '../theme'
import {
  connectY,
  edgeId,
  identifyEdges,
  labelPillWidth,
  nodeHeight,
  roundedPolyline,
  splitBackEdges,
  type DiagramLayout,
  type PlacedContainer,
  type PlacedEdge,
  type PlacedNode,
} from '../layout'
import { topologicalLevels } from './flowchart'

const TOP_PAD = 56
const BOTTOM_PAD = 56
const NODE_GAP = 96
/** Vertical spacing between stacked nodes that share a lane and a column. */
const STACK_GAP = 24
/** Spacing between parallel tracks: room for a label pill on each one. */
const TRACK_STEP = 26
/** Distance from the lane's tallest column to its first track. */
const TRACK_GAP = 24
/** Distance from a card side to the vertical part of its self loop. */
const LOOP_X = 12
/** First vertical run of a gap, measured from the card it leads to. */
const GAP_INSET = 20

type TrackSide = 'top' | 'bottom'
/** Horizontal part of a routed edge, on a track of one lane border. */
interface Run {
  lane: number
  side: TrackSide
  x0: number
  x1: number
  labelX: number
  track: number
}
interface Route {
  from: { side: PortSide; x: number }
  to: { side: PortSide; x: number }
  runs: Run[]
}
/** Lane growth for its tracks; the row padding already holds part of the first. */
const trackReserve = (count: number): number => (count > 0 ? count * TRACK_STEP - 8 : 0)

export function layoutSwimlane(spec: SwimlaneDiagramSpec): DiagramLayout {
  spec = { ...spec, edges: identifyEdges(spec.edges) }
  const laneIds = spec.lanes.map((lane) => lane.id)
  const { forward, back } = splitBackEdges(spec.nodes, spec.edges)
  const columnOf = topologicalLevels(spec.nodes, forward)
  const maxColumn = Math.max(0, ...columnOf.values())

  const xForColumn = (column: number): number =>
    SWIMLANE_HEADER_W + SWIMLANE_PAD + column * (CARD_W + NODE_GAP)
  const width = xForColumn(maxColumn) + CARD_W + SWIMLANE_PAD * 2

  // Group nodes by lane, then by column, so stacked cells grow the lane.
  const byLane = new Map<string, Map<number, PlacedNode[]>>()
  for (const node of spec.nodes) {
    const column = columnOf.get(node.id) ?? 0
    const laneColumns = byLane.get(node.lane) ?? new Map<number, PlacedNode[]>()
    const cell = laneColumns.get(column) ?? []
    cell.push({
      ...node,
      band: 0,
      w: CARD_W,
      h: nodeHeight(node),
      x: 0,
      y: 0,
      cx: 0,
      cy: 0,
    })
    laneColumns.set(column, cell)
    byLane.set(node.lane, laneColumns)
  }

  const { routes, trackCount } = planRoutes(spec, columnOf, new Set(back), xForColumn)
  const topReserve = (lane: number) => trackReserve(trackCount(lane, 'top'))
  const contentHeights = laneIds.map((id) => {
    const laneColumns = byLane.get(id)
    if (!laneColumns) return 88
    let tallest = 0
    for (const cell of laneColumns.values()) {
      const stackH = cell.reduce((sum, member) => sum + member.h, 0) + (cell.length - 1) * STACK_GAP
      tallest = Math.max(tallest, stackH)
    }
    return Math.max(88, tallest + SWIMLANE_ROW_PAD)
  })
  const laneHeights = contentHeights.map(
    (content, lane) => topReserve(lane) + content + trackReserve(trackCount(lane, 'bottom')),
  )

  let cursorY = TOP_PAD
  const laneTop = new Map<string, number>()
  laneIds.forEach((id, index) => {
    laneTop.set(id, cursorY)
    cursorY += laneHeights[index]
  })
  const height = cursorY + BOTTOM_PAD

  const containers: PlacedContainer[] = []
  spec.lanes.forEach((lane, index) => {
    containers.push({
      id: lane.id,
      label: lane.label,
      kind: lane.kind,
      x: 0,
      y: laneTop.get(lane.id) ?? 0,
      w: width,
      h: laneHeights[index],
    })
  })

  const nodes: PlacedNode[] = []
  const nodeById: Record<string, PlacedNode> = {}

  laneIds.forEach((laneId, laneIndex) => {
    const laneColumns = byLane.get(laneId)
    if (!laneColumns) return
    const top = (laneTop.get(laneId) ?? 0) + topReserve(laneIndex)
    const laneH = contentHeights[laneIndex]

    for (const [column, cell] of laneColumns) {
      const x = xForColumn(column)
      const stackH = cell.reduce((sum, member) => sum + member.h, 0) + (cell.length - 1) * STACK_GAP
      let memberY = top + (laneH - stackH) / 2
      for (const member of cell) {
        const cy = memberY + member.h / 2 + (member.nudge ?? 0)
        const placed: PlacedNode = {
          ...member,
          band: laneIndex,
          x,
          y: cy - member.h / 2,
          cx: x + member.w / 2,
          cy,
        }
        nodes.push(placed)
        nodeById[placed.id] = placed
        memberY += member.h + STACK_GAP
      }
    }
  })

  // Tracks sit beyond the lane's tallest column, so a horizontal run never
  // meets a card whatever column it crosses.
  const trackY = ({ lane, side, track }: Run): number => {
    const top = (laneTop.get(laneIds[lane]) ?? 0) + topReserve(lane)
    const inset = SWIMLANE_ROW_PAD / 2 - TRACK_GAP
    return side === 'top'
      ? top + inset - track * TRACK_STEP
      : top + contentHeights[lane] - inset + track * TRACK_STEP
  }

  const edges: PlacedEdge[] = []
  for (const edge of spec.edges) {
    const from = nodeById[edge.from]
    const to = nodeById[edge.to]
    if (!from || !to) continue

    const variant = edge.variant ?? 'main'
    const labelWidth = edge.label ? labelPillWidth(edge.label) : 0
    const sameLane = from.band === to.band
    const sameColumn = (columnOf.get(edge.from) ?? 0) === (columnOf.get(edge.to) ?? 0)
    const crossesLane = !sameLane

    const route = routes.get(edge)
    if (route) {
      edges.push({
        ...edge,
        id: edgeId(edge),
        variant,
        labelWidth,
        ...routedShape(route, from, to, trackY),
        arrowEnd: true,
      })
      continue
    }

    let d: string
    let startX: number
    let startY: number
    let endX: number
    let endY: number
    let fromSide: PlacedEdge['fromSide']
    let toSide: PlacedEdge['toSide']

    if (sameColumn && crossesLane) {
      // Straight handoff down (or up) the same column.
      const movingDown = to.cy > from.cy
      startX = from.cx
      startY = movingDown ? from.y + from.h : from.y
      endX = to.cx
      endY = movingDown ? to.y : to.y + to.h
      const controlY = (startY + endY) / 2
      d = `M ${startX} ${startY} C ${startX} ${controlY}, ${endX} ${controlY}, ${endX} ${endY}`
      fromSide = movingDown ? 'bottom' : 'top'
      toSide = movingDown ? 'top' : 'bottom'
    } else {
      // Side-to-side S-curve — flat inside a lane, diagonal across lanes.
      const rightward = to.cx > from.cx
      startX = rightward ? from.x + from.w : from.x
      startY = from.cy
      endX = rightward ? to.x : to.x + to.w
      endY = to.cy
      const controlX = (startX + endX) / 2
      d = `M ${startX} ${startY} C ${controlX} ${startY}, ${controlX} ${endY}, ${endX} ${endY}`
      fromSide = rightward ? 'right' : 'left'
      toSide = rightward ? 'left' : 'right'
    }

    edges.push({
      ...edge,
      id: edgeId(edge),
      variant,
      d,
      labelX: (startX + endX) / 2,
      labelY: (startY + endY) / 2,
      labelWidth,
      startX,
      startY,
      endX,
      endY,
      fromSide,
      toSide,
      arrowEnd: crossesLane ? true : undefined,
    })
  }

  settleTrackLabels(edges)

  return {
    width,
    height,
    nodes,
    edges,
    decisions: [],
    continuations: [],
    containers,
    nodeById,
  }
}

/**
 * Chooses the edges that need a track and assigns one to each horizontal run.
 * It depends only on the grid of lanes and columns, never on card positions,
 * because the number of tracks decides the height of every lane.
 */
function planRoutes(
  spec: SwimlaneDiagramSpec,
  columnOf: Map<string, number>,
  back: Set<DiagramEdge>,
  xForColumn: (column: number) => number,
) {
  const laneOf = new Map(spec.lanes.map((lane, index) => [lane.id, index]))
  const cells = new Map<string, string[]>()
  const cellKey = (lane: number, column: number) => `${lane}:${column}`
  const position = new Map<string, { lane: number; column: number }>()
  for (const node of spec.nodes) {
    const lane = laneOf.get(node.lane)
    if (lane === undefined) continue
    const column = columnOf.get(node.id) ?? 0
    position.set(node.id, { lane, column })
    const key = cellKey(lane, column)
    cells.set(key, [...(cells.get(key) ?? []), node.id])
  }
  const isOuter = (id: string, side: TrackSide): boolean => {
    const { lane, column } = position.get(id)!
    const cell = cells.get(cellKey(lane, column)) ?? []
    return (side === 'top' ? cell[0] : cell[cell.length - 1]) === id
  }
  const centerOf = (column: number) => xForColumn(column) + CARD_W / 2
  const gapCenter = (column: number) => xForColumn(column) + CARD_W + NODE_GAP / 2

  // Vertical runs use the gaps between columns, which are free in every lane.
  const gapUse = new Map<string, number>()
  const gapX = (gap: number, towards: 1 | -1): number => {
    const key = `${gap}:${towards}`
    const used = gapUse.get(key) ?? 0
    gapUse.set(key, used + 1)
    const inset = GAP_INSET + (used % 3) * 9
    return towards > 0 ? xForColumn(gap + 1) - inset : xForColumn(gap) + CARD_W + inset
  }

  const runs: Array<Run & { half: number }> = []
  const addRun = (edge: DiagramEdge, lane: number, side: TrackSide, a: number, b: number): Run => {
    const middle = (a + b) / 2
    // Cards enter tracks at their centre, so a label over a gap stays clear of them.
    const centers = [...new Set(columnOf.values())]
      .map(gapCenter)
      .filter((x) => x > Math.min(a, b) && x < Math.max(a, b))
      .sort((left, right) => Math.abs(left - middle) - Math.abs(right - middle) || left - right)
    const run = {
      lane,
      side,
      x0: a,
      x1: b,
      labelX: centers[0] ?? middle,
      track: 0,
      half: edge.label ? labelPillWidth(edge.label) / 2 : 0,
    }
    runs.push(run)
    return run
  }

  const routes = new Map<DiagramEdge, Route>()
  for (const edge of spec.edges) {
    const from = position.get(edge.from)
    const to = position.get(edge.to)
    if (!from || !to) continue

    if (edge.from === edge.to) {
      const side = isOuter(edge.from, 'top') ? 'top' : 'bottom'
      const loopX = xForColumn(from.column) + CARD_W + LOOP_X
      const cx = centerOf(from.column)
      const outer = isOuter(edge.from, side)
      routes.set(edge, {
        from: { side: 'right', x: loopX },
        to: { side: outer ? side : 'top', x: cx },
        runs: outer ? [addRun(edge, from.lane, side, loopX, cx)] : [],
      })
      continue
    }

    const isBack = back.has(edge)
    if (!isBack && !isBlocked(from, to, (lane, column) => cells.has(cellKey(lane, column))))
      continue

    const direction = isBack ? -1 : 1
    const targetGap = isBack ? to.column : to.column - 1
    let fromTrack: TrackSide
    let toTrack: TrackSide
    if (from.lane === to.lane) {
      const sides: TrackSide[] = isBack ? ['top', 'bottom'] : ['bottom', 'top']
      fromTrack = toTrack =
        sides.find((side) => isOuter(edge.from, side) && isOuter(edge.to, side)) ?? sides[0]
    } else {
      fromTrack = to.lane > from.lane ? 'bottom' : 'top'
      toTrack = to.lane > from.lane ? 'top' : 'bottom'
    }
    // A card inside a stack is enclosed above and below: use its side instead.
    const start = isOuter(edge.from, fromTrack)
      ? { side: fromTrack, x: centerOf(from.column) }
      : {
          side: (isBack ? 'left' : 'right') as PortSide,
          x: gapX(isBack ? from.column - 1 : from.column, isBack ? 1 : -1),
        }
    const enclosed = !isOuter(edge.to, toTrack)
    const entryX = gapX(targetGap, direction)
    const end = enclosed
      ? { side: (isBack ? 'right' : 'left') as PortSide, x: entryX }
      : { side: toTrack, x: centerOf(to.column) }
    routes.set(edge, {
      from: start,
      to: end,
      runs:
        from.lane === to.lane
          ? [addRun(edge, from.lane, fromTrack, start.x, end.x)]
          : [
              addRun(edge, from.lane, fromTrack, start.x, entryX),
              ...(enclosed ? [] : [addRun(edge, to.lane, toTrack, entryX, end.x)]),
            ],
    })
  }

  // Short runs stay next to the cards, so the edges around them do not cross.
  const counts = new Map<string, number>()
  const placed: typeof runs = []
  const span = (run: Run) => Math.abs(run.x1 - run.x0)
  const low = (run: (typeof runs)[number]) => Math.min(run.x0, run.x1, run.labelX - run.half)
  const high = (run: (typeof runs)[number]) => Math.max(run.x0, run.x1, run.labelX + run.half)
  for (const run of [...runs].sort((a, b) => span(a) - span(b))) {
    const taken = new Set(
      placed
        .filter(
          (other) =>
            other.lane === run.lane &&
            other.side === run.side &&
            low(other) < high(run) + LOOP_X &&
            high(other) > low(run) - LOOP_X,
        )
        .map((other) => other.track),
    )
    while (taken.has(run.track)) run.track += 1
    placed.push(run)
    const key = `${run.lane}:${run.side}`
    counts.set(key, Math.max(counts.get(key) ?? 0, run.track + 1))
  }
  return {
    routes,
    trackCount: (lane: number, side: TrackSide) => counts.get(`${lane}:${side}`) ?? 0,
  }
}

/** A direct curve stays between both lanes, so only the cells in between matter. */
function isBlocked(
  from: { lane: number; column: number },
  to: { lane: number; column: number },
  occupied: (lane: number, column: number) => boolean,
): boolean {
  for (let column = from.column + 1; column < to.column; column += 1)
    for (let lane = Math.min(from.lane, to.lane); lane <= Math.max(from.lane, to.lane); lane += 1)
      if (occupied(lane, column)) return true
  return false
}

function routedShape(route: Route, from: PlacedNode, to: PlacedNode, trackY: (run: Run) => number) {
  const portOf = (node: PlacedNode, side: PortSide): [number, number] => [
    side === 'left' ? node.x : side === 'right' ? node.x + node.w : node.cx,
    connectY(node, side),
  ]
  const start = portOf(from, route.from.side)
  const end = portOf(to, route.to.side)
  const points: Array<[number, number]> = [start]
  const add = (x: number, y: number) => {
    const [lastX, lastY] = points[points.length - 1]
    if (x !== lastX || y !== lastY) points.push([x, y])
  }
  add(route.from.x, start[1])
  for (const run of route.runs) {
    add(run.x0, trackY(run))
    add(run.x1, trackY(run))
  }
  // Only a loop around a card enclosed by its stack has no track of its own.
  if (!route.runs.length) {
    add(route.from.x, end[1] - STACK_GAP / 2)
    add(route.to.x, end[1] - STACK_GAP / 2)
  }
  add(route.to.x, end[1])
  add(...end)
  const labelled = [...route.runs].sort(
    (a, b) => Math.abs(b.x1 - b.x0) - Math.abs(a.x1 - a.x0),
  )[0] as Run | undefined
  return {
    d: roundedPolyline(points, LANE_R),
    labelX: labelled?.labelX ?? (route.from.x + route.to.x) / 2,
    labelY: labelled ? trackY(labelled) : end[1] - STACK_GAP / 2,
    startX: start[0],
    startY: start[1],
    endX: end[0],
    endY: end[1],
    fromSide: route.from.side,
    toSide: route.to.side,
    routePoints: points,
  }
}

/**
 * Slides each track label along its own run until it covers neither another
 * label nor another edge. The preferred position stays when nothing is free.
 */
function settleTrackLabels(edges: PlacedEdge[]): void {
  interface Box {
    x0: number
    x1: number
    y0: number
    y1: number
  }
  const hits = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0
  const pill = (edge: PlacedEdge, x = edge.labelX): Box => ({
    x0: x - edge.labelWidth / 2 - 4,
    x1: x + edge.labelWidth / 2 + 4,
    y0: edge.labelY - PILL_H / 2 - 2,
    y1: edge.labelY + PILL_H / 2 + 2,
  })
  const linesOf = (edge: PlacedEdge): Box[] => {
    const points = edge.routePoints ?? [
      [edge.startX, edge.startY],
      [edge.endX, edge.endY],
    ]
    return points.slice(1).map(([x, y], index) => ({
      x0: Math.min(x, points[index][0]) - 1,
      x1: Math.max(x, points[index][0]) + 1,
      y0: Math.min(y, points[index][1]) - 1,
      y1: Math.max(y, points[index][1]) + 1,
    }))
  }
  const labels = new Map<PlacedEdge, Box>()
  for (const edge of edges) if (edge.label && !edge.routePoints) labels.set(edge, pill(edge))
  for (const edge of edges) {
    if (!edge.label || !edge.routePoints) continue
    const run = linesOf(edge).find(
      (line) =>
        line.y0 < edge.labelY &&
        line.y1 > edge.labelY &&
        line.x0 <= edge.labelX &&
        line.x1 >= edge.labelX,
    )
    const others = edges.filter((other) => other !== edge).flatMap(linesOf)
    const isFree = (x: number, obstacles: Box[]) =>
      !obstacles.some((obstacle) => hits(pill(edge, x), obstacle))
    const options = [edge.labelX]
    if (run)
      for (let step = 12; step < run.x1 - run.x0; step += 12)
        for (const x of [edge.labelX - step, edge.labelX + step])
          if (x - edge.labelWidth / 2 > run.x0 + 8 && x + edge.labelWidth / 2 < run.x1 - 8)
            options.push(x)
    const taken = [...labels.values()]
    edge.labelX =
      options.find((x) => isFree(x, [...taken, ...others])) ??
      options.find((x) => isFree(x, taken)) ??
      edge.labelX
    labels.set(edge, pill(edge))
  }
}
