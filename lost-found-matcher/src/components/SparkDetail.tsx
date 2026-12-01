import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { daysSince, type Spark, useSparks } from "@/lib/sparks";
import { useMemo, useEffect, useState } from "react";

export function SparkDetail({
  spark,
  onClose,
  onOpen,
}: {
  spark: Spark | null;
  onClose: () => void;
  onOpen?: (s: Spark) => void;
}) {
  const { sparks } = useSparks();
  const [externalSuggestions, setExternalSuggestions] = useState<any[]>([]);
  const [externalLoading, setExternalLoading] = useState(false);

  const suggestions = useMemo(() => {
    if (!spark) return [] as Spark[];
    const others = sparks.filter((s) => s.id !== spark.id);
    const scores = others.map((s) => {
      let score = 0;
      // tag overlap
      const shared = s.tags.filter((t) => spark.tags.includes(t)).length;
      score += shared * 10;
      // title/body keyword matches
      const title = spark.title.toLowerCase();
      const body = (spark.body || "").toLowerCase();
      if (s.title.toLowerCase().includes(title) || s.body.toLowerCase().includes(title)) score += 6;
      if (s.title.toLowerCase().includes(body) || s.body.toLowerCase().includes(body)) score += 3;
      // recency small boost
      score += Math.max(0, 5 - Math.min(5, Math.floor((Date.now() - new Date(s.createdAt).getTime()) / (1000 * 60 * 60 * 24)))) ;
      return { s, score };
    });

    return scores.sort((a, b) => b.score - a.score).slice(0, 6).map((r) => r.s);
  }, [spark, sparks]);

  useEffect(() => {
    if (!spark) {
      setExternalSuggestions([]);
      return;
    }
    let mounted = true;
    setExternalLoading(true);
    fetch(`http://localhost:4000/api/notes/${spark.id}/suggestions`)
      .then((r) => r.json())
      .then((j) => {
        if (!mounted) return;
        setExternalSuggestions(j.items || []);
      })
      .catch((e) => {
        console.error(e);
        if (mounted) setExternalSuggestions([]);
      })
      .finally(() => mounted && setExternalLoading(false));

    return () => {
      mounted = false;
    };
  }, [spark]);

  const youtubeSearch = spark ? `https://www.youtube.com/results?search_query=${encodeURIComponent(spark.title)}` : "#";
  const articleSearch = spark ? `https://www.google.com/search?q=${encodeURIComponent(spark.title + " article")}` : "#";

  return (
    <Dialog open={!!spark} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
        {spark && (
          <>
            <DialogHeader>
              <p className="text-[0.68rem] tracking-[0.2em] uppercase text-ember">
                {spark.kind} · waiting {daysSince(spark.lastVisitedAt ?? spark.createdAt)}d ·
                revisited {spark.visits}×
              </p>
              <DialogTitle className="font-display text-3xl leading-tight">
                {spark.title}
              </DialogTitle>
            </DialogHeader>

            {spark.imageUrl && (
              <img
                src={spark.imageUrl}
                alt={spark.title}
                className="max-h-72 w-full rounded-xl object-cover"
              />
            )}

            {spark.kind === "quote" ? (
              <blockquote className="border-l-2 border-ember/60 pl-4">
                <p className="font-display text-xl italic leading-relaxed">{spark.body}</p>
                {spark.source && (
                  <footer className="mt-2 text-sm text-muted-foreground">— {spark.source}</footer>
                )}
              </blockquote>
            ) : (
              <p className="leading-relaxed text-foreground/80">{spark.body}</p>
            )}

            {spark.url && (
              <a
                href={spark.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm text-accent hover:underline"
              >
                open source <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              {spark.tags.map((t) => (
                <Link
                  key={t}
                  to="/network"
                  search={{ tag: t }}
                  onClick={onClose}
                  className="rounded-full border border-ember/40 bg-ember/10 px-2.5 py-1 text-[0.72rem] text-ember"
                >
                  #{t}
                </Link>
              ))}
            </div>

            {/* Suggestions section */}
            <section className="mt-6">
              <h3 className="font-display mb-3 text-lg">You might be interested in</h3>

              {/* External suggestions generation + feed */}
              <div className="mb-3 flex items-center gap-2">
                <button
                  onClick={async () => {
                    if (!spark) return;
                    setExternalLoading(true);
                    try {
                      const resp = await fetch('http://localhost:4000/api/suggestions', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ noteId: spark.id, text: spark.body || spark.title }),
                      });
                      const json = await resp.json();
                      setExternalSuggestions(json.items || []);
                    } catch (e) {
                      console.error(e);
                      setExternalSuggestions([]);
                    }
                    setExternalLoading(false);
                  }}
                  className="rounded-md border px-3 py-2 text-sm"
                >
                  Generate suggestions
                </button>
                <span className="text-sm text-muted-foreground">or open the note to see internal suggestions</span>
              </div>

              {externalLoading ? (
                <p className="text-sm text-muted-foreground">Loading suggestions…</p>
              ) : externalSuggestions.length > 0 ? (
                <div className="overflow-x-auto py-2">
                  <div className="flex gap-3">
                    {externalSuggestions.map((ext) => (
                      <article key={ext.id} className="min-w-[220px] max-w-xs rounded-lg border p-3 bg-background flex-shrink-0">
                        <h4 className="text-sm font-semibold line-clamp-2">{ext.title}</h4>
                        <p className="text-xs text-muted-foreground line-clamp-3 mt-1">{ext.snippet || ext.snippet}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <a href={ext.url || '#'} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline ml-auto">Open</a>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {suggestions.length > 0 ? (
                    suggestions.map((sug) => (
                      <article key={sug.id} className="rounded-lg border p-3 bg-background">
                        <h4 className="text-sm font-semibold line-clamp-2">{sug.title}</h4>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{sug.body}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            onClick={() => {
                              onClose();
                              onOpen?.(sug);
                            }}
                            className="rounded-full border px-2 py-1 text-xs text-foreground"
                          >
                            Open
                          </button>
                          {sug.url && (
                            <a
                              href={sug.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-accent hover:underline ml-auto"
                            >
                              source
                            </a>
                          )}
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No internal suggestions — try generating external ones</p>
                  )}

                  <div className="col-span-2">
                    <div className="flex gap-2 mt-2">
                      <a href={youtubeSearch} target="_blank" rel="noreferrer" className="rounded-md border px-3 py-2 text-sm text-accent">Watch videos</a>
                      <a href={articleSearch} target="_blank" rel="noreferrer" className="rounded-md border px-3 py-2 text-sm text-accent">Read articles</a>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
