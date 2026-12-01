import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, BellRing } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { SparkCard } from "@/components/SparkCard";
import { SparkDetail } from "@/components/SparkDetail";
import { Button } from "@/components/ui/button";
import {
  allTags,
  daysSince,
  markRemindedToday,
  pickDailySpark,
  shouldRemindToday,
  useSparks,
  type Spark,
} from "@/lib/sparks";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Emberfield — notes that pull you back in" },
      {
        name: "description",
        content:
          "A note wall of quotes, images and links that keeps the spark of each idea alive, with daily nudges to return and expand.",
      },
      { property: "og:title", content: "Emberfield — notes that pull you back in" },
      {
        property: "og:description",
        content: "Keep the spark of every idea alive with a visual note wall and daily returns.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const { sparks, ready, visit } = useSparks();
  const [active, setActive] = useState<Spark | null>(null);
  const [filter, setFilter] = useState<string>("");
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    "unsupported",
  );

  const daily = useMemo(() => pickDailySpark(sparks), [sparks]);
  const tags = useMemo(() => allTags(sparks), [sparks]);
  const visible = useMemo(
    () => (filter ? sparks.filter((s) => s.tags.includes(filter)) : sparks),
    [sparks, filter],
  );

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (!ready || !daily) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted" || !shouldRemindToday()) return;
    new Notification("Return to this spark", {
      body: `${daily.title} — ${daily.tags.map((t) => `#${t}`).join(" ")}`,
    });
    markRemindedToday();
  }, [ready, daily]);

  const askPermission = async () => {
    if (!("Notification" in window)) return;
    const p = await Notification.requestPermission();
    setPermission(p);
  };

  // Idea runway: auto-scroll the sparks horizontally, pause on hover/focus.
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const hoverCardRef = useRef(false);
  const [isHovering, setIsHovering] = useState(false);

  // Floating clouds around today's return
  const todayRef = useRef<HTMLDivElement | null>(null);
  const [clouds, setClouds] = useState<
    { id: string; left: number; top: number; shape: string; spark: Spark }[]
  >([]);
  const dragRef = useRef<{
    id: string | null;
    startX: number;
    startY: number;
    initLeftPx: number;
    initTopPx: number;
    areaRect?: DOMRect;
  }>({ id: null, startX: 0, startY: 0, initLeftPx: 0, initTopPx: 0 });

  // Prepare initial cloud positions, avoiding overlap with today's return
  useEffect(() => {
    if (!daily) return;
    const items = visible.filter((s) => s.id !== daily.id).slice(0, 8);
    // small delay to ensure layout measured
    const init = () => {
      const showcase = todayRef.current?.closest('.today-showcase') as HTMLElement | null;
      const areaRect = showcase ? showcase.getBoundingClientRect() : document.body.getBoundingClientRect();
      const todayRect = todayRef.current ? todayRef.current.getBoundingClientRect() : null;
      const maxAttempts = 40;
      const generated: typeof clouds = [];
      const shapes = ['circle', 'triangle', 'square', 'hexagon', 'heart'];
      const itemW = Math.min(160, Math.max(80, areaRect.width * 0.18));
      const itemH = Math.min(120, Math.max(64, areaRect.height * 0.18));

      function intersectsToday(x: number, y: number) {
        if (!todayRect) return false;
        const itemRect = { left: x, top: y, right: x + itemW, bottom: y + itemH };
        return !(itemRect.right < todayRect.left || itemRect.left > todayRect.right || itemRect.bottom < todayRect.top || itemRect.top > todayRect.bottom);
      }

      items.forEach((s, i) => {
        let attempts = 0;
        let leftPx = 0;
        let topPx = 0;
        do {
          leftPx = areaRect.left + Math.random() * (areaRect.width - itemW);
          topPx = areaRect.top + Math.random() * (areaRect.height - itemH);
          attempts++;
        } while (intersectsToday(leftPx, topPx) && attempts < maxAttempts);

        // convert to percent relative to area
        const left = ((leftPx - areaRect.left) / areaRect.width) * 100;
        const top = ((topPx - areaRect.top) / areaRect.height) * 100;
        generated.push({ id: s.id, left, top, shape: shapes[i % shapes.length], spark: s });
      });

      setClouds(generated);
    };

    // wait for layout
    setTimeout(init, 30);
  }, [daily, visible]);

  // Drag handlers
  const startDrag = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    const areaEl = todayRef.current?.closest('.today-showcase') as HTMLElement | null;
    const areaRect = areaEl ? areaEl.getBoundingClientRect() : document.body.getBoundingClientRect();
    const cloud = clouds.find((c) => c.id === id);
    if (!cloud) return;
    const initLeftPx = (cloud.left / 100) * areaRect.width + areaRect.left;
    const initTopPx = (cloud.top / 100) * areaRect.height + areaRect.top;
    dragRef.current = { id, startX: e.clientX, startY: e.clientY, initLeftPx, initTopPx, areaRect };

    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current.id) return;
      const dx = ev.clientX - dragRef.current.startX;
      const dy = ev.clientY - dragRef.current.startY;
      const newLeftPx = dragRef.current.initLeftPx + dx;
      const newTopPx = dragRef.current.initTopPx + dy;
      const ar = dragRef.current.areaRect!;
      const left = ((newLeftPx - ar.left) / ar.width) * 100;
      const top = ((newTopPx - ar.top) / ar.height) * 100;
      setClouds((prev) => prev.map((c) => (c.id === id ? { ...c, left: Math.max(0, Math.min(100, left)), top: Math.max(0, Math.min(100, top)) } : c)));
    };

    const onUp = () => {
      dragRef.current.id = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startTouchDrag = (e: React.TouchEvent, id: string) => {
    const touch = e.touches[0];
    if (!touch) return;
    const areaEl = todayRef.current?.closest('.today-showcase') as HTMLElement | null;
    const areaRect = areaEl ? areaEl.getBoundingClientRect() : document.body.getBoundingClientRect();
    const cloud = clouds.find((c) => c.id === id);
    if (!cloud) return;
    const initLeftPx = (cloud.left / 100) * areaRect.width + areaRect.left;
    const initTopPx = (cloud.top / 100) * areaRect.height + areaRect.top;
    dragRef.current = { id, startX: touch.clientX, startY: touch.clientY, initLeftPx, initTopPx, areaRect };

    const onMove = (ev: TouchEvent) => {
      const t = ev.touches[0];
      if (!t || !dragRef.current.id) return;
      const dx = t.clientX - dragRef.current.startX;
      const dy = t.clientY - dragRef.current.startY;
      const newLeftPx = dragRef.current.initLeftPx + dx;
      const newTopPx = dragRef.current.initTopPx + dy;
      const ar = dragRef.current.areaRect!;
      const left = ((newLeftPx - ar.left) / ar.width) * 100;
      const top = ((newTopPx - ar.top) / ar.height) * 100;
      setClouds((prev) => prev.map((c) => (c.id === id ? { ...c, left: Math.max(0, Math.min(100, left)), top: Math.max(0, Math.min(100, top)) } : c)));
    };

    const onEnd = () => {
      dragRef.current.id = null;
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };

    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!runwayRef.current) return;
    // respect reduced motion
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = runwayRef.current;
    let rafId = 0;
    let last = performance.now();
    const baseSpeed = 60; // px per second (increased)

    function step(now: number) {
      const dt = now - last;
      last = now;
      if (!isHovering) {
        // slow down when hovering a single card
        const speed = hoverCardRef.current ? baseSpeed * 0.25 : baseSpeed;
        el.scrollLeft += (speed * dt) / 1000;
        // when we've scrolled halfway (we duplicate content), wrap back
        if (el.scrollLeft >= el.scrollWidth / 2) {
          el.scrollLeft -= el.scrollWidth / 2;
        }
      }
      rafId = requestAnimationFrame(step);
    }

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isHovering, visible]);

  return (
    <div className="min-h-screen pb-24">
      <NavBar />

      {/* TOP: today's return showcase + floating clouds */}
      <section className="mx-auto max-w-6xl px-6 pt-8">
        {daily && (
          <div className="relative py-8">
            <div className="today-showcase mx-auto max-w-4xl relative z-10 p-8">
              <div ref={todayRef} className="today-return p-8">
                <p className="text-[0.68rem] tracking-[0.2em] uppercase text-accent">
                  Today's return
                </p>
                <h2 className="font-display mt-3 text-3xl leading-snug sm:text-4xl">{daily.title}</h2>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-foreground/80">
                  {daily.body}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button
                    onClick={() => {
                      visit(daily.id);
                      setActive(daily);
                    }}
                  >
                    Expand this spark
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    untouched for {daysSince(daily.lastVisitedAt ?? daily.createdAt)} days
                  </span>
                </div>
              </div>
            </div>

            {/* floating clouds area around the today's return (positions avoid overlap) */}
            <div className="floating-clouds" style={{ pointerEvents: 'auto' }}>
              {clouds.map((c, i) => {
                const s = c.spark;
                const shape = c.shape;
                return (
                  <div
                    key={s.id}
                    className="floating-item"
                    style={{ left: `${c.left}%`, top: `${c.top}%`, animationDelay: `${(i % 5) * 0.6}s` }}
                    onMouseDown={(e) => startDrag(e, s.id)}
                    onTouchStart={(e) => startTouchDrag(e, s.id)}
                  >
                    <div
                      className={`floating-shape ${shape} rounded-lg shadow-sm`}
                      role="button"
                      tabIndex={0}
                      onClick={() => { visit(s.id); setActive(s); }}
                    >
                      {/* render svg shapes same as before */}
                      {shape === "circle" && (
                        <svg viewBox="0 0 100 100" className="shape-svg" preserveAspectRatio="none" aria-hidden>
                          <circle cx="50" cy="50" r="48" />
                        </svg>
                      )}
                      {shape === "triangle" && (
                        <svg viewBox="0 0 100 86.6" className="shape-svg" preserveAspectRatio="none" aria-hidden>
                          <polygon points="50,0 100,86.6 0,86.6" />
                        </svg>
                      )}
                      {shape === "square" && (
                        <svg viewBox="0 0 100 100" className="shape-svg" preserveAspectRatio="none" aria-hidden>
                          <rect x="6" y="6" width="88" height="88" rx="14" ry="14" />
                        </svg>
                      )}
                      {shape === "hexagon" && (
                        <svg viewBox="0 0 100 86.6" className="shape-svg" preserveAspectRatio="none" aria-hidden>
                          <polygon points="25,0 75,0 100,43.3 75,86.6 25,86.6 0,43.3" />
                        </svg>
                      )}
                      {shape === "heart" && (
                        <svg viewBox="0 0 100 90" className="shape-svg" preserveAspectRatio="none" aria-hidden>
                          <path d="M50 78s-26-16-40-30C-4 30 18 6 38 18c6 4 12 10 12 10s6-6 12-10C82 6 106 30 90 48 76 62 50 78 50 78z" />
                        </svg>
                      )}

                      <div className="shape-labels">
                        {s.tags.slice(0, 2).map((t) => (
                          <span key={t} className="tag-chip">#{t}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Move hero and filters below so sparks appear first */}
      <section className="mx-auto max-w-6xl px-6 pt-6">
        <p className="text-xs tracking-[0.3em] uppercase text-ember">{sparks.length} sparks still glowing</p>
        <h1 className="font-display mt-4 max-w-3xl text-4xl leading-[1.05] sm:text-6xl">
          Ideas don't die. They just stop being {" "}
          <span className="text-ember-gradient">looked at</span>.
        </h1>

        <section className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
          {tags.map(([t, count]) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t === filter ? "" : t)}
              className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                filter === t
                  ? "border-ember/60 bg-ember/15 text-ember"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              #{t} <span className="opacity-60">{count}</span>
            </button>
          ))}
        </div>

        <div className="mt-8">
          {/* Idea runway: horizontal auto-scrolling list that pauses on hover */}
          <div
            className="idea-runway-wrapper overflow-hidden"
            // keyboard-accessible pause: hover/focus will pause scrolling
          >
            <div
              ref={(el) => (runwayRef.current = el)}
              className="idea-runway flex items-stretch gap-6 overflow-x-auto no-scrollbar py-2"
              onFocus={() => setIsHovering(true)}
              onBlur={() => setIsHovering(false)}
              tabIndex={0}
            >
              {([...visible, ...visible]).map((s, i) => (
                              <div
                                key={`${s.id}-${i}`}
                                className="min-w-[12rem] h-[16rem] flex-shrink-0"
                                onMouseEnter={() => (hoverCardRef.current = true)}
                                onMouseLeave={() => (hoverCardRef.current = false)}
                                onFocus={() => (hoverCardRef.current = true)}
                                onBlur={() => (hoverCardRef.current = false)}
                              >
                                <SparkCard
                                  spark={s}
                                  index={i}
                                  onOpen={(sp) => {
                                    visit(sp.id);
                                    setActive(sp);
                                  }}
                                />
                              </div>
                            ))}
            </div>
          </div>
        </div>
        </section>

        {ready && sparks.length === 0 && (
          <p className="py-24 text-center text-sm text-muted-foreground">
            No sparks yet — add your first from the bar above.
          </p>
        )}
      </section>

      <SparkDetail spark={active} onClose={() => setActive(null)} onOpen={(sp) => { visit(sp.id); setActive(sp); }} />
    </div>
  );
}
