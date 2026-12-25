# @aesthc/diagram-lib

**Technical diagrams for React products, described as data and drawn with one visual language.**

The library comes from the need to show diagrams that look consistent with each other, follow the
theme of the application and stay up to date without being drawn by hand. Its main value is to turn a
short description into a finished diagram: the author states what the diagram contains, and the
library takes care of the layout and the appearance.

It is written in React and TypeScript and renders seven types of diagram as SVG. A diagram is
described by a typed, JSON-compatible specification. The library computes the geometry and draws it
in light and dark themes. It also provides validators for external input.
The host application controls the theme and the interaction state.

[Playground](https://alanslzrr.github.io/aesthc-diagram-lib/) · [Documentation](https://alanslzrr.github.io/aesthc-diagram-lib/docs/) · [API](https://alanslzrr.github.io/aesthc-diagram-lib/docs/api/) ·
[Integration guide for coding agents](https://alanslzrr.github.io/aesthc-diagram-lib/agents/)

![Sequence diagram of a checkout between a client, an API, a payment service and a database](https://raw.githubusercontent.com/alanslzrr/aesthc-diagram-lib/main/docs/images/sequence-light.png)

![State machine of an order, from creation to delivery or cancellation](https://raw.githubusercontent.com/alanslzrr/aesthc-diagram-lib/main/docs/images/state-machine-light.png)

Both images were rendered by the library.

## Diagram types

| `type`                                                  | Layout                                                                    | Relations     |
| ------------------------------------------------------- | ------------------------------------------------------------------------- | ------------- |
| [`band`](https://alanslzrr.github.io/aesthc-diagram-lib/docs/diagrams/band/)                   | Columns in authored order, with optional decisions                        | `edges`       |
| [`flowchart`](https://alanslzrr.github.io/aesthc-diagram-lib/docs/diagrams/flowchart/)         | Topological levels, top-down or left-right; cycles use an outer lane      | `edges`       |
| [`sequence`](https://alanslzrr.github.io/aesthc-diagram-lib/docs/diagrams/sequence/)           | Lifelines, activation bars and messages in authored order                 | `messages`    |
| [`state-machine`](https://alanslzrr.github.io/aesthc-diagram-lib/docs/diagrams/state-machine/) | States on an ellipse, with initial and final markers and self-transitions | `transitions` |
| [`er`](https://alanslzrr.github.io/aesthc-diagram-lib/docs/diagrams/er/)                       | Tables with typed fields and keys on a grid of up to three columns        | `relations`   |
| [`timeline`](https://alanslzrr.github.io/aesthc-diagram-lib/docs/diagrams/timeline/)           | Events above and below a central line in authored order                   | None          |
| [`swimlane`](https://alanslzrr.github.io/aesthc-diagram-lib/docs/diagrams/swimlane/)           | One lane per responsibility, columns in topological order                 | `edges`       |

## Installation

Version 0.3.0 is available on npm. It is an ESM package.

```bash
npm install @aesthc/diagram-lib@0.3.0
```

React and React DOM `^18.3.1 || ^19.0.0` are peer dependencies. Consumers need Node 20.19.0+. The
[support matrix](https://alanslzrr.github.io/aesthc-diagram-lib/docs/guides/support/) lists the tested combinations.

## Usage

`layoutDiagram` converts the specification into geometry, and `DiagramCanvas` draws it. The host
component owns the state of selection, focus and tooltips. This example shows a static diagram:

```tsx
import type { DiagramSpec } from '@aesthc/diagram-lib'
import { DiagramCanvas } from '@aesthc/diagram-lib/canvas'
import { layoutDiagram } from '@aesthc/diagram-lib/layouts'
import '@aesthc/diagram-lib/styles.css'

const spec: DiagramSpec = {
  type: 'flowchart',
  direction: 'left-right',
  caption: 'Request flow',
  legend: { main: 'Main path', branch: 'Alternative' },
  nodes: [
    { id: 'request', label: 'Request', description: 'Receives the request.' },
    { id: 'response', label: 'Response', description: 'Returns the response.' },
  ],
  edges: [{ id: 'reply', from: 'request', to: 'response', label: 'valid' }],
}

const ignore = () => {}

export function RequestFlow() {
  return (
    <DiagramCanvas
      layout={layoutDiagram(spec)}
      ariaLabel={spec.caption}
      instanceId="request-flow"
      nodeVisuals={{}}
      highlight={null}
      activeNodeId={null}
      focusedNodeId={null}
      selectedNodeId={null}
      onTooltipNodeChange={ignore}
      onFocusNode={ignore}
      onSelectNode={ignore}
      onDismissNode={ignore}
    />
  )
}
```

The host page must also define the theme variables. Without them the nodes have no fill or border
and the edge labels are covered in black. Tailwind CSS is not required.

<details>
<summary>Light theme variables</summary>

```css
:root {
  color-scheme: light;
  --background: #ffffff;
  --foreground: #0a0a0a;
  --card: #fafafa;
  --muted: #f2f2f2;
  --muted-foreground: #666666;
  --border: #eaeaea;
  --border-subtle: color-mix(in srgb, var(--border) 42%, transparent);
  --border-strong: color-mix(in srgb, var(--border) 88%, var(--foreground) 8%);
  --diagram-node-border: color-mix(in srgb, var(--foreground) 42%, var(--border));
  --diagram-structure: color-mix(in srgb, var(--foreground) 42%, var(--border));
  --diagram-node-fill: var(--card);
  --diagram-secondary-fill: color-mix(in srgb, var(--card) 55%, var(--background));
  --diagram-container-fill: color-mix(in srgb, var(--foreground) 2%, var(--background));
  --diagram-grid-opacity: 0.18;
  --diagram-main-tail-opacity: 0.62;
  --diagram-branch-tail-opacity: 0.48;
  --cobalt: #0070f3;
  --cobalt-ink: #0060df;
  --branch: #a66b21;
  --branch-ink: #8a6425;
  --ring: #0070f3;
}
```

</details>

The [theming guide](https://alanslzrr.github.io/aesthc-diagram-lib/docs/guides/theming/) contains the dark theme, the
[getting started page](https://alanslzrr.github.io/aesthc-diagram-lib/docs/getting-started/#first-diagram) an interactive example, and the
[React guide](https://alanslzrr.github.io/aesthc-diagram-lib/docs/guides/react/) the client boundary for Next.js.

## Validation

Specifications from outside the application must be validated before the layout:

```ts
import { validateDiagramSpec } from '@aesthc/diagram-lib/validation'

const result = validateDiagramSpec(input)
if (!result.success) console.error(result.issues)
// {"path":"/edges/0/to","code":"reference","message":"Unknown node: missing"}
```

1. A safety check rejects values that are not plain JSON: cycles, non-finite numbers, reserved keys
   and excessive depth.
2. A structural check compares the value with the [JSON Schemas](https://github.com/alanslzrr/aesthc-diagram-lib/tree/main/schemas)
   generated from the TypeScript types. The validators are compiled in advance, so Ajv is not a
   runtime dependency.
3. A semantic check verifies unique identifiers, references and ranges.

`assertDiagramSpec` throws instead of returning the issues. `validateLocalizedDiagram` also requires
that the English and Spanish versions have the same type, identifiers and relations.

## Optional entry points

| Import                    | Purpose                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `/registry`, `/showcase`  | Localized diagrams registered by key and an interactive presentation |
| `/viewer`, `/editor`      | Read-only viewer and visual editor with undo and measured layout     |
| `/export`, `/persistence` | File export, local storage and shared links                          |
| `/graph`, `/render`       | Graph queries and static SVG rendering                               |

## Development and tests

The repository requires Node 22.14+ and pnpm 10.29.3.

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm check
```

- `pnpm test` runs the unit tests with Vitest.
- `pnpm check` adds lint, formatting, type checks, drift checks of generated files, a performance
  test, the site build and a test of the packed tarball in an isolated project. That test compiles
  the example above and every TSX file in `examples/`.
- `pnpm test:e2e` runs Playwright in Chromium, Firefox, WebKit and emulated mobile browsers, after
  `pnpm exec playwright install`.

This file is generated from `scripts/docs/readme.template.md` with `pnpm docs:generate`.
See [CONTRIBUTING.md](https://github.com/alanslzrr/aesthc-diagram-lib/blob/main/CONTRIBUTING.md).

## Limitations

- The API is not stable before version 1.0. The `main` branch contains changes that are not
  released; see the [changelog](https://github.com/alanslzrr/aesthc-diagram-lib/blob/main/CHANGELOG.md).
- The layouts are not designed for arbitrarily large graphs or very long labels.
- The registry and the localized validation support English and Spanish only.
- A structural error can produce many issues, because the value is compared with all seven types.
- Shared links are compressed, not encrypted.

## Licence

[MIT](https://github.com/alanslzrr/aesthc-diagram-lib/blob/main/LICENSE), Copyright (c) 2026 Alan Salazar. Fonts and icons from third
parties are listed in [THIRD_PARTY_NOTICES.md](https://github.com/alanslzrr/aesthc-diagram-lib/blob/main/THIRD_PARTY_NOTICES.md).
