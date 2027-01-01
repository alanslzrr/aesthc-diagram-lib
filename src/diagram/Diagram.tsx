'use client'

import { useId, useMemo, useState, type CSSProperties } from 'react'

import { previewBounds } from '../canvas/bounds'
import { DiagramCanvas } from '../canvas/DiagramCanvas'
import { TooltipTheme } from '../canvas/tooltip'
import { buildAdjacency, connectedIds, diagramEdges } from '../layout'
import { layoutDiagram } from '../layouts'
import type { DiagramNodeVisual, DiagramSpec } from '../types'

/**
 * `auto` is light, and dark inside an element with `data-theme="dark"` or the
 * class `dark`. `light` and `dark` fix the colors. `host` adds no colors: the
 * page defines the variables, as it does for `DiagramCanvas`.
 */
export type DiagramTheme = 'auto' | 'light' | 'dark' | 'host'

export interface DiagramProps {
  /** Trusted spec. Check external data with `validateDiagramSpec` first. */
  spec: DiagramSpec
  /** Icons by node ID. */
  visuals?: Record<string, DiagramNodeVisual>
  /** Source of the colors. Default: `auto`. */
  theme?: DiagramTheme
  /** `natural` scrolls wide diagrams sideways; `contain` shrinks them. Default: `natural`. */
  fit?: 'natural' | 'contain'
  /** Dot grid behind the diagram. Default: true. */
  showGrid?: boolean
  /** Accessible name. Default: the caption of the spec. */
  ariaLabel?: string
  /** Runs when the reader selects a node, or clears the selection (`null`). */
  onSelectedNodeChange?: (id: string | null) => void
  className?: string
  style?: CSSProperties
}

const NO_VISUALS: Record<string, DiagramNodeVisual> = {}

/** Draws a spec with layout, colors, tooltips, highlighting and selection included. */
export function Diagram({
  spec,
  visuals = NO_VISUALS,
  theme = 'auto',
  fit = 'natural',
  showGrid = true,
  ariaLabel = spec.caption,
  onSelectedNodeChange,
  className,
  style,
}: DiagramProps) {
  const instanceId = useId()
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const { layout, view, adjacency, ids } = useMemo(() => {
    const layout = layoutDiagram(spec)
    return {
      layout,
      view: previewBounds(layout),
      adjacency: buildAdjacency(diagramEdges(spec)),
      ids: new Set(layout.nodes.map((node) => node.id)),
    }
  }, [spec])

  // A new spec can drop the node that was hovered, focused or selected.
  const present = (id: string | null) => (id !== null && ids.has(id) ? id : null)
  const focusedNodeId = present(focused)
  const selectedNodeId = present(selected)
  const active = present(hovered) ?? focusedNodeId ?? selectedNodeId
  const highlight = useMemo(
    () => (active === null ? null : connectedIds(active, adjacency)),
    [active, adjacency],
  )
  const select = (id: string | null) => {
    if (id === selectedNodeId) return
    setSelected(id)
    onSelectedNodeChange?.(id)
  }
  const colors = theme === 'host' ? undefined : theme

  return (
    <div
      data-diagram-theme={colors}
      className={className ? `adl-diagram ${className}` : 'adl-diagram'}
      style={style}
    >
      <TooltipTheme.Provider value={colors}>
        <DiagramCanvas
          layout={layout}
          view={view}
          fit={fit}
          showGrid={showGrid}
          highlight={highlight}
          activeNodeId={active}
          focusedNodeId={focusedNodeId}
          selectedNodeId={selectedNodeId}
          // The previous node can close after the next one has opened.
          onTooltipNodeChange={(id, open) =>
            setHovered((current) => (open ? id : current === id ? null : current))
          }
          onFocusNode={setFocused}
          onSelectNode={(id) => select(id === selectedNodeId ? null : id)}
          onDismissNode={() => {
            setHovered(null)
            select(null)
          }}
          instanceId={instanceId}
          ariaLabel={ariaLabel}
          nodeVisuals={visuals}
        />
      </TooltipTheme.Provider>
    </div>
  )
}
