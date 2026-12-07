import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NavBar } from "@/components/NavBar";
import { useFoundItems } from "@/hooks";
import { formatDate } from "@/lib/format";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Tag,
} from "lucide-react";

export const Route = createFileRoute("/found-items")({
  component: FoundItemsPage,
  head: () => ({
    meta: [
      { title: "All found items - Lost and Found Matcher" },
      {
        name: "description",
        content: "Browse every item that was handed in and is still waiting for its owner.",
      },
    ],
  }),
});

function FoundItemsPage() {
  const { foundItems, isLoading, error, refetch } = useFoundItems();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return foundItems;
    }
    return foundItems.filter((item) =>
      [item.name, item.location, item.category, item.description].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [foundItems, query]);

  return (
    <div className="min-h-screen bg-background px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <NavBar />

      <div className="mx-auto max-w-5xl">
        <header className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-white/80 px-3 py-1.5 text-xs font-semibold text-emerald-600 shadow-card">
            <Camera className="h-3.5 w-3.5" />
            Handed in
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            All found items
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
            Everything people have reported as found and not yet claimed. Recognise one? Report it as
            lost so the matcher can pair the two.
          </p>
        </header>

        <div className="relative mx-auto mt-8 max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#71717A]" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by item, place or category"
            aria-label="Search found items"
            className="h-12 w-full rounded-full border border-[#E4E4E7] bg-white pl-12 pr-4 text-base text-[#18181B] shadow-card outline-none transition placeholder:text-[#A1A1AA] focus:border-[#E07A5F] focus:ring-2 focus:ring-[#E07A5F]/20"
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>
            {isLoading ? "Loading reports…" : `${filtered.length} of ${foundItems.length} found item(s)`}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>

        {error ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{error instanceof Error ? error.message : "Failed to load found items"}</p>
          </div>
        ) : null}

        {isLoading ? (
          <div className="flex flex-col items-center gap-3 py-20 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p>Loading found items…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[#E4E4E7] bg-white/70 px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F0EB] text-[#A1A1AA]">
              <Camera className="h-6 w-6" />
            </span>
            <div>
              <p className="text-base font-semibold text-[#18181B]">
                {query ? "No found items match your search" : "No found items reported yet"}
              </p>
              <p className="mt-1 text-sm text-[#71717A]">
                {query
                  ? "Try a different word, or clear the search to see everything."
                  : "When someone hands an item in, it appears here right away."}
              </p>
            </div>
            {query ? (
              <Button variant="outline" size="sm" onClick={() => setQuery("")}>
                Clear search
              </Button>
            ) : null}
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {filtered.map((item) => (
              <li
                key={item.id}
                className="flex h-full flex-col rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-card"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Camera className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold text-[#18181B]">{item.name}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-[#71717A]">
                      <Tag className="h-3 w-3" />
                      {item.category}
                    </p>
                  </div>
                  <Badge
                    className={
                      item.status === "claimed"
                        ? "bg-emerald-500 hover:bg-emerald-600"
                        : "bg-[#E07A5F] hover:bg-[#C8634B]"
                    }
                  >
                    {item.status === "claimed" ? "Claimed" : "Unclaimed"}
                  </Badge>
                </div>

                <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-[#71717A]">
                  {item.description}
                </p>

                <div className="mt-auto space-y-2 border-t border-[#E4E4E7] pt-3 text-sm text-[#71717A]">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>Found {formatDate(item.found_date)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-12 rounded-3xl border border-[#E4E4E7] bg-white px-6 py-8 text-center shadow-card">
          <h2 className="text-lg font-semibold text-[#18181B]">Missing something from this list?</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#71717A]">
            Report it as lost and the matcher will score every found report against yours.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/lost">
              <Button className="h-11 w-full rounded-xl px-5 sm:w-auto">
                <MapPin className="mr-2 h-4 w-4" />
                Report a lost item
              </Button>
            </Link>
            <Link to="/matches">
              <Button variant="outline" className="h-11 w-full rounded-xl px-5 sm:w-auto">
                View all matches
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
