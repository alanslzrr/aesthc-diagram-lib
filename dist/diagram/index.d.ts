import * as react from 'react';
import { CSSProperties } from 'react';
import { D as DiagramSpec, a as DiagramNodeVisual } from '../layout-CnJdP6Oj.js';
import '../theme.js';

/**
 * `auto` is light, and dark inside an element with `data-theme="dark"` or the
 * class `dark`. `light` and `dark` fix the colors. `host` adds no colors: the
 * page defines the variables, as it does for `DiagramCanvas`.
 */
type DiagramTheme = 'auto' | 'light' | 'dark' | 'host';
interface DiagramProps {
    /** Trusted spec. Check external data with `validateDiagramSpec` first. */
    spec: DiagramSpec;
    /** Icons by node ID. */
    visuals?: Record<string, DiagramNodeVisual>;
    /** Source of the colors. Default: `auto`. */
    theme?: DiagramTheme;
    /** `natural` scrolls wide diagrams sideways; `contain` shrinks them. Default: `natural`. */
    fit?: 'natural' | 'contain';
    /** Dot grid behind the diagram. Default: true. */
    showGrid?: boolean;
    /** Accessible name. Default: the caption of the spec. */
    ariaLabel?: string;
    /** Runs when the reader selects a node, or clears the selection (`null`). */
    onSelectedNodeChange?: (id: string | null) => void;
    className?: string;
    style?: CSSProperties;
}
/** Draws a spec with layout, colors, tooltips, highlighting and selection included. */
declare function Diagram({ spec, visuals, theme, fit, showGrid, ariaLabel, onSelectedNodeChange, className, style, }: DiagramProps): react.JSX.Element;

export { Diagram, type DiagramProps, type DiagramTheme };
