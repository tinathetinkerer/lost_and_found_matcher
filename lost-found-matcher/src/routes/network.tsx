import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { SparkDetail } from "@/components/SparkDetail";
import { useSparks, type Spark } from "@/lib/sparks";

export const Route = createFileRoute("/network")({
  validateSearch: (search: Record<string, unknown>) => ({
    tag: typeof search["tag"] === "string" ? (search["tag"] as string) : "",
  }),
  head: () => ({
    meta: [
      { title: "Constellation — see how your sparks connect" },
      {
        name: "description",
        content:
          "A living map of your notes: keywords become nodes, shared ideas become edges. Drag the nodes and watch the whole web spring back into place.",
      },
      { property: "og:title", content: "Constellation — see how your sparks connect" },
      {
        property: "og:description",
        content: "A living map of your notes where keywords become constellations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NetworkPage,
});

interface SimNode {
  id: string;
  label: string;
  kind: "tag" | "spark";
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  weight: number;
  spark?: Spark;
}

interface SimEdge {
  from: string;
  to: string;
  tag: string;
}

const W = 1000;
const H = 620;

function buildGraph(sparks: Spark[]): { nodes: SimNode[]; edges: SimEdge[] } {
  const tagCounts = new Map<string, number>();
  sparks.forEach((s) => s.tags.forEach((t) => tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1)));
  const tags = [...tagCounts.keys()];

  const cx = W / 2;
  const cy = H / 2;
  const nodes: SimNode[] = [];

  tags.forEach((t, i) => {
    const a = (i / Math.max(tags.length, 1)) * Math.PI * 2 - Math.PI / 2;
    const w = tagCounts.get(t) ?? 1;
    nodes.push({
      id: `tag:${t}`,
      label: t,
      kind: "tag",
      x: cx + Math.cos(a) * Math.min(W, H) * 0.28,
      y: cy + Math.sin(a) * Math.min(W, H) * 0.28,
      vx: 0,
      vy: 0,
      r: 10 + w * 2.5,
      weight: w,
    });
  });

  sparks.forEach((s, i) => {
    const a = (i / Math.max(sparks.length, 1)) * Math.PI * 2;
    nodes.push({
      id: `spark:${s.id}`,
      label: s.title,
      kind: "spark",
      x: cx + Math.cos(a) * Math.min(W, H) * 0.44,
      y: cy + Math.sin(a) * Math.min(W, H) * 0.44,
      vx: 0,
      vy: 0,
      r: 5 + s.tags.length,
      weight: s.tags.length,
      spark: s,
    });
  });

  const edges = sparks.flatMap((s) =>
    s.tags
      .filter((t) => tagCounts.has(t))
      .map((t) => ({ from: `spark:${s.id}`, to: `tag:${t}`, tag: t })),
  );

  return { nodes, edges };
}

function NetworkPage() {
  const { sparks, visit } = useSparks();
  const { tag } = Route.useSearch();
  const [active, setActive] = useState<Spark | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, w: W, h: H });
  const [, setTick] = useState(0);

  const graph = useMemo(() => buildGraph(sparks), [sparks]);
  const nodesRef = useRef<SimNode[]>([]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const drag = useRef<{
    id: string | null;
    moved: boolean;
    start: { x: number; y: number };
    target: { x: number; y: number };
    viewStart: { x: number; y: number };
  } | null>(null);

  // keep sim nodes in sync with the graph, preserving live positions
  useEffect(() => {
    const prev = new Map(nodesRef.current.map((n) => [n.id, n]));
    nodesRef.current = graph.nodes.map((n) => {
      const p = prev.get(n.id);
      return p ? { ...n, x: p.x, y: p.y, vx: p.vx, vy: p.vy } : n;
    });
    setTick((t) => t + 1);
  }, [graph]);

  // physics: spring links + repulsion + gentle centering, with bouncy damping
  useEffect(() => {
    const step = () => {
      const nodes = nodesRef.current;
      const byId = new Map(nodes.map((n) => [n.id, n]));
      const cx = W / 2;
      const cy = H / 2;

      // repulsion
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i]!;
          const b = nodes[j]!;
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let d2 = dx * dx + dy * dy;
          if (d2 < 0.01) {
            dx = Math.random() - 0.5;
            dy = Math.random() - 0.5;
            d2 = 0.01;
          }
          const d = Math.sqrt(d2);
          const force = (2600 * (a.weight + b.weight + 2)) / d2;
          const fx = (dx / d) * force;
          const fy = (dy / d) * force;
          a.vx -= fx;
          a.vy -= fy;
          b.vx += fx;
          b.vy += fy;
          // hard collision so labels stay readable
          const min = a.r + b.r + 14;
          if (d < min) {
            const push = (min - d) * 0.5;
            a.x -= (dx / d) * push;
            a.y -= (dy / d) * push;
            b.x += (dx / d) * push;
            b.y += (dy / d) * push;
          }
        }
      }

      // springs — this is what drags neighbours along
      graph.edges.forEach((e) => {
        const a = byId.get(e.from);
        const b = byId.get(e.to);
        if (!a || !b) return;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const rest = 120 + a.r + b.r;
        const k = 0.02;
        const f = (d - rest) * k;
        const fx = (dx / d) * f;
        const fy = (dy / d) * f;
        a.vx += fx;
        a.vy += fy;
        b.vx -= fx;
        b.vy -= fy;
      });

      const d = drag.current;
      nodes.forEach((n) => {
        // soft centering keeps the constellation from drifting away
        n.vx += (cx - n.x) * 0.0012;
        n.vy += (cy - n.y) * 0.0012;

        if (d?.id === n.id) {
          // spring the grabbed node toward the pointer: bouncy, not rigid
          n.vx += (d.target.x - n.x) * 0.35;
          n.vy += (d.target.y - n.y) * 0.35;
          n.vx *= 0.6;
          n.vy *= 0.6;
        } else {
          n.vx *= 0.86;
          n.vy *= 0.86;
        }

        const speed = Math.hypot(n.vx, n.vy);
        if (speed > 40) {
          n.vx = (n.vx / speed) * 40;
          n.vy = (n.vy / speed) * 40;
        }
        n.x += n.vx;
        n.y += n.vy;
      });

      setTick((t) => (t + 1) % 1000000);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [graph]);

  const toWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: view.x + ((clientX - rect.left) / rect.width) * view.w,
        y: view.y + ((clientY - rect.top) / rect.height) * view.h,
      };
    },
    [view],
  );

  const onPointerDown = (e: React.PointerEvent, id: string | null) => {
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const p = toWorld(e.clientX, e.clientY);
    drag.current = {
      id,
      moved: false,
      start: p,
      target: p,
      viewStart: { x: view.x, y: view.y },
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toWorld(e.clientX, e.clientY);
    const dx = p.x - d.start.x;
    const dy = p.y - d.start.y;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) d.moved = true;
    if (d.id) {
      d.target = p;
    } else {
      setView((v) => ({ ...v, x: d.viewStart.x - dx, y: d.viewStart.y - dy }));
    }
  };

  const endDrag = () => {
    const d = drag.current;
    if (d?.id) {
      // let go with a little momentum so it settles with a wobble
      const n = nodesRef.current.find((x) => x.id === d.id);
      if (n) {
        n.vx *= 1.6;
        n.vy *= 1.6;
      }
    }
    drag.current = null;
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const p = toWorld(e.clientX, e.clientY);
    const factor = Math.exp(e.deltaY * 0.0015);
    const w = Math.min(Math.max(view.w * factor, W * 0.3), W * 4);
    const h = (w / view.w) * view.h;
    setView({
      x: p.x - ((p.x - view.x) * w) / view.w,
      y: p.y - ((p.y - view.y) * h) / view.h,
      w,
      h,
    });
  };

  const isDimmed = (nodeId: string, nodeTags: string[]) => {
    if (!tag) return false;
    if (nodeId === `tag:${tag}`) return false;
    return !nodeTags.includes(tag);
  };

  const nodes = nodesRef.current;
  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="min-h-screen pb-28">
      <NavBar />
      <header className="mx-auto max-w-6xl px-6 pt-32 pb-8">
        <p className="text-xs tracking-[0.3em] uppercase text-ember">Constellation</p>
        <h1 className="font-display mt-3 text-4xl leading-tight sm:text-5xl">
          Where your keywords keep touching
        </h1>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">
          {sparks.length} sparks · {new Set(sparks.flatMap((s) => s.tags)).size} keywords. Grab a
          node — everything linked to it follows and springs back. Drag the space to pan, scroll to
          zoom, click a node to reopen the thought.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {tag && (
            <>
              <span className="rounded-full border border-ember/50 bg-ember/10 px-3 py-1 text-ember">
                #{tag}
              </span>
              <Link to="/network" search={{ tag: "" }} className="text-muted-foreground underline">
                clear focus
              </Link>
            </>
          )}
          <button
            onClick={() => {
              nodesRef.current = buildGraph(sparks).nodes;
              setView({ x: 0, y: 0, w: W, h: H });
            }}
            className="text-muted-foreground underline"
          >
            reset layout
          </button>
          <button
            onClick={() => {
              nodesRef.current.forEach((n) => {
                n.vx += (Math.random() - 0.5) * 26;
                n.vy += (Math.random() - 0.5) * 26;
              });
            }}
            className="text-muted-foreground underline"
          >
            shake
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4">
        <div className="spark-card overflow-hidden p-2">
          <svg
            ref={svgRef}
            viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
            className="h-[70vh] w-full touch-none select-none"
            style={{ cursor: "grab" }}
            onPointerDown={(e) => onPointerDown(e, null)}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerLeave={endDrag}
            onPointerCancel={endDrag}
            onWheel={onWheel}
          >
            <defs>
              <radialGradient id="glow">
                <stop offset="0%" stopColor="oklch(0.84 0.13 78)" stopOpacity="0.9" />
                <stop offset="100%" stopColor="oklch(0.84 0.13 78)" stopOpacity="0" />
              </radialGradient>
            </defs>

            {graph.edges.map((e, i) => {
              const a = byId.get(e.from);
              const b = byId.get(e.to);
              if (!a || !b) return null;
              const dim = tag ? e.tag !== tag : false;
              const lit = hover === e.from || hover === e.to;
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={lit ? "oklch(0.84 0.13 78)" : "oklch(0.62 0.12 195)"}
                  strokeWidth={lit ? 1.6 : 0.8}
                  opacity={dim ? 0.07 : lit ? 0.8 : 0.28}
                />
              );
            })}

            {nodes.map((n) => {
              const nodeTags = n.kind === "tag" ? [n.label] : (n.spark?.tags ?? []);
              const dim = isDimmed(n.id, nodeTags);
              const grabbed = drag.current?.id === n.id;
              return (
                <g
                  key={n.id}
                  opacity={dim ? 0.15 : 1}
                  style={{ cursor: grabbed ? "grabbing" : "grab" }}
                  onMouseEnter={() => setHover(n.id)}
                  onMouseLeave={() => setHover(null)}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onPointerDown(e, n.id);
                  }}
                  onPointerMove={(e) => {
                    e.stopPropagation();
                    onPointerMove(e);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    const moved = drag.current?.moved;
                    endDrag();
                    if (!moved && n.spark) {
                      setActive(n.spark);
                      visit(n.spark.id);
                    }
                  }}
                >
                  {n.kind === "tag" && (
                    <circle cx={n.x} cy={n.y} r={n.r * 3} fill="url(#glow)" opacity={0.25} />
                  )}
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={grabbed ? n.r * 1.25 : n.r}
                    fill={n.kind === "tag" ? "oklch(0.76 0.15 62)" : "oklch(0.28 0.03 265)"}
                    stroke={n.kind === "tag" ? "oklch(0.9 0.1 80)" : "oklch(0.62 0.12 195 / 70%)"}
                    strokeWidth={grabbed ? 2 : 1}
                  />
                  <text
                    x={n.x}
                    y={n.y + n.r + 14}
                    textAnchor="middle"
                    fill={n.kind === "tag" ? "oklch(0.9 0.06 80)" : "oklch(0.75 0.02 268)"}
                    fontSize={n.kind === "tag" ? 14 : 10.5}
                    style={{
                      fontFamily: n.kind === "tag" ? "var(--font-display)" : "var(--font-body)",
                      pointerEvents: "none",
                    }}
                  >
                    {n.kind === "tag"
                      ? `#${n.label}`
                      : n.label.length > 28
                        ? `${n.label.slice(0, 28)}…`
                        : n.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <SparkDetail spark={active} onClose={() => setActive(null)} />
    </div>
  );
}
