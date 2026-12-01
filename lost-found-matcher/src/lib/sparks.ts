import { useCallback, useEffect, useState } from "react";

export type SparkKind = "thought" | "quote" | "link" | "image";

export interface Spark {
  id: string;
  kind: SparkKind;
  title: string;
  body: string;
  source?: string;
  url?: string;
  imageUrl?: string;
  tags: string[];
  createdAt: string;
  lastVisitedAt?: string;
  visits: number;
}

const KEY = "sparks.v1";
const REMINDER_KEY = "sparks.lastReminder";

const seed: Spark[] = [
  {
    id: "s1",
    kind: "quote",
    title: "Attention is the rarest form of generosity",
    body: "Attention is the rarest and purest form of generosity.",
    source: "Simone Weil",
    tags: ["attention", "craft"],
    createdAt: new Date(Date.now() - 86400000 * 9).toISOString(),
    visits: 3,
  },
  {
    id: "s2",
    kind: "thought",
    title: "Notes should behave like a garden",
    body: "A note is not a container, it's a seed. What if the interface rewarded returning — showing me how long a thought has been waiting, and who its neighbours are?",
    tags: ["tools-for-thought", "design", "craft"],
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    visits: 1,
  },
  {
    id: "s3",
    kind: "image",
    title: "The colour of long afternoons",
    body: "Warm ember against ink. Keep this palette for anything that should feel remembered rather than notified.",
    imageUrl:
      "https://images.unsplash.com/photo-1502691876148-a84978e59af8?auto=format&fit=crop&w=1200&q=70",
    tags: ["design", "colour"],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    visits: 0,
  },
  {
    id: "s4",
    kind: "link",
    title: "How memory rewards repetition",
    body: "Spaced return beats intensity. Daily nudges on a single idea outperform one long session.",
    url: "https://en.wikipedia.org/wiki/Spacing_effect",
    tags: ["attention", "memory"],
    createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
    visits: 5,
  },
  {
    id: "s5",
    kind: "thought",
    title: "A network is an argument",
    body: "When two tags keep touching, that's a thesis forming. Watch the edges, not the nodes.",
    tags: ["tools-for-thought", "memory"],
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    visits: 0,
  },
];

function read(): Spark[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      window.localStorage.setItem(KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as Spark[];
  } catch {
    return seed;
  }
}

const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => l());
}

export function useSparks() {
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setSparks(read());
    sync();
    setReady(true);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const write = useCallback((next: Spark[]) => {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    emit();
  }, []);

  const addSpark = useCallback(
    (input: Omit<Spark, "id" | "createdAt" | "visits">) => {
      const spark: Spark = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        visits: 0,
      };
      write([spark, ...read()]);
      return spark;
    },
    [write],
  );

  const visit = useCallback(
    (id: string) => {
      write(
        read().map((s) =>
          s.id === id
            ? { ...s, visits: s.visits + 1, lastVisitedAt: new Date().toISOString() }
            : s,
        ),
      );
    },
    [write],
  );

  const removeSpark = useCallback(
    (id: string) => write(read().filter((s) => s.id !== id)),
    [write],
  );

  return { sparks, ready, addSpark, visit, removeSpark };
}

export function allTags(sparks: Spark[]) {
  const counts = new Map<string, number>();
  sparks.forEach((s) => s.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

/** The spark most deserving of a daily return: oldest touch, fewest visits. */
export function pickDailySpark(sparks: Spark[]): Spark | undefined {
  if (!sparks.length) return undefined;
  const score = (s: Spark) => {
    const last = new Date(s.lastVisitedAt ?? s.createdAt).getTime();
    const days = (Date.now() - last) / 86400000;
    return days + 4 / (s.visits + 1);
  };
  return [...sparks].sort((a, b) => score(b) - score(a))[0];
}

export function shouldRemindToday() {
  if (typeof window === "undefined") return false;
  const today = new Date().toDateString();
  return window.localStorage.getItem(REMINDER_KEY) !== today;
}

export function markRemindedToday() {
  window.localStorage.setItem(REMINDER_KEY, new Date().toDateString());
}

export function daysSince(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
}
