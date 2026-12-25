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

[Playground]({{site}}) · [Documentation]({{site}}docs/) · [API]({{site}}docs/api/) ·
[Integration guide for coding agents]({{site}}agents/)

![Sequence diagram of a checkout between a client, an API, a payment service and a database]({{raw}}docs/images/sequence-light.png)

![State machine of an order, from creation to delivery or cancellation]({{raw}}docs/images/state-machine-light.png)

Both images were rendered by the library.

## Diagram types

| `type`                                                  | Layout                                                                    | Relations     |
| ------------------------------------------------------- | ------------------------------------------------------------------------- | ------------- |
| [`band`]({{site}}docs/diagrams/band/)                   | Columns in authored order, with optional decisions                        | `edges`       |
| [`flowchart`]({{site}}docs/diagrams/flowchart/)         | Topological levels, top-down or left-right; cycles use an outer lane      | `edges`       |
| [`sequence`]({{site}}docs/diagrams/sequence/)           | Lifelines, activation bars and messages in authored order                 | `messages`    |
| [`state-machine`]({{site}}docs/diagrams/state-machine/) | States on an ellipse, with initial and final markers and self-transitions | `transitions` |
| [`er`]({{site}}docs/diagrams/er/)                       | Tables with typed fields and keys on a grid of up to three columns        | `relations`   |
| [`timeline`]({{site}}docs/diagrams/timeline/)           | Events above and below a central line in authored order                   | None          |
| [`swimlane`]({{site}}docs/diagrams/swimlane/)           | One lane per responsibility, columns in topological order                 | `edges`       |

## Installation

{{availability}} It is an ESM package.

```bash
npm install {{name}}@{{version}}
```

React and React DOM `{{react}}` are peer dependencies. Consumers need Node {{node}}. The
[support matrix]({{site}}docs/guides/support/) lists the tested combinations.

## Usage

`layoutDiagram` converts the specification into geometry, and `DiagramCanvas` draws it. The host
component owns the state of selection, focus and tooltips. This example shows a static diagram:

{{example}}

The host page must also define the theme variables. Without them the nodes have no fill or border
and the edge labels are covered in black. Tailwind CSS is not required.

<details>
<summary>Light theme variables</summary>

{{theme}}

</details>

The [theming guide]({{site}}docs/guides/theming/) contains the dark theme, the
[getting started page]({{site}}docs/getting-started/#first-diagram) an interactive example, and the
[React guide]({{site}}docs/guides/react/) the client boundary for Next.js.

## Validation

Specifications from outside the application must be validated before the layout:

```ts
import { validateDiagramSpec } from '{{name}}/validation'

const result = validateDiagramSpec(input)
if (!result.success) console.error(result.issues)
// {{issue}}
```

1. A safety check rejects values that are not plain JSON: cycles, non-finite numbers, reserved keys
   and excessive depth.
2. A structural check compares the value with the [JSON Schemas]({{repository}}/tree/main/schemas)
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

The repository requires Node 22.14+ and pnpm {{pnpm}}.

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
See [CONTRIBUTING.md]({{repository}}/blob/main/CONTRIBUTING.md).

## Limitations

- The API is not stable before version 1.0. The `main` branch contains changes that are not
  released; see the [changelog]({{repository}}/blob/main/CHANGELOG.md).
- The layouts are not designed for arbitrarily large graphs or very long labels.
- The registry and the localized validation support English and Spanish only.
- A structural error can produce many issues, because the value is compared with all seven types.
- Shared links are compressed, not encrypted.

## Licence

[MIT]({{repository}}/blob/main/LICENSE), Copyright (c) 2026 Alan Salazar. Fonts and icons from third
parties are listed in [THIRD_PARTY_NOTICES.md]({{repository}}/blob/main/THIRD_PARTY_NOTICES.md).
