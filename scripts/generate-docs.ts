import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { DEFAULT_LIGHT, DEFAULT_DARK } from '../site/src/lib/palette'
import { generatedApi } from './docs/exports'
import { minimalSpecs } from '../examples/specs'
import {
  diagramColorsCss,
  hostThemeCss,
  themeCss,
  themeSnippet,
  THEME_SNIPPET_START,
  THEME_SNIPPET_END,
  usageSnippet,
} from '../site/src/lib/code'
import { validateDiagramSpec } from '../src/validation'
const manifest = JSON.parse(readFileSync('package.json', 'utf8'))
const release = manifest.diagramRelease
if (!['candidate', 'stable'].includes(release.channel) || typeof release.npmAvailable !== 'boolean')
  throw new Error('Invalid diagramRelease metadata')
if (release.channel === 'stable' && !release.npmAvailable)
  throw new Error('Stable documentation requires verified npm availability')
const availability = release.npmAvailable
  ? `Version ${manifest.version} is available on npm.`
  : 'Release candidate—not yet available on npm. The command below is for the future release, not a working installation today.'
const check = process.argv.includes('--check')
function output(path: string, value: string) {
  if (check) {
    if (readFileSync(path, 'utf8') !== value) throw new Error(`Documentation drift: ${path}`)
  } else {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, value)
  }
}
/** Replace a marker-delimited region inside an otherwise hand-written document. */
function inject(path: string, markers: [string, string], value: string) {
  const source = readFileSync(path, 'utf8')
  const start = source.indexOf(markers[0])
  const end = source.indexOf(markers[1])
  if (start < 0 || end < start) throw new Error(`Missing snippet markers: ${path}`)
  output(path, source.slice(0, start) + value + source.slice(end + markers[1].length))
}
const titles: Record<string, string> = {
  band: 'Band',
  flowchart: 'Flowchart',
  sequence: 'Sequence',
  'state-machine': 'State machine',
  er: 'Entity relationship',
  timeline: 'Timeline',
  swimlane: 'Swimlane',
}
const types: Record<string, string> = {
  band: 'BandDiagramSpec',
  flowchart: 'FlowchartDiagramSpec',
  sequence: 'SequenceDiagramSpec',
  'state-machine': 'StateMachineDiagramSpec',
  er: 'ErDiagramSpec',
  timeline: 'TimelineDiagramSpec',
  swimlane: 'SwimlaneDiagramSpec',
}
for (const [type, spec] of Object.entries(minimalSpecs)) {
  const result = validateDiagramSpec(spec)
  if (!result.success) throw new Error(JSON.stringify(result.issues))
  const json = JSON.stringify(spec, null, 2) + '\n'
  output(`examples/${type}.json`, json)
  output(`examples/${type}.tsx`, usageSnippet(`example-${type}`, type, spec))
  const schema = JSON.parse(readFileSync(`schemas/${types[type]}.schema.json`, 'utf8'))
  const definitions = schema.definitions as Record<
    string,
    { properties?: Record<string, unknown>; required?: string[]; description?: string }
  >
  let fields = ''
  for (const [name, definition] of Object.entries(definitions)) {
    if (!definition.properties) continue
    fields += `\n## ${name}\n\n| Field | Required | Contract |\n|---|---|---|\n`
    for (const [key, property] of Object.entries(definition.properties)) {
      const field = property as Record<string, unknown>
      fields += `| \`${key}\` | ${definition.required?.includes(key) ? 'yes' : 'no'} | ${String(
        field.description ?? JSON.stringify(field),
      )
        .replaceAll('|', '\\|')
        .replaceAll('\n', ' ')} |\n`
    }
  }
  output(
    `docs/diagrams/${type}.md`,
    `# ${titles[type]} diagrams\n\nVersion ${manifest.version}. The minimal spec below is validated and its complete React\nexample is compiled against the package tarball. See [API](../api/index.md) for\ndefaults, [React](../guides/react.md) for state/SSR and [Theming](../guides/theming.md)\nfor required host variables. For richer localized examples use the public examples entrypoint.\n\n\`\`\`json\n${json}\`\`\`\n${fields}\n## Boundaries\n\nIDs must be unique; references must exist. Parallel relations need explicit IDs\nwhen their identity must survive reordering. Large graphs and very long labels\nneed host-specific testing. The declarative \`DiagramCanvas\` is render-only: it\ndoes not measure text or handle dragging. Editing is an opt-in entrypoint —\n\`@aesthc/diagram-lib/editor\` adds selection, movement, label editing, connections\nand undo with measured layout, as shown in the [editor guide](../guides/editor.md)\nand the [playground](https://alanslzrr.github.io/aesthc-diagram-lib/playground.html).\n`,
  )
}
const paletteBlock = (tokens: Record<string, string>) =>
  Object.entries(tokens)
    .map(
      ([key, value]) =>
        `  --palette-${key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())}: ${value};`,
    )
    .join('\n')
