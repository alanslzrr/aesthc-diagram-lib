import { describe, expect, it } from 'vitest'
import { layoutSwimlane } from '../src/layouts/swimlane'
import { PILL_H } from '../src/theme'
import type { DiagramLayout, PlacedEdge, PlacedNode } from '../src/layout'
import type { DiagramEdge, SwimlaneDiagramSpec } from '../src/types'

const swimlane = (
  lanes: string[],
  nodes: Array<[id: string, lane: string]>,
  edges: DiagramEdge[],
): SwimlaneDiagramSpec => ({
  type: 'swimlane',
  caption: 'Routing',
  legend: { main: 'Main', branch: 'Branch' },
  lanes: lanes.map((id) => ({ id, label: id })),
  nodes: nodes.map(([id, lane]) => ({ id, lane, label: id, description: '' })),
  edges,
})

/** Points along the drawn route: the polyline, or the cubic curve without one. */
function samples(edge: PlacedEdge): Array<[number, number]> {
  const between = (a: number, b: number, t: number) => a + (b - a) * t
  const steps = Array.from({ length: 41 }, (_, index) => index / 40)
  if (edge.routePoints)
    return edge.routePoints
      .slice(1)
      .flatMap(([x, y], index) =>
        steps.map((t): [number, number] => [
          between(edge.routePoints![index][0], x, t),
          between(edge.routePoints![index][1], y, t),
        ]),
      )
  const [x0, y0, x1, y1, x2, y2, x3, y3] = edge.d.match(/-?\d+(\.\d+)?/g)!.map(Number)
  const cubic = (a: number, b: number, c: number, d: number, t: number) =>
    (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d
  return steps.map((t) => [cubic(x0, x1, x2, x3, t), cubic(y0, y1, y2, y3, t)])
}
const inside = (node: PlacedNode, [x, y]: [number, number]) =>
  x > node.x + 1 && x < node.x + node.w - 1 && y > node.y + 1 && y < node.y + node.h - 1

function crossedCards(layout: DiagramLayout): string[] {
  return layout.edges.flatMap((edge) =>
    layout.nodes
      .filter((node) => samples(edge).some((point) => inside(node, point)))
      .map((node) => `${edge.id} crosses ${node.id}`),
  )
}
function coveredLabels(layout: DiagramLayout): string[] {
  const labelled = layout.edges.filter((edge) => edge.label)
  return labelled.flatMap((edge, index) =>
    labelled
      .slice(index + 1)
      .filter(
        (other) =>
          Math.abs(edge.labelX - other.labelX) < (edge.labelWidth + other.labelWidth) / 2 &&
          Math.abs(edge.labelY - other.labelY) < PILL_H,
      )
      .map((other) => `${edge.label} covers ${other.label}`),
  )
}

const oneLane = swimlane(
  ['a'],
  [
    ['n0', 'a'],
    ['n1', 'a'],
    ['n2', 'a'],
    ['n3', 'a'],
  ],
  [
    { from: 'n0', to: 'n1', label: 'submit' },
    { from: 'n1', to: 'n2', label: 'review' },
    { from: 'n2', to: 'n3', label: 'ship' },
    { from: 'n0', to: 'n3', label: 'fast track' },
    { from: 'n3', to: 'n0', label: 'reject' },
    { from: 'n2', to: 'n1', label: 'rework' },
    { from: 'n1', to: 'n1', label: 'retry' },
  ],
)
const twoLanes = swimlane(
  ['a', 'b'],
  [
    ['draft', 'a'],
    ['submit', 'a'],
    ['review', 'b'],
    ['approve', 'b'],
    ['pay', 'b'],
    ['alternative', 'b'],
  ],
  [
    { from: 'draft', to: 'submit' },
    { from: 'submit', to: 'review' },
    { from: 'submit', to: 'alternative', label: 'alt' },
    { from: 'review', to: 'approve' },
    { from: 'approve', to: 'pay' },
    { from: 'alternative', to: 'pay' },
    { from: 'review', to: 'draft', label: 'rejected' },
    { from: 'review', to: 'pay', label: 'auto' },
    { from: 'draft', to: 'pay', label: 'skip all' },
    { from: 'pay', to: 'submit', label: 'refund' },
  ],
)

describe('swimlane routes that return or skip columns', () => {
  it.each([
    ['one lane', oneLane],
    ['two lanes', twoLanes],
  ])('keeps every route and label readable in %s', (_, spec) => {
    const layout = layoutSwimlane(spec)
    expect(layout.edges).toHaveLength(spec.edges.length)
    expect(crossedCards(layout)).toEqual([])
    expect(coveredLabels(layout)).toEqual([])
  })

  it('keeps three stacked cards clear when the middle one skips and returns', () => {
    const layout = layoutSwimlane(
      swimlane(
        ['a', 'b'],
        [
          ['start', 'a'],
          ['top', 'a'],
          ['middle', 'a'],
          ['bottom', 'a'],
          ['next', 'a'],
          ['end', 'b'],
        ],
        [
          { from: 'start', to: 'top' },
          { from: 'start', to: 'middle' },
          { from: 'start', to: 'bottom' },
          { from: 'top', to: 'next' },
          { from: 'next', to: 'end' },
          { from: 'middle', to: 'end', label: 'skip' },
          { from: 'middle', to: 'start', label: 'back' },
          { from: 'end', to: 'middle', label: 'again' },
          { from: 'middle', to: 'middle', label: 'loop' },
        ],
      ),
    )
    expect(crossedCards(layout)).toEqual([])
    expect(coveredLabels(layout)).toEqual([])
  })

  it('draws the direction of returning and skipping edges', () => {
    const layout = layoutSwimlane(oneLane)
    const arrows = layout.edges.filter((edge) => edge.arrowEnd).map((edge) => edge.label)
    expect(arrows).toEqual(['fast track', 'reject', 'rework', 'retry'])
  })

  it('keeps all routes inside their lanes and the diagram', () => {
    for (const spec of [oneLane, twoLanes]) {
      const layout = layoutSwimlane(spec)
      const lanes = layout.containers!
      const top = lanes[0].y
      const bottom = lanes[lanes.length - 1].y + lanes[lanes.length - 1].h
      for (const [x, y] of layout.edges.flatMap(samples)) {
        expect(x).toBeGreaterThan(0)
        expect(x).toBeLessThan(layout.width)
        expect(y).toBeGreaterThan(top)
        expect(y).toBeLessThan(bottom)
      }
    }
  })

  it('leaves the geometry alone when no edge returns or skips a card', () => {
    const layout = layoutSwimlane(
      swimlane(
        ['a', 'b'],
        [
          ['first', 'a'],
          ['second', 'b'],
          ['third', 'a'],
        ],
        [
          { from: 'first', to: 'second' },
          { from: 'second', to: 'third' },
          { from: 'first', to: 'third' },
        ],
      ),
    )
    expect(layout.containers!.map((lane) => lane.h)).toEqual([
      layout.nodeById.first.h + 64,
      layout.nodeById.first.h + 64,
    ])
    // `second` sits in the other lane, so the straight line is free.
    const direct = layout.edges.find((edge) => edge.from === 'first' && edge.to === 'third')!
    expect(direct.routePoints).toBeUndefined()
    expect(direct.startY).toBe(direct.endY)
  })
})
