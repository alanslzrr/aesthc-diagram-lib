'use client'
import {
  DiagramCanvas,
  TooltipTheme,
  previewBounds
} from "../chunk-5JVFHWQP.js";
import "../chunk-L7R5VL4Y.js";
import {
  layoutDiagram
} from "../chunk-UHA2BW54.js";
import "../chunk-HN2RGNDH.js";
import {
  buildAdjacency,
  connectedIds,
  diagramEdges
} from "../chunk-BBMS4ALE.js";
import "../chunk-KKMUFXA6.js";
import "../chunk-5SZFDTLP.js";
import "../chunk-TGRGDAF2.js";

// src/diagram/Diagram.tsx
import { useId, useMemo, useState } from "react";
import { jsx } from "react/jsx-runtime";
var NO_VISUALS = {};
function Diagram({
  spec,
  visuals = NO_VISUALS,
  theme = "auto",
  fit = "natural",
  showGrid = true,
  ariaLabel = spec.caption,
  onSelectedNodeChange,
  className,
  style
}) {
  const instanceId = useId();
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  const [selected, setSelected] = useState(null);
  const { layout, view, adjacency, ids } = useMemo(() => {
    const layout2 = layoutDiagram(spec);
    return {
      layout: layout2,
      view: previewBounds(layout2),
      adjacency: buildAdjacency(diagramEdges(spec)),
      ids: new Set(layout2.nodes.map((node) => node.id))
    };
  }, [spec]);
  const present = (id) => id !== null && ids.has(id) ? id : null;
  const focusedNodeId = present(focused);
  const selectedNodeId = present(selected);
  const active = present(hovered) ?? focusedNodeId ?? selectedNodeId;
  const highlight = useMemo(
    () => active === null ? null : connectedIds(active, adjacency),
    [active, adjacency]
  );
  const select = (id) => {
    if (id === selectedNodeId) return;
    setSelected(id);
    onSelectedNodeChange?.(id);
  };
  const colors = theme === "host" ? void 0 : theme;
  return /* @__PURE__ */ jsx(
    "div",
    {
      "data-diagram-theme": colors,
      className: className ? `adl-diagram ${className}` : "adl-diagram",
      style,
      children: /* @__PURE__ */ jsx(TooltipTheme.Provider, { value: colors, children: /* @__PURE__ */ jsx(
        DiagramCanvas,
        {
          layout,
          view,
          fit,
          showGrid,
          highlight,
          activeNodeId: active,
          focusedNodeId,
          selectedNodeId,
          onTooltipNodeChange: (id, open) => setHovered((current) => open ? id : current === id ? null : current),
          onFocusNode: setFocused,
          onSelectNode: (id) => select(id === selectedNodeId ? null : id),
          onDismissNode: () => {
            setHovered(null);
            select(null);
          },
          instanceId,
          ariaLabel,
          nodeVisuals: visuals
        }
      ) })
    }
  );
}
export {
  Diagram
};