output(
  'site/src/generated/palette.css',
  `/* Generated from site/src/lib/palette.ts by pnpm docs:generate. */\n:root {\n${paletteBlock(DEFAULT_LIGHT)}\n}\n[data-theme='dark'] {\n${paletteBlock(DEFAULT_DARK)}\n}\n`,
)
// One contract feeds the live host stylesheet, the Theme Studio copy action,
// the documented snippet and the tarball-consumer fixture.
output('site/src/theme-tokens.css', hostThemeCss())
output('src/diagram/colors.css', diagramColorsCss(DEFAULT_LIGHT, DEFAULT_DARK))
output('tests/fixtures/package-consumer/theme-copy.css', themeCss(DEFAULT_LIGHT, DEFAULT_DARK))
inject(
  'docs/guides/theming.md',
  [THEME_SNIPPET_START, THEME_SNIPPET_END],
  themeSnippet(DEFAULT_LIGHT, DEFAULT_DARK),
)
output('docs/api/index.md', generatedApi(manifest))
const quick = usageSnippet('example-flowchart', 'flowchart', minimalSpecs.flowchart)
const intro = `# Getting started\n\nDocumentation for **${manifest.version}**. ${availability}\n\nReact \`^18.3.1 || ^19.0.0\`, ESM and Node 20.19+ are the declared consumer targets.\nSee the [support matrix](guides/support.md) for verification scope.\n\n## Installation\n\n\`\`\`bash\nnpm install @aesthc/diagram-lib@${manifest.version}\n\`\`\`\n\nUse your existing package manager; npm, pnpm, yarn and bun can install the same package.\nImport the stylesheet and define the host variables in [Theming](guides/theming.md).\nTailwind is not required.\n\n## First diagram\n\nThis complete example includes selection/focus state:\n\n\`\`\`tsx\n${quick}\`\`\`\n\n## Next steps\n\nFor Next App Router, add a client boundary as described in [React integration](guides/react.md).\nFor untrusted JSON, validate before rendering using the [API](api/index.md).\nAll seven examples are included in the package. A coding agent can start with\nthe [integration guide](agents/integrate.md), without installing extra tools.\n`
output('docs/getting-started.md', intro)
output(
  'site/src/generated/quick-start.ts',
  `// Generated by scripts/generate-docs.ts.\nexport const QUICK_START = ${JSON.stringify(quick)}\nexport const PACKAGE_VERSION = ${JSON.stringify(manifest.version)}\nexport const RELEASE = ${JSON.stringify({ ...release, version: manifest.version })} as const\n`,
)
/** Fill the `{{name}}` placeholders of the README template; unknown names fail. */
function fillReadme(values: Record<string, string>) {
  return readFileSync('scripts/docs/readme.template.md', 'utf8').replace(
    /\{\{(\w+)\}\}/g,
    (_, name: string) => {
      if (!(name in values)) throw new Error(`Unknown README placeholder: ${name}`)
      return values[name]
    },
  )
}
const unknownTarget = validateDiagramSpec({
  ...minimalSpecs.flowchart,
  edges: [{ from: minimalSpecs.flowchart.nodes[0].id, to: 'missing' }],
})
if (unknownTarget.success) throw new Error('The README validation example must fail')
output(
  'README.md',
  fillReadme({
    name: manifest.name,
    version: manifest.version,
    availability,
    react: manifest.peerDependencies.react,
    node: manifest.engines.node.replace('>=', '') + '+',
    pnpm: manifest.packageManager.split('@')[1],
    site: 'https://alanslzrr.github.io/aesthc-diagram-lib/',
    repository: 'https://github.com/alanslzrr/aesthc-diagram-lib',
    raw: 'https://raw.githubusercontent.com/alanslzrr/aesthc-diagram-lib/main/',
    example: '```tsx\n' + readFileSync('examples/minimal.tsx', 'utf8') + '```',
    theme: '```css\n' + themeCss(DEFAULT_LIGHT, DEFAULT_DARK).split('\n\n')[0] + '\n```',
    issue: JSON.stringify(unknownTarget.issues[0]),
  }),
)
console.log(
  check
    ? 'Examples, README and documentation are in sync'
    : 'Generated examples, README and documentation',
)
