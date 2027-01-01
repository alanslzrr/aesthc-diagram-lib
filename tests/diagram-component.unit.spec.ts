import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { previewBounds } from '../src/canvas'
import { Diagram, type DiagramProps } from '../src/diagram'
import { EXAMPLE_DIAGRAMS } from '../src/examples'
import { layoutDiagram } from '../src/layouts'
import type { DiagramSpec } from '../src/types'

const render = (props: DiagramProps) => renderToStaticMarkup(createElement(Diagram, props))
const specs = Object.entries(EXAMPLE_DIAGRAMS).map(
  ([key, entry]) => [key, entry.diagram.en as DiagramSpec] as const,
)
const spec = specs[0][1]

describe('Diagram', () => {
  it.each(specs)('draws every node of %s inside the cropped frame', (_, example) => {
    const markup = render({ spec: example })
    const layout = layoutDiagram(example)
    const view = previewBounds(layout)
    expect(markup).toContain(`viewBox="${view.x} ${view.y} ${view.width} ${view.height}"`)
    for (const node of layout.nodes)
      if (node.shape !== 'bar') expect(markup).toContain(`data-node-id="${node.id}"`)
  })

  it('names the diagram after its caption unless told otherwise', () => {
    expect(render({ spec: { ...spec, caption: 'Orders' } })).toContain('aria-label="Orders"')
    expect(render({ spec, ariaLabel: 'Custom' })).toContain('aria-label="Custom"')
  })

  it('marks its colors, and leaves them to the page with the host theme', () => {
    expect(render({ spec })).toContain('data-diagram-theme="auto"')
    expect(render({ spec, theme: 'dark' })).toContain('data-diagram-theme="dark"')
    expect(render({ spec, theme: 'host' })).not.toContain('data-diagram-theme')
  })

  it('gives each instance its own definition IDs', () => {
    const markup = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(Diagram, { spec }),
        createElement(Diagram, { spec }),
      ),
    )
    const ids = Array.from(
      markup.matchAll(/<(?:pattern|marker|mask)[^>]* id="([^"]+)"/g),
      (m) => m[1],
    )
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
