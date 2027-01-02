"use client";
import "../chunk-HZ7KK4MP.js";
import "../chunk-3KLNACYP.js";
import {
  compareDocuments,
  findReach,
  findRoute,
  graphSnapshot,
  relationsOf,
  searchNodes
} from "../chunk-2G75Q7WG.js";
import {
  downloadArtifact,
  exportCard,
  exportDocument,
  exportStoryWebm,
  webmCapability
} from "../chunk-GOTCT6QO.js";
import {
  validateDeploymentProfile
} from "../chunk-NWFAZXNB.js";
import {
  createCanvasTextMeasurer,
  resolveDocument
} from "../chunk-ETOVR7LU.js";
import "../chunk-UHA2BW54.js";
import "../chunk-HN2RGNDH.js";
import "../chunk-UKKTZNGD.js";
import "../chunk-BBMS4ALE.js";
import {
  canonical,
  failure,
  success
} from "../chunk-QWYSRMUP.js";
import "../chunk-UHROM3FO.js";
import {
  escapeXml,
  highlightStyle,
  renderSvg
} from "../chunk-IGDA4BRI.js";
import "../chunk-KKMUFXA6.js";
import "../chunk-5SZFDTLP.js";
import "../chunk-TGRGDAF2.js";

// src/viewer/DiagramViewer.tsx
import { useEffect as useEffect2, useId as useId2, useMemo as useMemo3, useRef as useRef4, useState as useState3 } from "react";

// src/viewer/Evidence.tsx
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function Evidence({ document: document2, entity, profile, onSelect, t }) {
  const entries = entity ? entity.kind === "node" ? document2.metadata.nodes[entity.id]?.evidence ?? [] : document2.metadata.edges[entity.id]?.evidence ?? [] : [];
  return /* @__PURE__ */ jsxs("div", { className: "adl-viewer-evidence", children: [
    /* @__PURE__ */ jsx("h4", { children: t("Evidence", "Evidencia") }),
    !entity ? /* @__PURE__ */ jsx("p", { className: "adl-viewer-muted", children: t("Select an entity.", "Selecciona una entidad.") }) : entries.length === 0 ? /* @__PURE__ */ jsx("p", { className: "adl-viewer-muted", children: t("No declared evidence.", "Sin evidencia declarada.") }) : /* @__PURE__ */ jsx("ul", { className: "adl-viewer-evidence-list", children: entries.map((entry) => /* @__PURE__ */ jsxs("li", { children: [
      /* @__PURE__ */ jsx("span", { className: "adl-viewer-mono", children: entry.id }),
      " ",
      /* @__PURE__ */ jsxs("span", { className: "adl-viewer-muted", children: [
        entry.repository.replace(/^https:\/\//, ""),
        " \xB7 ",
        entry.path,
        ":",
        entry.startLine,
        "-",
        entry.endLine
      ] }),
      " ",
      /* @__PURE__ */ jsx("span", { className: "adl-viewer-evidence-status", children: t("declared", "declarada") })
    ] }, entry.id)) }),
    profile?.enabled && /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("h4", { children: t("Deployment profile", "Perfil de despliegue") }),
      /* @__PURE__ */ jsx("p", { className: "adl-viewer-muted", children: t(
        `${profile.facts.nodes} nodes \xB7 ${profile.facts.regions} regions \xB7 ${profile.facts.crossRegionEdges} cross-region edges`,
        `${profile.facts.nodes} nodos \xB7 ${profile.facts.regions} regiones \xB7 ${profile.facts.crossRegionEdges} relaciones entre regiones`
      ) }),
      profile.diagnostics.length === 0 ? /* @__PURE__ */ jsx("p", { className: "adl-viewer-muted", role: "status", children: t("No profile issues.", "Sin incidencias del perfil.") }) : /* @__PURE__ */ jsx("ul", { className: "adl-viewer-profile-diagnostics", role: "list", children: profile.diagnostics.map((diagnostic, index) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: () => diagnostic.subject && onSelect({ kind: diagnostic.subject.kind, id: diagnostic.subject.id }),
          children: [
            /* @__PURE__ */ jsx("span", { className: "adl-viewer-mono", children: diagnostic.code }),
            " ",
            diagnostic.subject ? `${diagnostic.subject.kind}:${diagnostic.subject.id}` : ""
          ]
        }
      ) }, `${diagnostic.code}-${diagnostic.subject?.id ?? index}`)) })
    ] })
  ] });
}

// src/viewer/Finder.tsx
import { useId, useMemo, useRef, useState } from "react";
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
function Finder({ graph, label, onSelect, placeholder, disabled }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const listId = useId();
  const results = useMemo(() => searchNodes(graph, query, 8), [graph, query]);
  const open = query.length > 0 && results.length > 0;
  function choose(nodeId) {
    onSelect(nodeId);
    setQuery("");
    setActive(0);
    input.current?.focus();
  }
  function onKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && results.length) {
      event.preventDefault();
      choose(results[active]?.id ?? results[0].id);
    } else if (event.key === "Escape") {
      setQuery("");
      setActive(0);
    }
  }
  return /* @__PURE__ */ jsxs2("div", { className: "adl-viewer-finder", children: [
    /* @__PURE__ */ jsx2(
      "input",
      {
        ref: input,
        role: "combobox",
        "aria-label": label,
        "aria-expanded": open,
        "aria-controls": open ? listId : void 0,
        "aria-activedescendant": open ? `${listId}-option-${active}` : void 0,
        "aria-autocomplete": "list",
        value: query,
        disabled,
        placeholder,
        onChange: (event) => {
          setQuery(event.target.value);
          setActive(0);
        },
        onKeyDown
      }
    ),
    open && /* @__PURE__ */ jsx2("ul", { className: "adl-viewer-finder-results", id: listId, role: "listbox", "aria-label": label, children: results.map((result, index) => /* @__PURE__ */ jsxs2(
      "li",
      {
        id: `${listId}-option-${index}`,
        role: "option",
        "aria-selected": index === active,
        className: index === active ? "adl-viewer-active" : void 0,
        onClick: () => choose(result.id),
        onMouseEnter: () => setActive(index),
        children: [
          /* @__PURE__ */ jsx2("span", { children: result.label }),
          /* @__PURE__ */ jsxs2("span", { className: "adl-viewer-finder-meta", children: [
            result.id,
            result.kind ? ` \xB7 ${result.kind}` : ""
          ] })
        ]
      },
      result.id
    )) }),
    query.length > 0 && results.length === 0 && /* @__PURE__ */ jsxs2("p", { className: "adl-viewer-finder-empty", role: "status", children: [
      "No matches for \u201C",
      query,
      "\u201D."
    ] })
  ] });
}

