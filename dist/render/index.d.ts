import { i as DiagramDocument, j as ResolvedScene } from '../layout-D79RqP5u.js';
import '../theme.js';

/** Only this encoder writes authored strings into SVG/XML. */
declare const escapeXml: (text: string) => string;
interface RenderOptions {
    theme?: 'light' | 'dark';
    background?: 'theme' | 'transparent';
    instanceId: string;
    fontCss?: string;
    /**
     * Render only these entity ids (gesture delta pass). Static chrome (defs,
     * grid, containers, lifelines, decisions, notices) is skipped so the string
     * stays small; the caller keeps it inside the same SVG as the baseline.
     */
    only?: {
        nodes?: ReadonlySet<string>;
        edges?: ReadonlySet<string>;
    };
    /**
     * Render everything except these entity ids (gesture baseline pass). Used to
     * keep the baseline free of the entities the delta pass redraws.
     */
    exclude?: {
        nodes?: ReadonlySet<string>;
        edges?: ReadonlySet<string>;
    };
    /**
     * Mark exact entity ids for semantic highlighting (viewer routes, reach,
     * cards). Parallel edges keep their own IDs and are marked individually.
     * `renderSvg` adds the matching style; callers of `renderSceneMarkup` add
     * `highlightStyle` to their own SVG.
     */
    highlight?: {
        nodes?: ReadonlySet<string>;
        edges?: ReadonlySet<string>;
    };
    /** Reading-only dimming (lens): these entities stay in the topology but are
     * rendered with `data-lens-dim` for display filtering. */
    dim?: ReadonlySet<string>;
}
/** Paints the entities marked by `RenderOptions.highlight`. */
declare const highlightStyle: (accent: string) => string;
declare function renderSceneMarkup(document: DiagramDocument, scene: ResolvedScene, options: RenderOptions): string;
declare function renderSvg(document: DiagramDocument, scene: ResolvedScene, options: RenderOptions): string;

export { type RenderOptions, escapeXml, highlightStyle, renderSceneMarkup, renderSvg };
