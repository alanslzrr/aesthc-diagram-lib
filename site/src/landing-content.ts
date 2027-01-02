// Copy that only the landing page shows. It stays out of `content.ts`, which the
// playground downloads too.
import type { Localized } from './content'

export interface Feature {
  label: Localized
  detail: Localized
}

export const FEATURES: Feature[] = [
  {
    label: { en: 'Declarative specs', es: 'Specs declarativos' },
    detail: {
      en: 'content is data — layouts compute every coordinate and SVG path',
      es: 'el contenido es data — los layouts computan cada coordenada y path SVG',
    },
  },
  {
    label: { en: 'Localized', es: 'Localizado' },
    detail: {
      en: 'en/es specs share ids and topology; only the text differs',
      es: 'los specs en/es comparten ids y topología; solo cambia el texto',
    },
  },
  {
    label: { en: 'Theme-agnostic', es: 'Agnóstico al tema' },
    detail: {
      en: 'the canvas reads host CSS variables and inherits any design system',
      es: 'el canvas lee variables CSS del host y hereda cualquier design system',
    },
  },
  {
    label: { en: 'Tree-shakeable', es: 'Tree-shakeable' },
    detail: {
      en: 'subpath exports — a band-only consumer ships exactly one layout',
      es: 'exports por subpath — un consumidor de band embarca un solo layout',
    },
  },
  {
    label: { en: 'Accessible', es: 'Accesible' },
    detail: {
      en: 'keyboard-focusable nodes with descriptions; motion respects your OS',
      es: 'nodos enfocables por teclado con descripciones; el motion respeta tu OS',
    },
  },
  {
    label: { en: 'SSR-safe', es: 'SSR-safe' },
    detail: {
      en: 'no DOM measurement — every type renders on the server',
      es: 'sin medir el DOM — todos los tipos renderizan en el servidor',
    },
  },
]