// src/viewer/Inspector.tsx
import { jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
var safeScheme = /^(https?:|mailto:)/i;
function safeLinks(links) {
  return (links ?? []).filter((link) => safeScheme.test(link.href) && !/["<>]/.test(link.href));
}
function Inspector({ document: document2, graph, entity, onSelect, t }) {
  if (!entity)
    return /* @__PURE__ */ jsx3("div", { className: "adl-viewer-inspector adl-viewer-inspector-empty", children: t("Select an entity to inspect.", "Selecciona una entidad para inspeccionarla.") });
  const labelOf = (id) => graph.nodes.find((node2) => node2.id === id)?.label ?? id;
  if (entity.kind === "edge") {
    const edge = graph.edges.find((candidate) => candidate.id === entity.id);
    if (!edge)
      return /* @__PURE__ */ jsx3("div", { className: "adl-viewer-inspector", children: /* @__PURE__ */ jsx3("p", { role: "status", children: t(
        "This relation is no longer in the document.",
        "Esta relaci\xF3n ya no est\xE1 en el documento."
      ) }) });
    const metadata2 = document2.metadata.edges[edge.id];
    const links2 = safeLinks(metadata2?.links);
    return /* @__PURE__ */ jsxs3("div", { className: "adl-viewer-inspector", children: [
      /* @__PURE__ */ jsx3("h3", { children: /* @__PURE__ */ jsx3("span", { className: "adl-viewer-mono", children: edge.id }) }),
      /* @__PURE__ */ jsxs3("p", { children: [
        labelOf(edge.from),
        " ",
        /* @__PURE__ */ jsx3("span", { "aria-hidden": "true", children: "\u2192" }),
        " ",
        labelOf(edge.to)
      ] }),
      edge.label ? /* @__PURE__ */ jsxs3("p", { className: "adl-viewer-muted", children: [
        t("Label:", "Etiqueta:"),
        " ",
        edge.label
      ] }) : null,
      edge.variant ? /* @__PURE__ */ jsx3("p", { className: "adl-viewer-muted", children: edge.variant }) : null,
      links2.length > 0 && /* @__PURE__ */ jsx3("ul", { className: "adl-viewer-links", children: links2.map((link) => /* @__PURE__ */ jsx3("li", { children: /* @__PURE__ */ jsx3("a", { href: link.href, target: "_blank", rel: "noreferrer", children: link.label }) }, link.href)) })
    ] });
  }
  const node = graph.nodes.find((candidate) => candidate.id === entity.id);
  if (!node)
    return /* @__PURE__ */ jsx3("div", { className: "adl-viewer-inspector", children: /* @__PURE__ */ jsx3("p", { role: "status", children: t(
      "This entity is no longer in the document.",
      "Esta entidad ya no est\xE1 en el documento."
    ) }) });
  const metadata = document2.metadata.nodes[node.id];
  const links = safeLinks(metadata?.links);
  const relations = relationsOf(graph, node.id);
  const incoming = relations.ok ? relations.value.incoming : [];
  const outgoing = relations.ok ? relations.value.outgoing : [];
  return /* @__PURE__ */ jsxs3("div", { className: "adl-viewer-inspector", children: [
    /* @__PURE__ */ jsx3("h3", { children: node.label }),
    /* @__PURE__ */ jsx3("p", { className: "adl-viewer-mono adl-viewer-id", children: node.id }),
    node.kind ? /* @__PURE__ */ jsx3("p", { className: "adl-viewer-kind", children: node.kind }) : null,
    node.description ? /* @__PURE__ */ jsx3("p", { children: node.description }) : null,
    metadata?.roles?.length ? /* @__PURE__ */ jsxs3("p", { className: "adl-viewer-muted", children: [
      t("Roles:", "Roles:"),
      " ",
      metadata.roles.join(", ")
    ] }) : null,
    links.length > 0 && /* @__PURE__ */ jsx3("ul", { className: "adl-viewer-links", children: links.map((link) => /* @__PURE__ */ jsx3("li", { children: /* @__PURE__ */ jsx3("a", { href: link.href, target: "_blank", rel: "noreferrer", children: link.label }) }, link.href)) }),
    /* @__PURE__ */ jsx3("h4", { children: t("Incoming", "Entrantes") }),
    incoming.length === 0 ? /* @__PURE__ */ jsx3("p", { className: "adl-viewer-muted", children: t("None.", "Ninguna.") }) : /* @__PURE__ */ jsx3("ul", { className: "adl-viewer-relations", children: incoming.map((relation) => /* @__PURE__ */ jsx3("li", { children: /* @__PURE__ */ jsxs3("button", { type: "button", onClick: () => onSelect({ kind: "edge", id: relation.edgeId }), children: [
      /* @__PURE__ */ jsx3("span", { children: labelOf(relation.from) }),
      /* @__PURE__ */ jsx3("span", { className: "adl-viewer-mono", children: relation.edgeId })
    ] }) }, relation.edgeId)) }),
    /* @__PURE__ */ jsx3("h4", { children: t("Outgoing", "Salientes") }),
    outgoing.length === 0 ? /* @__PURE__ */ jsx3("p", { className: "adl-viewer-muted", children: t("None.", "Ninguna.") }) : /* @__PURE__ */ jsx3("ul", { className: "adl-viewer-relations", children: outgoing.map((relation) => /* @__PURE__ */ jsx3("li", { children: /* @__PURE__ */ jsxs3("button", { type: "button", onClick: () => onSelect({ kind: "edge", id: relation.edgeId }), children: [
      /* @__PURE__ */ jsx3("span", { children: labelOf(relation.to) }),
      /* @__PURE__ */ jsx3("span", { className: "adl-viewer-mono", children: relation.edgeId })
    ] }) }, relation.edgeId)) })
  ] });
}

// src/viewer/Minimap.tsx
import { useMemo as useMemo2, useRef as useRef2 } from "react";
import { jsx as jsx4, jsxs as jsxs4 } from "react/jsx-runtime";
function Minimap({
  svg,
  layoutWidth,
  layoutHeight,
  camera,
  viewWorldSize,
  onNavigate
}) {
  const frame = useRef2(null);
  const scale = useMemo2(() => {
    const width = 180;
    return layoutWidth > 0 ? width / layoutWidth : 1;
  }, [layoutWidth]);
  const html = useMemo2(() => ({ __html: svg }), [svg]);
  const viewport = {
    left: (camera.x - viewWorldSize.width / 2) * scale,
    top: (camera.y - viewWorldSize.height / 2) * scale,
    width: viewWorldSize.width * scale,
    height: viewWorldSize.height * scale
  };
  function moveTo(event) {
    const bounds = frame.current?.getBoundingClientRect();
    if (!bounds) return;
    const x = (event.clientX - bounds.left) / scale;
    const y = (event.clientY - bounds.top) / scale;
    onNavigate({ x, y });
  }
  return /* @__PURE__ */ jsxs4(
    "div",
    {
      ref: frame,
      className: "adl-viewer-minimap",
      role: "button",
      "aria-label": "Overview map. Click to navigate the diagram.",
      onPointerDown: (event) => {
        ;
        event.currentTarget.setPointerCapture(event.pointerId);
        moveTo(event);
      },
      onPointerMove: (event) => {
        if (event.buttons !== 1) return;
        moveTo(event);
      },
      children: [
        /* @__PURE__ */ jsx4(
          "div",
          {
            className: "adl-viewer-minimap-svg",
            style: { width: layoutWidth * scale, height: layoutHeight * scale },
            dangerouslySetInnerHTML: html
          }
        ),
        /* @__PURE__ */ jsx4(
          "div",
          {
            className: "adl-viewer-minimap-viewport",
            style: {
              left: viewport.left,
              top: viewport.top,
              width: Math.max(24, viewport.width),
              height: Math.max(16, viewport.height)
            }
          }
        )
      ]
    }
  );
}

// src/viewer/Presentation.tsx
import { useEffect, useRef as useRef3, useState as useState2 } from "react";
import { jsxs as jsxs5 } from "react/jsx-runtime";
function Presentation({ children, trigger, onExit, label }) {
  const [mode, setMode] = useState2("off");
  const shell = useRef3(null);
  const [active, setActive] = useState2(false);
  function enter() {
    const element = shell.current;
    if (!element) return;
    if (document.fullscreenEnabled) {
      element.requestFullscreen().then(
        () => {
          setMode("fullscreen");
          setActive(true);
        },
        () => {
          setMode("fallback");
          setActive(true);
        }
      );
    } else {
      setMode("fallback");
      setActive(true);
    }
  }
  function exit() {
    if (mode === "fullscreen" && document.fullscreenElement) void document.exitFullscreen();
    setActive(false);
    onExit();
  }
  useEffect(() => {
    if (!active) return;
    const onKey = (event) => {
      if (event.key === "Escape") exit();
    };
    const onFullscreen = () => {
      if (!document.fullscreenElement) {
        setActive(false);
        onExit();
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, [active, mode]);
  return /* @__PURE__ */ jsxs5(
    "div",
    {
      ref: shell,
      className: active ? "adl-viewer-presentation adl-viewer-presentation-active" : "adl-viewer-presentation",
      children: [
        active && /* @__PURE__ */ jsxs5(
          "button",
          {
            type: "button",
            className: "adl-viewer-presentation-exit",
            onClick: exit,
            "aria-label": label,
            children: [
              "\u2715 ",
              label
            ]
          }
        ),
        children,
        trigger(enter)
      ]
    }
  );
}

// src/viewer/motion.ts
var StoryPlayback = class {
  constructor(steps, callbacks, environment = {}, owner = "story") {
    this.steps = steps;
    this.callbacks = callbacks;
    this.clock = environment.clock ?? (() => performance.now());
    this.setTimer = environment.setTimer ?? ((callback, ms) => setTimeout(callback, ms));
    this.clearTimer = environment.clearTimer ?? ((handle) => clearTimeout(handle));
    this.ownsMotion = owner;
    void this.clock;
  }
  steps;
  stepIndex = -1;
  timer;
  state = "idle";
  callbacks;
  clock;
  setTimer;
  clearTimer;
  ownsMotion;
  getOwner() {
    return this.state === "idle" || this.state === "ended" ? null : this.ownsMotion;
  }
  getState() {
    return this.state;
  }
  getIndex() {
    return this.stepIndex;
  }
  play(fromIndex) {
    if (this.steps.length === 0) return false;
    this.clearTimer(this.timer);
    this.timer = void 0;
    this.stepIndex = Math.max(0, fromIndex ?? this.stepIndex);
    this.state = "playing";
    this.callbacks.onStep(this.stepIndex);
    this.scheduleNext();
    return true;
  }
  pause() {
    if (this.state !== "playing") return;
    this.clearTimer(this.timer);
    this.timer = void 0;
    this.state = "paused";
  }
  next() {
    if (this.steps.length === 0) return false;
    this.clearTimer(this.timer);
    this.timer = void 0;
    const next = Math.min(this.stepIndex + 1, this.steps.length - 1);
    if (next === this.stepIndex) return false;
    this.stepIndex = next;
    this.callbacks.onStep(this.stepIndex);
    if (this.state === "playing") this.scheduleNext();
    return true;
  }
  prev() {
    if (this.steps.length === 0) return false;
    this.clearTimer(this.timer);
    this.timer = void 0;
    const previous = Math.max(this.stepIndex - 1, 0);
    if (previous === this.stepIndex) return false;
    this.stepIndex = previous;
    this.callbacks.onStep(this.stepIndex);
    if (this.state === "playing") this.scheduleNext();
    return true;
  }
  stop() {
    this.clearTimer(this.timer);
    this.timer = void 0;
    if (this.state !== "idle" && this.state !== "ended") this.callbacks.onStop();
    this.state = "idle";
    this.stepIndex = -1;
  }
  end() {
    this.clearTimer(this.timer);
    this.timer = void 0;
    if (this.state === "playing") this.callbacks.onEnd();
    this.state = "ended";
  }
  dispose() {
    this.clearTimer(this.timer);
    this.timer = void 0;
    this.state = "idle";
    this.stepIndex = -1;
  }
  scheduleNext() {
    if (this.state !== "playing") return;
    const step = this.steps[this.stepIndex];
    this.clearTimer(this.timer);
    this.timer = void 0;
    if (this.stepIndex >= this.steps.length - 1) {
      this.timer = this.setTimer(() => this.end(), step.durationMs);
      return;
    }
    this.timer = this.setTimer(() => {
      this.stepIndex += 1;
      this.callbacks.onStep(this.stepIndex);
      this.scheduleNext();
    }, step.durationMs);
  }
};
function createMotionOwnerGuard() {
  let owner = null;
  return {
    get owner() {
      return owner;
    },
    claim(next) {
      if (owner !== null && owner !== next) return false;
      owner = next;
      return true;
    },
    release(previous) {
      if (owner === previous) owner = null;
    }
  };
}

// src/viewer/views.ts
function lensMatches(document2, nodeId, lens) {
  const metadata = document2.metadata.nodes[nodeId];
  const roles = metadata?.roles ?? [];
  const tags = metadata?.tags ?? [];
  if (lens.nodeRoles?.length && !lens.nodeRoles.some((role) => roles.includes(role))) return false;
  if (lens.tags?.length && !lens.tags.some((tag) => tags.includes(tag))) return false;
  return true;
}
function lensFacets(document2) {
  const roles = [], tags = [];
  for (const id of Object.keys(document2.metadata.nodes)) {
    const metadata = document2.metadata.nodes[id];
    for (const role of metadata?.roles ?? []) if (!roles.includes(role)) roles.push(role);
    for (const tag of metadata?.tags ?? []) if (!tags.includes(tag)) tags.push(tag);
  }
  return { roles, tags };
}
function resolveView(document2, viewId) {
  const view = document2.views.find((candidate) => candidate.id === viewId);
  if (!view) return failure("view.reference");
  return success({
    view,
    focusNodes: new Set(view.focus.nodeIds),
    focusEdges: new Set(view.focus.edgeIds)
  });
}
function describeStoryStep(document2, graph, step) {
  const view = document2.views.find((candidate) => candidate.id === step.viewId);
  if (!view) return failure("view.reference");
  if (step.routeEdgeIds?.length) {
    const route2 = findRoute(graph, step.routeEdgeIds[0], step.routeEdgeIds[0]);
    if (!route2.ok) return route2;
  }
  const focusNodes = [...view.focus.nodeIds];
  if (focusNodes.length < 2) return success({ step, view, directRoute: null });
  const route = findRoute(graph, focusNodes[0], focusNodes[1]);
  if (!route.ok) return route;
  return success({
    step,
    view,
    directRoute: route.value.status === "found" ? route.value : null
  });
}
function encodeViewerState(state) {
  const parts = [];
  if (state.viewId !== void 0) parts.push(`v=${encodeURIComponent(state.viewId)}`);
  if (state.focus !== void 0) {
    parts.push(
      `f=${encodeURIComponent([...state.focus.nodeIds, ...state.focus.edgeIds].join(","))}`
    );
    parts.push(
      `k=${encodeURIComponent(`${state.focus.nodeIds.length}:${state.focus.edgeIds.length}`)}`
    );
  }
  if (state.camera !== void 0)
    parts.push(
      `c=${encodeURIComponent(`${state.camera.x},${state.camera.y},${state.camera.zoom}`)}`
    );
  return parts.join("&");
}
function decodeViewerState(text, document2) {
  if (!text) return success({});
  const parsed = new URLSearchParams(text);
  const viewId = parsed.get("v") ?? void 0;
  const focusText = parsed.get("f");
  const kinds = parsed.get("k");
  const cameraText = parsed.get("c");
  let focus;
  if (focusText !== null && focusText !== void 0) {
    const ids = focusText.split(",").filter(Boolean);
    let nodeCount = ids.length;
    if (kinds !== null && kinds !== void 0) {
      const [nodes, edges] = kinds.split(":").map(Number);
      if (!Number.isInteger(nodes) || !Number.isInteger(edges) || nodes + edges !== ids.length)
        return failure("query.invalid");
      nodeCount = nodes;
    }
    focus = { nodeIds: ids.slice(0, nodeCount), edgeIds: ids.slice(nodeCount) };
    const nodeIds = new Set(document2.spec ? graphNodeIds(document2) : []);
    const edgeIds = new Set(document2.spec ? graphEdgeIds(document2) : []);
    if (focus.nodeIds.some((id) => !nodeIds.has(id)) || focus.edgeIds.some((id) => !edgeIds.has(id)))
      return failure("query.invalid");
  }
  let camera;
  if (cameraText !== null && cameraText !== void 0) {
    const [x, y, zoom] = cameraText.split(",").map(Number);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(zoom) || zoom < 0.1 || zoom > 4)
      return failure("layout.range");
    camera = { x, y, zoom };
  }
  if (viewId !== void 0) {
    const view = document2.views.find((candidate) => candidate.id === viewId);
    if (!view) {
      return success({ camera });
    }
    if (focus !== void 0) {
      const matches = view.focus.nodeIds.length === focus.nodeIds.length && view.focus.edgeIds.length === focus.edgeIds.length && [...view.focus.nodeIds].every((id, index) => id === focus.nodeIds[index]) && [...view.focus.edgeIds].every((id, index) => id === focus.edgeIds[index]);
      if (!matches) return failure("query.invalid");
    }
    return success({ viewId, focus: focus ?? { ...view.focus }, camera });
  }
  if (focus !== void 0) return success({ focus, camera });
  return success({ camera });
}
function graphNodeIds(document2) {
  return graphSnapshot(document2).nodeIds;
}
function graphEdgeIds(document2) {
  return graphSnapshot(document2).edges.map((edge) => edge.id);
}

// src/viewer/query.ts
function queryReceipt(query) {
  return {
    documentId: query.result.documentId,
    revision: query.result.revision,
    ...query.result.filter ? { filter: query.result.filter } : {}
  };
}
function isQueryStale(query, document2) {
  if (!query) return false;
  return query.result.documentId !== document2.id || query.result.revision !== document2.revision;
}
function queryHighlight(query) {
  if (!query) return void 0;
  return {
    nodes: new Set(query.result.nodeIds),
    edges: new Set(query.result.edgeIds)
  };
}
function queryEdgeIds(query) {
  if (!query) return [];
  return [...query.result.edgeIds];
}
function exportQuerySvg(document2, scene, query, options) {
  let svg = renderSvg(document2, scene, {
    instanceId: "viewer-export",
    theme: options.theme,
    background: "theme",
    highlight: queryHighlight(query)
  });
  if (options.includeSource) {
    const data = canonical(document2).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    svg = svg.replace(/<\/svg>$/, `<metadata id="aesthc-source">${data}</metadata></svg>`);
  }
  return svg;
}
function querySummary(query, graph, t) {
  if (!query) return null;
  const labelOf = (id) => graph.nodes.find((node) => node.id === id)?.label ?? id;
  if (query.kind === "route") {
    const result2 = query.result;
    if (result2.status === "unreachable")
      return t(
        `No route from ${labelOf(query.origin)} to ${labelOf(query.destination ?? "")}.`,
        `Sin ruta de ${labelOf(query.origin)} a ${labelOf(query.destination ?? "")}.`
      );
    return t(
      `Route ${labelOf(query.origin)} \u2192 ${labelOf(query.destination ?? "")}: ${result2.nodeIds.length} nodes, ${result2.edgeIds.length} edges.`,
      `Ruta ${labelOf(query.origin)} \u2192 ${labelOf(query.destination ?? "")}: ${result2.nodeIds.length} nodos, ${result2.edgeIds.length} relaciones.`
    );
  }
  const result = query.result;
  const truncated = result.truncated ? t(" truncated.", ", truncado.") : ".";
  return t(
    `Reach from ${labelOf(query.origin)} ${result.direction}: ${result.nodeIds.length} nodes, ${result.edgeIds.length} edges${truncated}`,
    `Alcance desde ${labelOf(query.origin)} ${result.direction === "upstream" ? "ascendente" : "descendente"}: ${result.nodeIds.length} nodos, ${result.edgeIds.length} relaciones${truncated}`
  );
}

// src/viewer/DiagramViewer.tsx
import { jsx as jsx5, jsxs as jsxs6 } from "react/jsx-runtime";
var ZOOM_MIN = 0.1;
var ZOOM_MAX = 4;
function borderPoint(box, other) {
  const x = box.x + box.w / 2;
  const y = box.y + box.h / 2;
  const dx = other.x + other.w / 2 - x;
  const dy = other.y + other.h / 2 - y;
  if (!dx && !dy) return { x, y };
  const ratio = Math.min(box.w / 2 / Math.abs(dx), box.h / 2 / Math.abs(dy));
  return { x: x + dx * ratio, y: y + dy * ratio };
}
var PROXY_LABEL_HEIGHT = 18;
var proxyLabelWidth = (id) => Math.max(36, id.length * 5.4 + 14);
function proxyLabelPoint(group, outside, width) {
  const grow = (box, sign) => {
    const x = sign * (width / 2 + 4);
    const y = sign * (PROXY_LABEL_HEIGHT / 2 + 4);
    return { x: box.x - x, y: box.y - y, w: box.w + 2 * x, h: box.h + 2 * y };
  };
  const card = borderPoint(outside, group);
  const covered = card.x > group.x && card.x < group.x + group.w && card.y > group.y && card.y < group.y + group.h;
  return covered ? borderPoint(grow(outside, 1), group) : borderPoint(grow(group, -1), outside);
}
function DiagramViewer({
  document: document2,
  locale = "en",
  className,
  registry,
  onExportRequest
}) {
  const t = (en, es) => locale === "es" ? es : en;
  const measurer = useMemo3(() => createCanvasTextMeasurer(), []);
  const [fontGeneration, setFontGeneration] = useState3(0);
  useEffect2(() => {
    let active = true;
    if (typeof window !== "undefined" && window.document.fonts) {
      void Promise.all([
        window.document.fonts.load("16px Geist"),
        window.document.fonts.load('16px "Geist Mono"')
      ]).then(
        () => {
          if (active) {
            measurer?.clear?.();
            setFontGeneration((generation) => generation + 1);
          }
        },
        () => {
        }
      );
    }
    return () => {
      active = false;
    };
  }, [measurer]);
  const graph = useMemo3(() => graphSnapshot(document2), [document2]);
  const scene = useMemo3(
    () => resolveDocument(document2, {
      quality: "edit",
      requestId: "viewer",
      measureText: measurer,
      skipDiagnostics: true,
      renderers: registry
    }),
    [document2, registry, measurer, fontGeneration]
  );
  const [selection, setSelection] = useState3(null);
  const [origin, setOrigin] = useState3(null);
  const [destination, setDestination] = useState3(null);
  const [direction, setDirection] = useState3("downstream");
  const [query, setQuery] = useState3(null);
  const [camera, setCamera] = useState3({ x: 0, y: 0, zoom: 1 });
  const [viewSize, setViewSize] = useState3({ width: 960, height: 420 });
  const canvasHost = useRef4(null);
  const pan = useRef4(null);
  const collapseSelect = useRef4(null);
  const presentTrigger = useRef4(null);
  const [lens, setLens] = useState3({});
  const [collapsed, setCollapsed] = useState3(/* @__PURE__ */ new Set());
  const [storyIndex, setStoryIndex] = useState3(-1);
  const [storyPlaying, setStoryPlaying] = useState3(false);
  const [storyFocus, setStoryFocus] = useState3(
    null
  );
  const [profileShown, setProfileShown] = useState3(true);
  const [publishIssue, setPublishIssue] = useState3(null);
  const [recording, setRecording] = useState3(false);
  const [motionIssue, setMotionIssue] = useState3(null);
  const [cardIssue, setCardIssue] = useState3(null);
  const recordAbort = useRef4(null);
  const webm = useMemo3(() => webmCapability(), []);
  const [reducedMotion, setReducedMotion] = useState3(
    () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const stale = isQueryStale(query, document2);
  const queryHighlightSet = stale || !query ? void 0 : queryHighlight(query);
  const highlight = storyFocus ?? queryHighlightSet;
  const lensSet = useMemo3(() => {
    if (!lens.nodeRoles?.length && !lens.tags?.length) return void 0;
    const dim = /* @__PURE__ */ new Set();
    for (const node of graph.nodes) if (!lensMatches(document2, node.id, lens)) dim.add(node.id);
    return dim.size ? dim : void 0;
  }, [document2, graph, lens]);
  const collapse = useMemo3(() => {
    if (collapsed.size === 0 || !scene.ok) return null;
    const members = /* @__PURE__ */ new Set();
    const queue = [...collapsed];
    for (let i = 0; i < queue.length; i++) {
      const group = document2.scene.groups.find((g) => g.id === queue[i]);
      group?.nodeIds.forEach((id) => members.add(id));
      document2.scene.groups.filter((g) => g.parentGroup === queue[i]).forEach((g) => queue.push(g.id));
    }
    const rects = /* @__PURE__ */ new Map();
    for (const container of scene.value.layout.containers ?? [])
      if (collapsed.has(container.id)) rects.set(container.id, container);
    const stacks = /* @__PURE__ */ new Map();
    const proxies = graph.edges.filter((edge) => members.has(edge.from) !== members.has(edge.to)).map((edge) => {
      const outsideId = members.has(edge.from) ? edge.to : edge.from;
      const insideId = members.has(edge.from) ? edge.from : edge.to;
      const group = [...rects.entries()].find(([, rect2]) => {
        const inside = scene.value.layout.nodeById[insideId];
        return inside && inside.x >= rect2.x && inside.y >= rect2.y && inside.x <= rect2.x + rect2.w && inside.y <= rect2.y + rect2.h;
      });
      const outside = scene.value.layout.nodeById[outsideId];
      if (!outside || !group) return null;
      const rect = group[1];
      const text = edge.label || edge.id;
      const drawn = scene.value.layout.edges.find((candidate) => candidate.id === edge.id);
      const labelWidth = edge.label && drawn ? drawn.labelWidth : proxyLabelWidth(edge.id);
      const labelPoint = proxyLabelPoint(rect, outside, labelWidth);
      const pair = `${group[0]}
${outsideId}`;
      const stacked = stacks.get(pair) ?? 0;
      stacks.set(pair, stacked + 1);
      const inward = labelPoint.y <= rect.y + rect.h / 2 ? 1 : -1;
      labelPoint.y += inward * stacked * (PROXY_LABEL_HEIGHT + 4);
      return { edge, outsidePoint: borderPoint(outside, rect), labelPoint, labelWidth, text };
    }).filter((proxy) => proxy !== null);
    return { members, proxies, rects };
  }, [collapsed, document2, graph, scene]);
  const exclude = useMemo3(() => {
    if (!collapse) return void 0;
    const edges = new Set(collapse.proxies.map((proxy) => proxy.edge.id));
    for (const edge of graph.edges)
      if (collapse.members.has(edge.from) && collapse.members.has(edge.to)) edges.add(edge.id);
    return { nodes: collapse.members, edges };
  }, [collapse, graph]);
  const svg = useMemo3(
    () => scene.ok ? renderSvg(document2, scene.value, {
      instanceId: "viewer",
      theme: document2.presentation.theme.mode,
      highlight,
      dim: lensSet,
      exclude,
      // The interactive surface owns a viewport-wide backdrop below the
      // stage; the exported artifact keeps the document's own policy.
      background: "transparent",
      grid: "none"
    }) : "",
    [document2, scene, highlight, lensSet, exclude]
  );
  const profileReport = useMemo3(() => validateDeploymentProfile(document2), [document2]);
  const relationsEnabled = graph.edges.length > 0;
  const summary = querySummary(query, graph, t);
  const edgeIds = queryEdgeIds(query);
  const facets = useMemo3(() => lensFacets(document2), [document2]);
  const story = document2.story;
  const fit = useMemo3(
    () => () => {
      if (!scene.ok) return;
      const layout = scene.value.layout;
      const width = canvasHost.current?.clientWidth ?? viewSize.width;
      const height = canvasHost.current?.clientHeight ?? viewSize.height;
      const zoom = Math.min(width / layout.width, height / layout.height, 1);
      setCamera({
        x: layout.width / 2,
        y: layout.height / 2,
        zoom: Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom))
      });
    },
    [scene]
  );
  useEffect2(() => {
    const host = canvasHost.current;
    if (!host) return;
    const measure = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width > 0) setViewSize({ width: rect.width, height: rect.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    fit();
    return () => observer.disconnect();
  }, [fit, document2.id, document2.revision]);
  const owner = useRef4(createMotionOwnerGuard());
  const playback = useRef4(null);
  useEffect2(() => {
    playback.current?.dispose();
    playback.current = null;
    setStoryIndex(-1);
    setStoryPlaying(false);
    setStoryFocus(null);
    if (story.length === 0) return;
    playback.current = new StoryPlayback(story, {
      onStep: (index) => {
        const step = story[index];
        if (!step) return;
        const view = resolveView(document2, step.viewId);
        if (!view.ok) return;
        setStoryIndex(index);
        setStoryFocus({ nodes: view.value.focusNodes, edges: view.value.focusEdges });
        if (view.value.view.camera) setCamera(view.value.view.camera);
      },
      onEnd: () => {
        setStoryPlaying(false);
        setStoryIndex(-1);
        setStoryFocus(null);
        owner.current.release("story");
      },
      onStop: () => {
        setStoryPlaying(false);
        setStoryIndex(-1);
        setStoryFocus(null);
        owner.current.release("story");
      }
    });
    return () => playback.current?.dispose();
  }, [document2, story]);
  function stopStory() {
    playback.current?.stop();
    setStoryPlaying(false);
    setStoryFocus(null);
  }
  function playStory() {
    if (!playback.current || reducedMotion) return;
    if (!owner.current.claim("story")) {
      stopStory();
      return;
    }
    setQuery(null);
    setStoryPlaying(true);
    playback.current.play();
  }
  useEffect2(() => {
    if (!storyPlaying) return;
    const stop = () => stopStory();
    const onKey = (event) => {
      if (event.key === "Escape") stop();
    };
    const onVisibility = () => {
      if (window.document.hidden) stop();
    };
    window.document.addEventListener("keydown", onKey);
    window.document.addEventListener("visibilitychange", onVisibility);
    window.document.addEventListener("beforeprint", stop);
    canvasHost.current?.addEventListener("pointerdown", stop, { once: true });
    return () => {
      window.document.removeEventListener("keydown", onKey);
      window.document.removeEventListener("visibilitychange", onVisibility);
      window.document.removeEventListener("beforeprint", stop);
    };
  }, [storyPlaying]);
  useEffect2(() => {
    if (typeof matchMedia === "undefined") return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      setReducedMotion(media.matches);
      if (media.matches) stopStory();
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  function runRoute() {
    if (!origin || !destination) return;
    stopStory();
    const route = findRoute(graph, origin, destination);
    if (!route.ok) return;
    setQuery({ kind: "route", origin, destination, result: route.value });
  }
  function runReach() {
    if (!origin) return;
    stopStory();
    const reach = findReach(graph, origin, direction);
    if (!reach.ok) return;
    setQuery({ kind: "reach", origin, direction, result: reach.value });
  }
  function clearQuery() {
    stopStory();
    setQuery(null);
    setOrigin(null);
    setDestination(null);
    setSelection(null);
  }
  function queryReceipt2() {
    if (!query || stale) return void 0;
    return {
      documentId: document2.id,
      revision: document2.revision,
      nodeIds: [...query.result.nodeIds],
      edgeIds: [...query.result.edgeIds],
      label: summary ?? ""
    };
  }
  function exportQuery() {
    if (!query || stale || !scene.ok) return;
    if (onExportRequest) {
      onExportRequest({ format: "svg", quality: "edit", query: queryReceipt2() });
      return;
    }
    const artifact = {
      bytes: new TextEncoder().encode(
        exportQuerySvg(document2, scene.value, query, {
          theme: document2.presentation.theme.mode
        })
      ),
      receipt: {
        documentId: document2.id,
        revision: document2.revision,
        format: "svg",
        mimeType: "image/svg+xml",
        bytes: 0,
        scope: "document",
        canonical: false,
        sourceIncluded: false,
        verified: false,
        diagnostics: []
      }
    };
    artifact.receipt.bytes = artifact.bytes.byteLength;
    downloadArtifact(artifact, "query.svg");
  }
  async function exportCardPng() {
    if (!query || stale || !scene.ok) return;
    if (onExportRequest) {
      onExportRequest({ format: "card", quality: "edit", query: queryReceipt2() });
      return;
    }
    setCardIssue(null);
    const artifact = await exportCard(document2, {
      theme: document2.presentation.theme.mode,
      registry,
      query: {
        documentId: document2.id,
        revision: document2.revision,
        nodeIds: [...query.result.nodeIds],
        edgeIds: [...query.result.edgeIds],
        label: summary ?? ""
      }
    });
    if (!artifact.ok) {
      setCardIssue(artifact.diagnostics.map((diagnostic) => diagnostic.code).join(", "));
      return;
    }
    downloadArtifact(artifact.value, "card.png");
  }
  function cancelRecording() {
    recordAbort.current?.abort();
  }
  async function exportWebm() {
    if (onExportRequest) {
      onExportRequest({ format: "webm", quality: "edit" });
      return;
    }
    setMotionIssue(null);
    const controller = new AbortController();
    recordAbort.current = controller;
    setRecording(true);
    const result = await exportStoryWebm(document2, {
      signal: controller.signal,
      reducedMotion,
      theme: document2.presentation.theme.mode,
      renderers: registry
    });
    recordAbort.current = null;
    setRecording(false);
    if (!result.ok) {
      setMotionIssue(result.diagnostics.map((diagnostic) => diagnostic.code).join(", "));
      return;
    }
    const url = URL.createObjectURL(
      new Blob([result.value.bytes], { type: result.value.receipt.mimeType })
    );
    const link = window.document.createElement("a");
    link.href = url;
    link.download = "story.webm";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  }
  async function exportPublish() {
    if (onExportRequest) {
      onExportRequest({ format: "svg", quality: "publish" });
      return;
    }
    setPublishIssue(null);
    if (!scene.ok) return;
    const report = validateDeploymentProfile(document2);
    if (!report.ok) {
      setPublishIssue(report.diagnostics.map((diagnostic) => diagnostic.code));
      return;
    }
    if (report.value.enabled && report.value.diagnostics.length > 0) {
      setPublishIssue(report.value.diagnostics.map((diagnostic) => diagnostic.code));
      const first = report.value.diagnostics[0].subject;
      if (first) setSelection(first);
      return;
    }
    const artifact = await exportDocument(document2, {
      format: "svg",
      scope: { type: "document" },
      theme: document2.presentation.theme.mode,
      quality: "publish",
      background: "theme",
      scale: 1,
      includeSource: false,
      metadata: "minimal",
      fontPolicy: "fallback",
      renderers: registry
    });
    if (!artifact.ok) {
      setPublishIssue(artifact.diagnostics.map((diagnostic) => diagnostic.code));
      return;
    }
    downloadArtifact(artifact.value, "diagram.svg");
  }
  function zoomBy(factor) {
    setCamera((current) => ({
      ...current,
      zoom: Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, current.zoom * factor))
    }));
  }
  function startPan(event) {
    if (event.button !== 0 || pan.current || !scene.ok) return;
    pan.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, camera };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function movePan(event) {
    const start = pan.current;
    if (start?.pointer !== event.pointerId) return;
    setCamera({
      x: start.camera.x - (event.clientX - start.x) / start.camera.zoom,
      y: start.camera.y - (event.clientY - start.y) / start.camera.zoom,
      zoom: start.camera.zoom
    });
  }
  function endPan(event) {
    if (pan.current?.pointer === event.pointerId) pan.current = null;
  }
  const viewWorldSize = {
    width: viewSize.width / camera.zoom,
    height: viewSize.height / camera.zoom
  };
  const stageTransform = `translate(${viewSize.width / 2 - camera.x * camera.zoom}px, ${viewSize.height / 2 - camera.y * camera.zoom}px) scale(${camera.zoom})`;
  const gridLayerId = useId2().replaceAll(":", "");
  const STAGE_OFFSET = 16;
  const viewportGrid = useMemo3(() => {
    const grid = document2.presentation.grid;
    if (!grid.visible || !scene.ok) return null;
    const palette = document2.presentation.theme[document2.presentation.theme.mode];
    const base = Number.isFinite(grid.size) && grid.size > 0 ? grid.size : 16;
    let step = base;
    let spacing = step * camera.zoom;
    while (spacing < 10 && step < base * 16) {
      step *= 2;
      spacing = step * camera.zoom;
    }
    const originX = STAGE_OFFSET + viewSize.width / 2 - camera.x * camera.zoom;
    const originY = STAGE_OFFSET + viewSize.height / 2 - camera.y * camera.zoom;
    const phaseX = (originX % spacing + spacing) % spacing;
    const phaseY = (originY % spacing + spacing) % spacing;
    return {
      palette: palette.foreground,
      spacing,
      phaseX,
      phaseY
    };
  }, [camera, document2.presentation.grid, document2.presentation.theme, scene.ok, viewSize]);
  const proxyMarkup = useMemo3(() => {
    if (!collapse || !scene.ok) return "";
    const theme = document2.presentation.theme[document2.presentation.theme.mode];
    return [...collapse.proxies].reverse().map(
      (proxy) => `<g class="adl-viewer-proxy" data-proxy-edge-id="${escapeXml(proxy.edge.id)}"><line x1="${proxy.outsidePoint.x}" y1="${proxy.outsidePoint.y}" x2="${proxy.labelPoint.x}" y2="${proxy.labelPoint.y}" stroke="${theme.mutedForeground}" stroke-dasharray="3 4"/><rect x="${proxy.labelPoint.x - proxy.labelWidth / 2}" y="${proxy.labelPoint.y - PROXY_LABEL_HEIGHT / 2}" width="${proxy.labelWidth}" height="${PROXY_LABEL_HEIGHT}" rx="9" fill="${theme.card}" stroke="${theme.cobalt}"/><text x="${proxy.labelPoint.x}" y="${proxy.labelPoint.y + 3.5}" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9" fill="${theme.cobalt}">${escapeXml(proxy.text)}</text></g>`
    ).join("");
  }, [collapse, document2, scene]);
  const overlayMarkup = useMemo3(() => {
    if (!proxyMarkup || !scene.ok) return "";
    const { layout, origin: origin2 } = scene.value;
    const { width, height } = layout;
    return `<svg class="adl-viewer-proxy-layer" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><g transform="translate(${origin2.x} ${origin2.y})">${proxyMarkup}</g></svg>`;
  }, [proxyMarkup, scene]);
  const stageHtml = useMemo3(() => ({ __html: svg }), [svg]);
  const overlayHtml = useMemo3(() => ({ __html: overlayMarkup }), [overlayMarkup]);
  return /* @__PURE__ */ jsxs6(
    "section",
    {
      className: `adl-viewer${className ? ` ${className}` : ""}`,
      "data-theme": document2.presentation.theme.mode,
      "aria-label": t("Semantic viewer", "Visor sem\xE1ntico"),
      children: [
        /* @__PURE__ */ jsxs6("header", { className: "adl-viewer-header", children: [
          /* @__PURE__ */ jsxs6("div", { children: [
            /* @__PURE__ */ jsx5("h2", { children: document2.spec.caption || t("Untitled diagram", "Diagrama sin t\xEDtulo") }),
            /* @__PURE__ */ jsxs6("p", { className: "adl-viewer-muted", children: [
              t("Revision", "Revisi\xF3n"),
              " ",
              document2.revision
            ] })
          ] }),
          /* @__PURE__ */ jsxs6("div", { className: "adl-viewer-controls", children: [
            /* @__PURE__ */ jsx5(
              Finder,
              {
                graph,
                label: t("Origin node", "Nodo de origen"),
                placeholder: t("Origin\u2026", "Origen\u2026"),
                disabled: !relationsEnabled,
                onSelect: (id) => {
                  setOrigin(id);
                  setSelection({ kind: "node", id });
                }
              }
            ),
            origin && /* @__PURE__ */ jsxs6("span", { className: "adl-viewer-origin", children: [
              "\u2713 ",
              origin
            ] }),
            query?.kind !== "reach" && /* @__PURE__ */ jsx5(
              Finder,
              {
                graph,
                label: t("Destination node", "Nodo de destino"),
                placeholder: t("Destination\u2026", "Destino\u2026"),
                disabled: !relationsEnabled,
                onSelect: (id) => {
                  setDestination(id);
                  setSelection({ kind: "node", id });
                }
              }
            ),
            destination && /* @__PURE__ */ jsxs6("span", { className: "adl-viewer-origin", children: [
              "\u2713 ",
              destination
            ] }),
            /* @__PURE__ */ jsxs6("label", { className: "adl-viewer-direction", children: [
              t("Direction", "Direcci\xF3n"),
              /* @__PURE__ */ jsxs6(
                "select",
                {
                  "aria-label": t("Direction", "Direcci\xF3n"),
                  value: direction,
                  onChange: (event) => setDirection(event.target.value),
                  children: [
                    /* @__PURE__ */ jsx5("option", { value: "downstream", children: t("Downstream", "Descendente") }),
                    /* @__PURE__ */ jsx5("option", { value: "upstream", children: t("Upstream", "Ascendente") })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsx5(
              "button",
              {
                type: "button",
                onClick: runRoute,
                disabled: !relationsEnabled || !origin || !destination,
                children: t("Show route", "Mostrar ruta")
              }
            ),
            /* @__PURE__ */ jsx5("button", { type: "button", onClick: runReach, disabled: !relationsEnabled || !origin, children: t("Show reach", "Mostrar alcance") }),
            /* @__PURE__ */ jsx5("button", { type: "button", onClick: clearQuery, children: t("Clear", "Limpiar") }),
            /* @__PURE__ */ jsxs6("label", { className: "adl-viewer-profile-toggle", children: [
              /* @__PURE__ */ jsx5(
                "input",
                {
                  type: "checkbox",
                  checked: profileShown,
                  onChange: (event) => setProfileShown(event.target.checked),
                  "aria-label": t("Show deployment profile", "Mostrar perfil de despliegue")
                }
              ),
              t("Show deployment profile", "Mostrar perfil de despliegue")
            ] }),
            /* @__PURE__ */ jsx5(
              "button",
              {
                type: "button",
                onClick: (event) => {
                  event.currentTarget.focus({ preventScroll: true });
                  void exportPublish();
                },
                children: t("Publish export", "Exportar publicaci\xF3n")
              }
            )
          ] })
        ] }),
        facets.roles.length > 0 || facets.tags.length > 0 ? /* @__PURE__ */ jsxs6("div", { className: "adl-viewer-lensbar", children: [
          /* @__PURE__ */ jsxs6("label", { children: [
            t("Roles", "Roles"),
            /* @__PURE__ */ jsxs6(
              "select",
              {
                "aria-label": t("Role lens", "Lente de roles"),
                value: lens.nodeRoles?.[0] ?? "",
                onChange: (event) => setLens((current) => ({
                  ...current,
                  nodeRoles: event.target.value ? [event.target.value] : void 0
                })),
                children: [
                  /* @__PURE__ */ jsx5("option", { value: "", children: t("All", "Todos") }),
                  facets.roles.map((role) => /* @__PURE__ */ jsx5("option", { value: role, children: role }, role))
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs6("label", { children: [
            t("Tags", "Etiquetas"),
            /* @__PURE__ */ jsxs6(
              "select",
              {
                "aria-label": t("Tag lens", "Lente de etiquetas"),
                value: lens.tags?.[0] ?? "",
                onChange: (event) => setLens((current) => ({
                  ...current,
                  tags: event.target.value ? [event.target.value] : void 0
                })),
                children: [
                  /* @__PURE__ */ jsx5("option", { value: "", children: t("All", "Todos") }),
                  facets.tags.map((tag) => /* @__PURE__ */ jsx5("option", { value: tag, children: tag }, tag))
                ]
              }
            )
          ] }),
          document2.scene.groups.length > 0 && /* @__PURE__ */ jsxs6("label", { children: [
            t("Collapse", "Colapsar"),
            /* @__PURE__ */ jsxs6(
              "select",
              {
                "aria-label": t("Collapse group", "Colapsar grupo"),
                defaultValue: "",
                ref: collapseSelect,
                onChange: (event) => {
                  const id = event.target.value;
                  if (id) {
                    setCollapsed((current) => new Set(current).add(id));
                    if (collapseSelect.current) collapseSelect.current.value = "";
                  }
                },
                children: [
                  /* @__PURE__ */ jsx5("option", { value: "", children: t("None", "Ninguno") }),
                  document2.scene.groups.map((group) => /* @__PURE__ */ jsx5("option", { value: group.id, children: group.label }, group.id))
                ]
              }
            )
          ] }),
          collapsed.size > 0 && /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => setCollapsed(/* @__PURE__ */ new Set()), children: t("Expand all", "Expandir todo") })
        ] }) : null,
        !relationsEnabled && /* @__PURE__ */ jsx5("p", { className: "adl-viewer-note", children: t(
          "This diagram has no relations; route and reach are unavailable.",
          "Este diagrama no tiene relaciones; la ruta y el alcance no est\xE1n disponibles."
        ) }),
        stale && query && /* @__PURE__ */ jsx5("p", { className: "adl-viewer-note", role: "status", children: t(
          "The document changed. The previous route, highlight and export were invalidated.",
          "El documento cambi\xF3. La ruta anterior, el resaltado y la exportaci\xF3n quedaron invalidados."
        ) }),
        /* @__PURE__ */ jsxs6(
          Presentation,
          {
            label: t("Exit presentation", "Salir de presentaci\xF3n"),
            onExit: () => presentTrigger.current?.focus(),
            trigger: (activate) => /* @__PURE__ */ jsx5("button", { ref: presentTrigger, type: "button", onClick: activate, children: t("Present", "Presentar") }),
            children: [
              /* @__PURE__ */ jsxs6(
                "div",
                {
                  ref: canvasHost,
                  className: "adl-viewer-canvas",
                  role: "img",
                  "aria-label": document2.spec.caption,
                  onPointerDown: startPan,
                  onPointerMove: movePan,
                  onPointerUp: endPan,
                  onPointerCancel: endPan,
                  onLostPointerCapture: endPan,
                  children: [
                    viewportGrid && /* @__PURE__ */ jsxs6(
                      "svg",
                      {
                        className: "adl-viewer-backdrop",
                        "aria-hidden": "true",
                        width: "100%",
                        height: "100%",
                        viewBox: `0 0 ${viewSize.width} ${viewSize.height}`,
                        children: [
                          /* @__PURE__ */ jsxs6("defs", { children: [
                            /* @__PURE__ */ jsx5(
                              "pattern",
                              {
                                id: `adl-viewer-grid-${gridLayerId}`,
                                width: viewportGrid.spacing,
                                height: viewportGrid.spacing,
                                patternUnits: "userSpaceOnUse",
                                patternTransform: `translate(${viewportGrid.phaseX} ${viewportGrid.phaseY})`,
                                children: /* @__PURE__ */ jsx5("circle", { cx: "1", cy: "1", r: "1", fill: viewportGrid.palette, fillOpacity: "0.12" })
                              }
                            ),
                            /* @__PURE__ */ jsxs6(
                              "radialGradient",
                              {
                                id: `adl-viewer-fade-${gridLayerId}`,
                                gradientUnits: "userSpaceOnUse",
                                cx: viewSize.width / 2,
                                cy: viewSize.height / 2,
                                r: Math.max(viewSize.width, viewSize.height) * 0.72,
                                children: [
                                  /* @__PURE__ */ jsx5("stop", { offset: "0%", stopColor: "#ffffff" }),
                                  /* @__PURE__ */ jsx5("stop", { offset: "65%", stopColor: "#ffffff" }),
                                  /* @__PURE__ */ jsx5("stop", { offset: "100%", stopColor: "#ffffff", stopOpacity: "0" })
                                ]
                              }
                            ),
                            /* @__PURE__ */ jsx5("mask", { id: `adl-viewer-mask-${gridLayerId}`, children: /* @__PURE__ */ jsx5(
                              "rect",
                              {
                                width: viewSize.width,
                                height: viewSize.height,
                                fill: `url(#adl-viewer-fade-${gridLayerId})`
                              }
                            ) })
                          ] }),
                          /* @__PURE__ */ jsx5(
                            "rect",
                            {
                              "data-viewer-grid": "true",
                              width: viewSize.width,
                              height: viewSize.height,
                              fill: `url(#adl-viewer-grid-${gridLayerId})`,
                              mask: `url(#adl-viewer-mask-${gridLayerId})`
                            }
                          )
                        ]
                      }
                    ),
                    scene.ok ? /* @__PURE__ */ jsx5(
                      "div",
                      {
                        className: "adl-viewer-stage",
                        style: {
                          width: scene.value.layout.width,
                          height: scene.value.layout.height,
                          transform: stageTransform,
                          transformOrigin: "0 0"
                        },
                        dangerouslySetInnerHTML: stageHtml
                      }
                    ) : /* @__PURE__ */ jsx5("p", { className: "adl-viewer-note", role: "alert", children: scene.diagnostics.map((diagnostic) => diagnostic.code).join(", ") }),
                    scene.ok && collapse && /* @__PURE__ */ jsx5(
                      "div",
                      {
                        className: "adl-viewer-overlay",
                        style: { transform: stageTransform, transformOrigin: "0 0" },
                        dangerouslySetInnerHTML: overlayHtml
                      }
                    )
                  ]
                }
              ),
              /* @__PURE__ */ jsxs6("div", { className: "adl-viewer-camera", children: [
                /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => zoomBy(1.25), "aria-label": t("Zoom in", "Acercar"), children: "+" }),
                /* @__PURE__ */ jsx5(
                  "button",
                  {
                    type: "button",
                    onClick: () => zoomBy(1 / 1.25),
                    "aria-label": t("Zoom out", "Alejar"),
                    children: "\u2212"
                  }
                ),
                /* @__PURE__ */ jsx5("button", { type: "button", onClick: fit, children: t("Fit", "Ajustar") }),
                /* @__PURE__ */ jsxs6("span", { className: "adl-viewer-muted", role: "status", "aria-label": t("Zoom", "Zoom"), children: [
                  Math.round(camera.zoom * 100),
                  "%"
                ] })
              ] })
            ]
          }
        ),
        story.length > 0 && /* @__PURE__ */ jsxs6("div", { className: "adl-viewer-story", role: "group", "aria-label": t("Story", "Historia"), children: [
          storyPlaying ? /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => playback.current?.pause(), children: t("Pause", "Pausar") }) : /* @__PURE__ */ jsx5(
            "button",
            {
              type: "button",
              onClick: playStory,
              disabled: reducedMotion,
              title: reducedMotion ? t(
                "Reduced motion: use Next and Previous for static navigation.",
                "Movimiento reducido: usa Siguiente y Anterior para la navegaci\xF3n est\xE1tica."
              ) : void 0,
              children: t("Play", "Reproducir")
            }
          ),
          /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => playback.current?.prev(), children: t("Previous", "Anterior") }),
          /* @__PURE__ */ jsx5("button", { type: "button", onClick: () => playback.current?.next(), children: t("Next", "Siguiente") }),
          /* @__PURE__ */ jsx5("button", { type: "button", onClick: stopStory, children: t("Stop", "Detener") }),
          /* @__PURE__ */ jsx5("span", { role: "status", children: storyIndex >= 0 ? `${storyIndex + 1}/${story.length}` : t("Stopped", "Detenido") }),
          reducedMotion && /* @__PURE__ */ jsx5("span", { className: "adl-viewer-muted", children: t("Reduced motion: static navigation.", "Movimiento reducido: navegaci\xF3n est\xE1tica.") }),
          recording ? /* @__PURE__ */ jsx5("button", { type: "button", onClick: cancelRecording, children: t("Cancel export", "Cancelar exportaci\xF3n") }) : /* @__PURE__ */ jsx5(
            "button",
            {
              type: "button",
              onClick: (event) => {
                event.currentTarget.focus({ preventScroll: true });
                void exportWebm();
              },
              disabled: !webm.supported || reducedMotion,
              title: !webm.supported ? t(
                "WebM is unavailable in this browser.",
                "WebM no est\xE1 disponible en este navegador."
              ) : reducedMotion ? t(
                "Reduced motion: recording is disabled.",
                "Movimiento reducido: la grabaci\xF3n est\xE1 deshabilitada."
              ) : void 0,
              children: t("Export WebM", "Exportar WebM")
            }
          ),
          !webm.supported && /* @__PURE__ */ jsx5("span", { className: "adl-viewer-muted", children: t(
            "WebM is unavailable in this browser.",
            "WebM no est\xE1 disponible en este navegador."
          ) }),
          motionIssue && /* @__PURE__ */ jsx5("span", { className: "adl-viewer-muted", role: "status", children: motionIssue })
        ] }),
        scene.ok && /* @__PURE__ */ jsx5(
          Minimap,
          {
            svg,
            layoutWidth: scene.value.layout.width,
            layoutHeight: scene.value.layout.height,
            camera,
            viewWorldSize,
            onNavigate: (center) => setCamera((current) => ({ ...current, ...center }))
          }
        ),
        (summary || query || storyIndex >= 0) && /* @__PURE__ */ jsxs6("div", { className: "adl-viewer-querybar", children: [
          /* @__PURE__ */ jsx5("p", { role: "status", children: storyIndex >= 0 && !query ? t(`Story step ${storyIndex + 1}.`, `Paso ${storyIndex + 1} de la historia.`) : summary ?? "" }),
          edgeIds.length > 0 && !storyFocus && /* @__PURE__ */ jsx5("ul", { className: "adl-viewer-edgeids", "aria-label": t("Relation IDs", "IDs de relaciones"), children: edgeIds.map((edgeId) => /* @__PURE__ */ jsx5("li", { children: /* @__PURE__ */ jsx5(
            "button",
            {
              type: "button",
              className: "adl-viewer-mono",
              onClick: () => setSelection({ kind: "edge", id: edgeId }),
              children: edgeId
            }
          ) }, edgeId)) }),
          /* @__PURE__ */ jsx5(
            "button",
            {
              type: "button",
              onClick: (event) => {
                event.currentTarget.focus({ preventScroll: true });
                exportQuery();
              },
              disabled: !query || stale || !scene.ok || !!storyFocus,
              "aria-describedby": stale ? "adl-viewer-stale" : void 0,
              children: t("Export query SVG", "Exportar SVG de la consulta")
            }
          ),
          /* @__PURE__ */ jsx5(
            "button",
            {
              type: "button",
              onClick: (event) => {
                event.currentTarget.focus({ preventScroll: true });
                void exportCardPng();
              },
              disabled: !query || stale || !scene.ok || !!storyFocus,
              children: t("Export card PNG", "Exportar card PNG")
            }
          ),
          /* @__PURE__ */ jsx5("span", { id: "adl-viewer-stale", hidden: true, children: t("Export requires a current query.", "La exportaci\xF3n requiere una consulta vigente.") })
        ] }),
        publishIssue && /* @__PURE__ */ jsx5("p", { className: "adl-viewer-note", role: "alert", children: publishIssue.join(", ") }),
        cardIssue && /* @__PURE__ */ jsx5("p", { className: "adl-viewer-note", role: "alert", children: cardIssue }),
        /* @__PURE__ */ jsx5(
          Inspector,
          {
            document: document2,
            graph,
            entity: selection,
            onSelect: setSelection,
            t
          }
        ),
        /* @__PURE__ */ jsx5(
          Evidence,
          {
            document: document2,
            entity: selection,
            profile: profileShown && profileReport.ok ? profileReport.value : null,
            onSelect: setSelection,
            t
          }
        )
      ]
    }
  );
}

// src/viewer/Comparison.tsx
import { useMemo as useMemo4, useRef as useRef5, useState as useState4 } from "react";
import { jsx as jsx6, jsxs as jsxs7 } from "react/jsx-runtime";
function Comparison({ before, after, locale = "en" }) {
  const t = (en, es) => locale === "es" ? es : en;
  const comparison = useMemo4(() => compareDocuments(before, after), [before, after]);
  const [side, setSide] = useState4("after");
  const [selected, setSelected] = useState4(0);
  const list = useRef5(null);
  const items = useMemo4(() => {
    if (!comparison.ok) return [];
    const entries = [];
    for (const delta of [...comparison.value.nodes, ...comparison.value.edges])
      entries.push({
        key: `${delta.kind}:${delta.id}`,
        ref: delta.status === "added" ? null : { kind: delta.kind, id: delta.id },
        label: `${delta.status} \xB7 ${delta.id}`
      });
    for (const entry of comparison.value.reorder)
      entries.push({
        key: `reorder:${entry.collection}`,
        ref: null,
        label: `reorder \xB7 ${entry.collection}: ${entry.after.join(" \u2192 ")}`
      });
    return entries;
  }, [comparison]);
  const selectedRef = items[selected]?.ref ?? null;
  const scene = useMemo4(() => {
    const document2 = side === "before" ? before : after;
    const resolved = resolveDocument(document2, {
      quality: "edit",
      requestId: "comparison",
      skipDiagnostics: true
    });
    if (!resolved.ok) return null;
    return {
      document: document2,
      svg: renderSvg(document2, resolved.value, {
        instanceId: `comparison-${side}`,
        theme: document2.presentation.theme.mode,
        highlight: selectedRef ? selectedRef.kind === "node" ? { nodes: /* @__PURE__ */ new Set([selectedRef.id]) } : { edges: /* @__PURE__ */ new Set([selectedRef.id]) } : void 0
      })
    };
  }, [before, after, side, selectedRef]);
  function onKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelected((index) => Math.min(index + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelected((index) => Math.max(index - 1, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      setSelected(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setSelected(Math.max(0, items.length - 1));
    }
  }
  function exportComparison() {
    if (!comparison.ok) return;
    const artifact = {
      bytes: new TextEncoder().encode(JSON.stringify(comparison.value, null, 2)),
      receipt: {
        documentId: `${comparison.value.before.documentId}\u2192${comparison.value.after.documentId}`,
        revision: comparison.value.after.revision,
        format: "json",
        mimeType: "application/json",
        bytes: 0,
        scope: "document",
        canonical: false,
        sourceIncluded: false,
        verified: false,
        diagnostics: []
      }
    };
    artifact.receipt.bytes = artifact.bytes.byteLength;
    downloadArtifact(artifact, "comparison.json");
  }
  if (!comparison.ok)
    return /* @__PURE__ */ jsx6("section", { className: "adl-viewer-comparison", "aria-label": t("Comparison", "Comparaci\xF3n"), children: /* @__PURE__ */ jsx6("p", { className: "adl-viewer-note", role: "alert", children: comparison.diagnostics.map((diagnostic) => diagnostic.code).join(", ") }) });
  const counts = comparison.value.counts;
  return /* @__PURE__ */ jsxs7("section", { className: "adl-viewer-comparison", "aria-label": t("Comparison", "Comparaci\xF3n"), children: [
    /* @__PURE__ */ jsxs7("header", { className: "adl-viewer-controls", children: [
      /* @__PURE__ */ jsxs7("fieldset", { children: [
        /* @__PURE__ */ jsx6("legend", { children: t("Side", "Lado") }),
        /* @__PURE__ */ jsxs7("label", { children: [
          /* @__PURE__ */ jsx6(
            "input",
            {
              type: "radio",
              name: "comparison-side",
              checked: side === "before",
              onChange: () => setSide("before")
            }
          ),
          t("Before", "Antes")
        ] }),
        /* @__PURE__ */ jsxs7("label", { children: [
          /* @__PURE__ */ jsx6(
            "input",
            {
              type: "radio",
              name: "comparison-side",
              checked: side === "after",
              onChange: () => setSide("after")
            }
          ),
          t("After", "Despu\xE9s")
        ] })
      ] }),
      /* @__PURE__ */ jsx6("p", { role: "status", children: t(
        `${counts.added} added \xB7 ${counts.removed} removed \xB7 ${counts.modified} modified (${counts.presentationOnly} presentation-only) \xB7 ${counts.reorder} reordered`,
        `${counts.added} a\xF1adidos \xB7 ${counts.removed} eliminados \xB7 ${counts.modified} modificados (${counts.presentationOnly} solo presentaci\xF3n) \xB7 ${counts.reorder} reordenados`
      ) }),
      /* @__PURE__ */ jsx6("button", { type: "button", onClick: exportComparison, children: t("Export comparison JSON", "Exportar comparaci\xF3n JSON") })
    ] }),
    /* @__PURE__ */ jsxs7("div", { className: "adl-viewer-comparison-body", children: [
      /* @__PURE__ */ jsx6(
        "ul",
        {
          ref: list,
          className: "adl-viewer-changes",
          role: "listbox",
          "aria-label": t("Changes", "Cambios"),
          tabIndex: 0,
          "aria-activedescendant": items[selected] ? `change-${selected}` : void 0,
          onKeyDown,
          children: items.map((item, index) => /* @__PURE__ */ jsx6(
            "li",
            {
              id: `change-${index}`,
              role: "option",
              "aria-selected": index === selected,
              onClick: () => setSelected(index),
              children: /* @__PURE__ */ jsx6("span", { className: "adl-viewer-mono", children: item.label })
            },
            item.key
          ))
        }
      ),
      scene ? /* @__PURE__ */ jsx6(
        "div",
        {
          className: "adl-viewer-comparison-stage",
          role: "img",
          "aria-label": t("Comparison preview", "Vista de comparaci\xF3n"),
          tabIndex: 0,
          dangerouslySetInnerHTML: { __html: scene.svg }
        }
      ) : /* @__PURE__ */ jsx6("p", { className: "adl-viewer-note", role: "alert", children: t("The preview could not be resolved.", "La vista no se pudo resolver.") })
    ] })
  ] });
}

// src/viewer/trace.ts
function createTracePlayer(route, callbacks, options = {}) {
  const edges = [...route.edgeIds];
  const duration = options.edgeDurationMs ?? 400;
  const setTimer = options.environment?.setTimer ?? ((callback, ms) => setTimeout(callback, ms));
  const clearTimer = options.environment?.clearTimer ?? ((handle) => clearTimeout(handle));
  let timer;
  let index = -1;
  let state = "idle";
  function emit() {
    if (index >= 0 && index < edges.length) callbacks.onStep(index, edges[index]);
  }
  function schedule() {
    clearTimer(timer);
    timer = setTimer(() => {
      if (state !== "playing") return;
      if (index >= edges.length - 1) {
        state = "ended";
        callbacks.onEnd();
        return;
      }
      index += 1;
      emit();
      schedule();
    }, duration);
  }
  return {
    state: () => state,
    index: () => index,
    edgeIds: () => [...edges],
    play(from = 0) {
      if (edges.length === 0) return false;
      clearTimer(timer);
      index = Math.max(0, Math.min(from, edges.length - 1));
      state = "playing";
      emit();
      schedule();
      return true;
    },
    pause() {
      if (state !== "playing") return;
      clearTimer(timer);
      state = "paused";
    },
    next() {
      if (index >= edges.length - 1) return false;
      clearTimer(timer);
      index += 1;
      emit();
      if (state === "playing") schedule();
      return true;
    },
    prev() {
      if (index <= 0) return false;
      clearTimer(timer);
      index -= 1;
      emit();
      if (state === "playing") schedule();
      return true;
    },
    stop() {
      clearTimer(timer);
      if (state !== "idle" && state !== "ended") callbacks.onStop();
      state = "idle";
      index = -1;
    }
  };
}
export {
  Comparison,
  DiagramViewer,
  Evidence,
  Finder,
  Inspector,
  Minimap,
  Presentation,
  StoryPlayback,
  createMotionOwnerGuard,
  createTracePlayer,
  decodeViewerState,
  describeStoryStep,
  encodeViewerState,
  exportQuerySvg,
  findReach,
  findRoute,
  graphSnapshot,
  highlightStyle,
  isQueryStale,
  lensFacets,
  lensMatches,
  queryEdgeIds,
  queryHighlight,
  queryReceipt,
  querySummary,
  relationsOf,
  resolveView,
  searchNodes
};
