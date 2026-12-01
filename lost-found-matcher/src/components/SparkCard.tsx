import * as React from "react";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Quote as QuoteIcon, Tag } from "lucide-react";
import type { Spark } from "@/lib/sparks";
import { daysSince } from "@/lib/sparks";

export function SparkCard({
  spark,
  onOpen,
  index = 0,
}: {
  spark: Spark;
  onOpen?: (spark: Spark) => void;
  index?: number;
}) {
  const age = daysSince(spark.lastVisitedAt ?? spark.createdAt);
  const tease = age >= 7; // teaser for sparks not visited in a week
  const articleRef = React.useRef<HTMLElement | null>(null);

  const handleClick = (e) => {
    // compute bounding rect and set CSS vars for expand animation
    const el = articleRef.current;
    if (el && typeof window !== "undefined") {
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dx = rect.left + rect.width / 2 - vw / 2;
      const dy = rect.top + rect.height / 2 - vh / 2;
      // approximate dialog width target
      const targetWidth = Math.min(680, Math.max(420, vw * 0.9));
      const scale = rect.width / targetWidth;
      document.documentElement.style.setProperty("--spark-expand-translate-x", `${dx}px`);
      document.documentElement.style.setProperty("--spark-expand-translate-y", `${dy}px`);
      document.documentElement.style.setProperty("--spark-expand-scale", `${scale}`);
      document.documentElement.dataset.sparkExpand = "1";
    }

    onOpen?.(spark);
  };

  return (
    <article
      ref={articleRef}
      className={`spark-card animate-rise mb-6 break-inside-avoid overflow-hidden relative group h-full ${
        tease ? "tease-card" : ""
      }`}
      style={{ animationDelay: `${Math.min(index, 10) * 60}ms` }}
    >
      {/* subtle teaser indicator when a spark hasn't been opened in a while */}
      {tease && (
        <div className="pointer-events-none absolute top-3 right-3">
          <span className="ember-dot ember-tease-strong inline-block h-3 w-3 rounded-full bg-ember scale-110" />
        </div>
      )}

      <button
        type="button"
        onClick={handleClick}
        className="block w-full cursor-pointer text-left"
      >
        {spark.kind === "image" && spark.imageUrl && (
          <div className="relative h-44 overflow-hidden">
            <img
              src={spark.imageUrl}
              alt={spark.title}
              loading="lazy"
              className="h-full w-full object-cover opacity-90 transition-transform duration-700 hover:scale-105"
            />
            <div
              className="absolute inset-0"
              style={{ backgroundImage: "var(--gradient-veil)", transform: "rotate(180deg)" }}
            />
          </div>
        )}

        <div className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-[0.68rem] tracking-[0.18em] uppercase text-muted-foreground">
            <span className={`ember-dot ${tease ? "ember-tease-strong scale-110" : ""} inline-block h-1.5 w-1.5 rounded-full bg-ember`} />
            {spark.kind}
            <span className="ml-auto normal-case tracking-normal">
              {age === 0 ? "touched today" : `waiting ${age}d`}
            </span>
          </div>

          <h3 className="font-display text-xl leading-snug text-foreground">{spark.title}</h3>

          {spark.kind === "quote" ? (
            <blockquote className="border-l-2 border-ember/60 pl-4">
              <QuoteIcon className="mb-1 h-3.5 w-3.5 text-ember" />
                          <p className="font-display text-lg italic leading-relaxed text-foreground/90 line-clamp-2">
                {spark.body}
              </p>
              {spark.source && (
                <footer className="mt-2 text-xs text-muted-foreground">— {spark.source}</footer>
              )}
            </blockquote>
          ) : (
            <p className="text-sm leading-relaxed text-foreground/75 line-clamp-2">{spark.body}</p>
          )}
        </div>
      </button>

      <div className="flex flex-wrap items-center gap-2 px-5 pb-5">
        {spark.tags.map((t) => (
          <Link
            key={t}
            to="/network"
            search={{ tag: t }}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[0.7rem] text-muted-foreground transition-colors hover:border-ember/50 hover:text-ember"
          >
            <Tag className="h-3 w-3" />
            {t}
          </Link>
        ))}
        {spark.url && (
          <a
            href={spark.url}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-[0.7rem] text-accent hover:underline"
          >
            source <ExternalLink className="h-3 w-3" />
          </a>
        )}

        {/* hover-revealed CTA to encourage expansion */}
        <button
          onClick={() => onOpen?.(spark)}
          aria-label={`Open ${spark.title}`}
          className="ml-auto rounded-full border border-input bg-background px-3 py-1 text-xs text-foreground opacity-0 translate-y-1 transition-all duration-180 group-hover:opacity-100 group-hover:translate-y-0 motion-reduce:transition-none"
        >
          Open
        </button>
      </div>
    </article>
  );
}
