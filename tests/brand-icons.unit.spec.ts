import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BrandIcon } from '../src/brand-icons'
import { brandIcons } from '../src/brand-icons/data'
import { ArchitectureNodeIcon } from '../src/canvas/ArchitectureNodeIcon'
import { renderNodeIcon } from '../src/render/icons'
import { CLOUD_ARCHITECTURE_SPEC, CLOUD_ARCHITECTURE_VISUALS } from '../src/examples'
import { validateDiagramSpec } from '../src/validation'

describe('selected TheSVG artwork', () => {
  it('contains only local non-executable artwork with matching theme viewBoxes', () => {
    for (const variants of Object.values(brandIcons)) {
      for (const data of Object.values(variants)) {
        expect(data.body).not.toMatch(
          /<(?:script|style|foreignObject|image)\b|\bon[a-z]+\s*=|(?:href|src)="(?!#)|url\((?!#)/i,
        )
        expect(data.viewBox.split(' ').map(Number).every(Number.isFinite)).toBe(true)
        expect(data.viewBox).toBe(variants.default.viewBox)
      }
    }
  })
  it('declares the paint of every shape in the themed artwork', () => {
    // BrandIcon wraps themed artwork in fill="none": a shape without its own or
    // inherited paint is invisible.
    for (const [name, variants] of Object.entries(brandIcons)) {
      if (!('light' in variants)) continue
      for (const [theme, { body }] of Object.entries(variants)) {
        const artwork = body.replace(/<defs>[\s\S]*?<\/defs>/g, '')
        const root = artwork.match(/^\s*<g\b[^>]*>/)?.[0] ?? ''
        for (const [shape] of artwork.matchAll(/<(?:path|circle|ellipse|rect|polygon)\b[^>]*>/g)) {
          const label = `${name} ${theme}: ${shape.slice(0, 60)}`
          expect(root + shape, label).toMatch(/\bfill="/)
          if (shape.includes('stroke-width=')) expect(root + shape, label).toMatch(/\bstroke="/)
        }
      }
    }
  })
  it('paints the themed marks dark on light and light on dark in the canvas and in exports', () => {
    for (const [key, light] of [
      ['openai', '#000000'],
      ['mcp', '#000000'],
      ['openrouter', '#111111'],
    ] as const) {
      const visual = { source: 'thesvg', key } as const
      const canvas = renderToStaticMarkup(
        createElement(ArchitectureNodeIcon, { visual, x: 0, y: 0, size: 24 }),
      )
      const [, lightMark, darkMark] = canvas.split(/<g class="adl-icon-(?:light|dark)">/)
      expect(lightMark, key).toContain(`fill="${light}"`)
      expect(darkMark, key).toMatch(/fill="#fff(?:fff)?"/)

      const exported = (theme: 'light' | 'dark') =>
        renderNodeIcon(visual, 'icon', 0, 0, 24, theme, '#808080').replace(/^<svg[^>]*>/, '')
      expect(exported('light'), key).toContain(`fill="${light}"`)
      expect(exported('dark'), key).toMatch(/fill="#fff(?:fff)?"/)
    }
  })
  it('namespaces local definitions and references independently for repeated marks', () => {
    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(BrandIcon, { name: 'pnpm' }),
        createElement(BrandIcon, { name: 'pnpm' }),
      ),
    )
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1])
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    for (const match of html.matchAll(/(?:xlink:)?href="#([^"]+)"/g))
      expect(ids).toContain(match[1])
  })
  it('renders color provider icons without remote image requests', () => {
    for (const key of ['google-cloud', 'azure'] as const) {
      const html = renderToStaticMarkup(
        createElement(ArchitectureNodeIcon, {
          visual: { source: 'thesvg', key },
          x: 10,
          y: 20,
          size: 24,
        }),
      )
      expect(html).toContain('width="24"')
      expect(html).toMatch(/fill="#[\da-f]+"/i)
      expect(html).not.toContain('<image')
    }
  })
  it('keeps the original svgl keys as aliases for the new artwork', () => {
    for (const key of ['google-cloud', 'nextjs', 'postgresql', 'mcp'] as const) {
      const props = { x: 0, y: 0, size: 20 }
      expect(
        renderToStaticMarkup(
          createElement(ArchitectureNodeIcon, { ...props, visual: { source: 'svgl', key } }),
        ),
      ).toBe(
        renderToStaticMarkup(
          createElement(ArchitectureNodeIcon, { ...props, visual: { source: 'thesvg', key } }),
        ),
      )
    }
  })
  it('keeps cloud provider mappings separate from a valid authored spec', () => {
    expect(validateDiagramSpec(CLOUD_ARCHITECTURE_SPEC).success).toBe(true)
    expect(CLOUD_ARCHITECTURE_VISUALS.gcp).toEqual({ source: 'thesvg', key: 'google-cloud' })
    expect(CLOUD_ARCHITECTURE_VISUALS.azure).toEqual({ source: 'thesvg', key: 'azure' })
  })
})
