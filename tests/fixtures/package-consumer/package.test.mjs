import assert from 'node:assert/strict'
import { readFileSync, realpathSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import * as core from '@aesthc/diagram-lib'
import * as registry from '@aesthc/diagram-lib/registry'
import { EXAMPLE_DIAGRAMS, registerExampleDiagrams } from '@aesthc/diagram-lib/examples'
import { layoutDiagram } from '@aesthc/diagram-lib/layouts'
import { DiagramCanvas, previewBounds } from '@aesthc/diagram-lib/canvas'
import { Diagram } from '@aesthc/diagram-lib/diagram'
import './docs-examples.test.mjs'
import './theme-contract.test.mjs'

const packageRoot = fileURLToPath(new URL('./node_modules/@aesthc/diagram-lib/', import.meta.url))
const manifest = JSON.parse(readFileSync(resolve(packageRoot, 'package.json'), 'utf8'))
const example = Object.values(EXAMPLE_DIAGRAMS)[0]

test('imports resolve inside the installed tarball, not the source workspace', () => {
  const installed = realpathSync(packageRoot)
  const entry = realpathSync(fileURLToPath(import.meta.resolve('@aesthc/diagram-lib')))
  assert.ok(installed.startsWith(realpathSync(resolve('node_modules')) + sep))
  assert.ok(entry.startsWith(installed + sep))
  assert.equal(entry, resolve(installed, 'dist/index.js'))
})

test('root and registry expose the same registry implementation', () => {
  for (const name of Object.keys(registry)) {
    assert.equal(core[name], registry[name], `${name} must not be bundled twice`)
  }
})

test('examples registered from their entrypoint are visible through root and registry', () => {
  registerExampleDiagrams()
  for (const [key, registration] of Object.entries(EXAMPLE_DIAGRAMS)) {
    for (const reader of [core, registry]) {
      assert.equal(reader.hasDiagram(key), true, `${key} must be visible across entrypoints`)
      assert.equal(reader.getDiagram(key, 'en'), registration.diagram.en)
      assert.equal(reader.getDiagram(key, 'es-MX'), registration.diagram.es)
      assert.deepEqual(reader.getDiagramVisuals(key), registration.visuals ?? {})
      assert.ok(reader.getDiagramKeys().includes(key))
    }
  }
})

test('Diagram renders every example from its spec alone', () => {
  for (const { diagram } of Object.values(EXAMPLE_DIAGRAMS)) {
    const markup = renderToStaticMarkup(createElement(Diagram, { spec: diagram.en }))
    assert.ok(markup.startsWith('<div data-diagram-theme="auto" class="adl-diagram">'))
    assert.ok(markup.includes('data-node-id='))
  }
  const entry = resolve(packageRoot, 'dist/diagram/index.js')
  assert.match(readFileSync(entry, 'utf8'), /^['"]use client['"]/)
})

test('registration and replacement work in both directions across entrypoints', () => {
  core.registerDiagram('consumer-root', example)
  assert.equal(registry.getDiagram('consumer-root', 'en'), example.diagram.en)

  registry.registerDiagram('consumer-subpath', example)
  assert.equal(core.getDiagram('consumer-subpath', 'es'), example.diagram.es)

  const replacement = {
    ...example,
    diagram: {
      en: { ...example.diagram.en, caption: 'Replacement caption' },
      es: example.diagram.es,
    },
  }
  registry.registerDiagrams({ 'consumer-root': replacement })
  assert.equal(core.getDiagram('consumer-root', 'en').caption, 'Replacement caption')
  assert.equal(core.getDiagramEntry('consumer-root'), registry.getDiagramEntry('consumer-root'))
})

test('showcase renders a diagram registered by the consumer through the root entrypoint', async () => {
  const key = 'consumer-showcase'
  core.registerDiagram(key, example)
  const { DiagramShowcase } = await import('@aesthc/diagram-lib/showcase')
  const html = renderToStaticMarkup(
    createElement(DiagramShowcase, {
      entries: [{ key, title: 'Consumer diagram', description: 'Registered outside showcase' }],
    }),
  )
  assert.ok(html.includes('data-diagram-panel'))
  assert.ok(html.includes(example.diagram.en.caption))
})

test('every declared runtime and type export is present in the tarball', async () => {
  for (const [subpath, conditions] of Object.entries(manifest.exports)) {
    if (subpath === './fonts/*') {
      for (const name of ['geist-sans.woff2', 'geist-mono.woff2']) {
        const path = fileURLToPath(import.meta.resolve(`${manifest.name}/fonts/${name}`))
        assert.ok(statSync(path).size > 0)
      }
      continue
    }
    const targets = typeof conditions === 'string' ? [conditions] : Object.values(conditions)
    for (const target of targets) {
      const file = statSync(resolve(packageRoot, target))
      assert.ok(file.isFile(), `${subpath}: ${target}`)
      // A types-only entrypoint may intentionally emit an empty runtime module.
      if (target.endsWith('.d.ts') || target.endsWith('.css')) {
        assert.ok(file.size > 0, `${subpath}: ${target} must not be empty`)
      }
    }
    const specifier = subpath === '.' ? manifest.name : `${manifest.name}/${subpath.slice(2)}`
    if (subpath.endsWith('.css')) {
      const css = readFileSync(fileURLToPath(import.meta.resolve(specifier)), 'utf8')
      assert.match(
        css,
        subpath === './styles.css'
          ? /@layer diagram-lib/
          : subpath === './viewer.css'
            ? /adl-viewer/
            : /adl-editor/,
      )
    } else {
      await import(specifier)
    }
  }
})

test('interactive public entrypoints retain their client directives', () => {
  for (const entry of ['canvas', 'showcase', 'editor', 'viewer']) {
    const code = readFileSync(
      fileURLToPath(import.meta.resolve(`${manifest.name}/${entry}`)),
      'utf8',
    )
    assert.match(code, /^['"]use client['"]/)
  }
})

test('package CSS resolves bundled Geist assets and preserves host font tokens', () => {
  const css = readFileSync(resolve(packageRoot, 'dist/styles.css'), 'utf8')
  for (const name of ['geist-sans.woff2', 'geist-mono.woff2']) {
    assert.ok(css.includes(`fonts/${name}`))
    const bytes = readFileSync(resolve(packageRoot, 'dist/fonts', name))
    assert.equal(bytes.subarray(0, 4).toString(), 'wOF2')
    assert.ok(bytes.length > 1000)
  }
  for (const token of ['--diagram-font-sans', '--diagram-font-display', '--diagram-font-mono'])
    assert.ok(css.includes(token))
  assert.ok(!css.includes('fonts.googleapis.com'))
})

test('selected brand entrypoint and cloud examples render from the installed tarball', async () => {
  const { BrandIcon } = await import('@aesthc/diagram-lib/icons')
  const { CLOUD_ARCHITECTURE_SPEC, CLOUD_ARCHITECTURE_VISUALS } =
    await import('@aesthc/diagram-lib/examples')
  const { DiagramCanvas } = await import('@aesthc/diagram-lib/canvas')
  const { layoutDiagram } = await import('@aesthc/diagram-lib/layouts')
  const html = renderToStaticMarkup(createElement(BrandIcon, { name: 'yarn' }))
  assert.ok(html.includes('#2c8ebb'))
  assert.ok(!html.includes('<style'))
  const canvas = renderToStaticMarkup(
    createElement(DiagramCanvas, {
      layout: layoutDiagram(CLOUD_ARCHITECTURE_SPEC),
      highlight: null,
      activeNodeId: null,
      instanceId: 'consumer-cloud',
      ariaLabel: CLOUD_ARCHITECTURE_SPEC.caption,
      nodeVisuals: CLOUD_ARCHITECTURE_VISUALS,
      onTooltipNodeChange() {},
      onFocusNode() {},
      onSelectNode() {},
      onDismissNode() {},
    }),
  )
  assert.ok(canvas.includes('Google Cloud'))
  assert.ok(canvas.includes('Microsoft Azure'))
  assert.ok(canvas.includes('fill="#'))
})

test('installed architecture examples render localized service flows through public exports', async () => {
  const { ARCHITECTURE_EXAMPLES } = await import('@aesthc/diagram-lib/examples')
  const { layoutDiagram } = await import('@aesthc/diagram-lib/layouts')
  const { DiagramCanvas } = await import('@aesthc/diagram-lib/canvas')
  const { validateDiagramSpec } = await import('@aesthc/diagram-lib/validation')
  assert.deepEqual(Object.keys(ARCHITECTURE_EXAMPLES), ['documents', 'orders', 'delivery'])
  for (const [key, example] of Object.entries(ARCHITECTURE_EXAMPLES)) {
    for (const locale of ['en', 'es']) {
      const spec = example.diagram[locale]
      assert.equal(validateDiagramSpec(spec).success, true)
      const markup = renderToStaticMarkup(
        createElement(DiagramCanvas, {
          layout: layoutDiagram(spec),
          highlight: null,
          activeNodeId: null,
          instanceId: `consumer-${key}-${locale}`,
          ariaLabel: spec.caption,
          nodeVisuals: example.visuals,
          onTooltipNodeChange() {},
          onFocusNode() {},
          onSelectNode() {},
          onDismissNode() {},
        }),
      )
      assert.ok(markup.includes(spec.nodes[0].label))
      assert.ok(markup.includes(spec.nodes[0].sublabel))
      assert.ok(example.sources.length > 0)
    }
  }
})

test('editor core, graph and canonical export work from the installed package', async () => {
  const { createDocument, createEditorStore, serializeDocument } =
    await import('@aesthc/diagram-lib/editor-core')
  const { graphSnapshot, findRoute } = await import('@aesthc/diagram-lib/graph')
  const { exportDocument } = await import('@aesthc/diagram-lib/export')
  const result = createDocument(
    {
      type: 'graph',
      caption: 'Consumer editor',
      legend: { main: 'Main', branch: 'Branch' },
      nodes: [
        { id: 'a', label: 'A', description: '' },
        { id: 'b', label: 'B', description: '' },
      ],
      edges: [{ id: 'ab', from: 'a', to: 'b' }],
    },
    { id: 'consumer-editor', locale: 'en' },
  )
  assert.equal(result.ok, true)
  const store = createEditorStore({
    document: result.value,
    permissions: { edit: true, save: true, export: true },
  })
  assert.deepEqual(findRoute(graphSnapshot(result.value), 'a', 'b').value.edgeIds, ['ab'])
  const exported = await exportDocument(store.getSnapshot().document, {
    format: 'json',
    scope: { type: 'document' },
    theme: 'light',
    quality: 'edit',
    background: 'theme',
    scale: 1,
    includeSource: false,
    metadata: 'minimal',
  })
  assert.equal(exported.ok, true)
  assert.equal(new TextDecoder().decode(exported.value.bytes), serializeDocument(result.value))
  store.dispose()
})

test('editor entry and core extensions resolve from the installed package', async () => {
  const editor = await import('@aesthc/diagram-lib/editor')
  for (const name of [
    'EditorRoot',
    'EditorSurface',
    'EditorToolbar',
    'EditorInspector',
    'EditorOutline',
    'EditorStatus',
    'useEditorStore',
  ])
    assert.equal(typeof editor[name], 'function', `missing editor export ${name}`)
  const { createDocument, exportLegacySpec, relayoutScene, createEditorStore } =
    await import('@aesthc/diagram-lib/editor-core')
  const flowchart = createDocument(
    {
      type: 'flowchart',
      caption: 'Legacy export',
      legend: { main: 'Main', branch: 'Branch' },
      nodes: [{ id: 'a', label: 'A', description: '' }],
      edges: [],
    },
    { id: 'legacy-consumer', locale: 'en' },
  )
  assert.equal(flowchart.ok, true)
  const exported = exportLegacySpec(flowchart.value)
  assert.equal(exported.ok, true)
  assert.equal(exported.value.spec.type, 'flowchart')
  assert.equal(exported.value.losses[0].path, '/locale')
  const graph = createDocument(
    {
      type: 'graph',
      caption: 'Relayout',
      legend: { main: 'Main', branch: 'Branch' },
      nodes: [
        { id: 'a', label: 'A', description: '' },
        { id: 'b', label: 'B', description: '' },
      ],
      edges: [],
    },
    { id: 'relayout-consumer', locale: 'en' },
  )
  assert.equal(graph.ok, true)
  const relaid = relayoutScene(graph.value)
  assert.equal(relaid.ok, true)
  assert.equal(relaid.value.mode, 'manual')
  const store = createEditorStore({
    document: graph.value,
    permissions: { edit: true, save: true, export: true },
  })
  store.setPermissions({ edit: false, save: true, export: true })
  const blocked = store.dispatch({
    id: 'blocked',
    label: 'Move',
    expectedRevision: 0,
    commands: [{ type: 'nodes.move', positions: { a: { x: 10, y: 10 } } }],
  })
  assert.equal(blocked.status, 'rejected')
  store.dispose()
})

test('structured replacements require exhaustive mappings in the installed package', async () => {
  const { createDocument, createEditorStore, getAdapter } =
    await import('@aesthc/diagram-lib/editor-core')
  const created = createDocument(
    {
      type: 'band',
      caption: 'Mapping',
      legend: { main: 'Main', branch: 'Branch' },
      bands: [{ title: 'Before' }],
      nodes: [
        { id: 'a', label: 'A', description: '', band: 0 },
        { id: 'b', label: 'B', description: '', band: 0 },
      ],
      edges: [{ id: 'ab', from: 'a', to: 'b' }],
    },
    { id: 'mapping-consumer', locale: 'en' },
  )
  assert.equal(created.ok, true)
  const adapter = getAdapter('band')
  const operation = {
    type: 'bands.replace',
    bands: [{ title: 'After' }],
    assignments: { a: 0 },
    removeNodeIds: [],
  }
  const invalid = adapter.editStructure(created.value.spec, operation)
  assert.equal(invalid.ok, false)
  assert.equal(invalid.diagnostics[0].code, 'structure.mapping.incomplete')
  const valid = adapter.editStructure(created.value.spec, { ...operation, removeNodeIds: ['b'] })
  assert.equal(valid.ok, true)
  const store = createEditorStore({
    document: created.value,
    permissions: { edit: true, save: true, export: true },
  })
  try {
    assert.equal(
      store.dispatch({
        id: 'mapping',
        label: 'Replace bands',
        expectedRevision: 0,
        commands: [{ type: 'spec.replace', spec: valid.value, references: 'prune-references' }],
      }).status,
      'committed',
    )
    assert.deepEqual(adapter.nodeIds(store.getSnapshot().document.spec), ['a'])
    assert.equal(store.undo().status, 'committed')
    assert.deepEqual(store.getSnapshot().document.spec, created.value.spec)
    assert.equal(store.getSnapshot().canUndo, false)
    assert.equal(store.redo().status, 'committed')
    assert.equal(adapter.edges(store.getSnapshot().document.spec).length, 0)
  } finally {
    store.dispose()
  }
})

test('canvas presentation contract: showGrid, fit, view and previewBounds', () => {
  const layout = layoutDiagram(example.diagram.en)
  const bounds = previewBounds(layout)
  assert.ok(bounds.width > 0 && bounds.height > 0)
  const base = {
    layout,
    highlight: null,
    activeNodeId: null,
    focusedNodeId: null,
    selectedNodeId: null,
    onTooltipNodeChange: () => {},
    onFocusNode: () => {},
    onSelectNode: () => {},
    onDismissNode: () => {},
    instanceId: 'contract',
    ariaLabel: 'contract',
    nodeVisuals: {},
  }
  const defaults = renderToStaticMarkup(createElement(DiagramCanvas, base))
  assert.ok(defaults.includes(`viewBox="0 0 ${layout.width} ${layout.height}"`))
  assert.ok(defaults.includes('data-diagram-grid'))
  const framed = renderToStaticMarkup(
    createElement(DiagramCanvas, { ...base, showGrid: false, fit: 'contain', view: bounds }),
  )
  assert.ok(!framed.includes('data-diagram-grid'))
  assert.ok(framed.includes(`viewBox="${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}"`))
  assert.ok(framed.includes('min-width:0'))
})

test('two packaged viewers resolve the same custom typeKey with isolated registries', async () => {
  const { createDocument, createRendererRegistry } = await import('@aesthc/diagram-lib/editor-core')
  const { DiagramViewer } = await import('@aesthc/diagram-lib/viewer')
  const made = createDocument(
    {
      type: 'graph',
      caption: 'Isolated viewer',
      legend: { main: 'Main', branch: 'Branch' },
      nodes: [
        {
          id: 'custom',
          label: 'Custom',
          description: '',
          renderer: { typeKey: 'badge', data: { label: 'A' } },
        },
      ],
      edges: [],
    },
    { id: 'isolated-viewer', locale: 'en' },
  )
  assert.equal(made.ok, true)
  const badge = (color) => ({
    typeKey: 'badge',
    validate: (data) => ({ ok: true, diagnostics: [], value: data }),
    measure: () => ({ width: 120, height: 40 }),
    renderSvg: (_data, context) =>
      `<g data-instance-color="${color}"><rect x="${context.x}" y="${context.y}" width="120" height="40"/></g>`,
  })
  const first = createRendererRegistry()
  const second = createRendererRegistry()
  assert.equal(first.register(badge('red')).ok, true)
  assert.equal(second.register(badge('blue')).ok, true)
  const one = renderToStaticMarkup(
    createElement(DiagramViewer, { document: made.value, registry: first }),
  )
  const two = renderToStaticMarkup(
    createElement(DiagramViewer, { document: made.value, registry: second }),
  )
  assert.ok(one.includes('data-instance-color="red"'))
  assert.ok(!one.includes('data-instance-color="blue"'))
  assert.ok(two.includes('data-instance-color="blue"'))
  assert.ok(!two.includes('data-instance-color="red"'))
  // Without a registry the viewer reports the unavailable custom node instead
  // of drawing an ordinary card in its place.
  const bare = renderToStaticMarkup(createElement(DiagramViewer, { document: made.value }))
  assert.ok(bare.includes('data-renderer-missing="badge"'))
})
