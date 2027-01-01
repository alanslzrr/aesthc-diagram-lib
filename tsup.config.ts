import { defineConfig } from 'tsup'

export default defineConfig({
  // Public subpaths share internal ESM chunks so registry state has one owner
  // per package installation. Standalone bundles would duplicate its Map.
  entry: {
    index: 'src/index.ts',
    'editor-core/index': 'src/editor-core/index.ts',
    'editor/index': 'src/editor/index.tsx',
    'viewer/index': 'src/viewer/index.tsx',
    'graph/index': 'src/graph/index.ts',
    'export/index': 'src/export/index.ts',
    'persistence/index': 'src/persistence/index.ts',
    'render/index': 'src/render/index.ts',

    'icons/index': 'src/brand-icons/index.tsx',
    'canvas/index': 'src/canvas/index.ts',
    'diagram/index': 'src/diagram/index.ts',
    'layouts/index': 'src/layouts/index.ts',
    'layouts/band': 'src/layouts/band.ts',
    registry: 'src/registry.ts',
    'validation/index': 'src/validation/index.ts',
    types: 'src/types.ts',
    theme: 'src/theme.ts',
    layout: 'src/layout.ts',
    examples: 'src/examples.ts',
    'showcase/index': 'src/showcase/index.ts',
  },
  format: ['esm'],
  dts: true,
  outDir: 'dist',
  // Remove obsolete hashed chunks; build:css regenerates styles after tsup.
  clean: true,
  splitting: true,
  sourcemap: false,
  external: [
    'react',
    'react-dom',
    'react/jsx-runtime',
    'react-dom/server',
    '@phosphor-icons/react',
    '@radix-ui/react-tooltip',
  ],
  outExtension: () => ({ js: '.js' }),
})
