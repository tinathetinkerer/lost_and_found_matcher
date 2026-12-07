import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NavBar } from "@/components/NavBar";
import { useLostItems } from "@/hooks";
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
  Sparkles,
  Tag,
} from "lucide-react";

export const Route = createFileRoute("/lost-items")({
  component: LostItemsPage,
  head: () => ({
    meta: [
      { title: "All lost items - Lost and Found Matcher" },
      {
        name: "description",
        content: "Browse every item people have reported as lost and open the matches for each one.",
      },
    ],
  }),
});

function LostItemsPage() {
  const { lostItems, isLoading, error, refetch } = useLostItems();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return lostItems;
    }
    return lostItems.filter((item) =>
      [item.name, item.location, item.category, item.description].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [lostItems, query]);

  return (
    <div className="min-h-screen bg-background px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <NavBar />

      <div className="mx-auto max-w-5xl">
        <header className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#E07A5F] shadow-card">
            <MapPin className="h-3.5 w-3.5" />
            Still missing
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            All lost items
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
            Everything people have reported as lost and not yet claimed. Found one of these? Report it
            as found so the owner gets a match.
          </p>
        </header>

        <div className="relative mx-auto mt-8 max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#71717A]" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by item, place or category"
            aria-label="Search lost items"
            className="h-12 w-full rounded-full border border-[#E4E4E7] bg-white pl-12 pr-4 text-base text-[#18181B] shadow-card outline-none transition placeholder:text-[#A1A1AA] focus:border-[#E07A5F] focus:ring-2 focus:ring-[#E07A5F]/20"
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>
            {isLoading ? "Loading reports…" : `${filtered.length} of ${lostItems.length} lost item(s)`}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>

        {error ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{error instanceof Error ? error.message : "Failed to load lost items"}</p>
          </div>
        ) : null}

        {isLoading ? (
          <div className="flex flex-col items-center gap-3 py-20 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p>Loading lost items…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[#E4E4E7] bg-white/70 px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F0EB] text-[#A1A1AA]">
              <MapPin className="h-6 w-6" />
            </span>
            <div>
              <p className="text-base font-semibold text-[#18181B]">
                {query ? "No lost items match your search" : "No lost items reported yet"}
              </p>
              <p className="mt-1 text-sm text-[#71717A]">
                {query
                  ? "Try a different word, or clear the search to see everything."
                  : "When someone reports a lost item, it appears here right away."}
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
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E07A5F]/10 text-[#E07A5F]">
                    <MapPin className="h-5 w-5" />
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
                    {item.status === "claimed" ? "Claimed" : "Missing"}
                  </Badge>
                </div>

                <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-[#71717A]">
                  {item.description}
                </p>

                <div className="mt-4 space-y-2 border-t border-[#E4E4E7] pt-3 text-sm text-[#71717A]">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>Lost {formatDate(item.lost_date)}</span>
                  </div>
                </div>

                <div className="mt-4">
                  <Link to="/results/$id" params={{ id: item.id }}>
                    <Button variant="outline" size="sm" className="w-full rounded-xl">
                      <Sparkles className="mr-2 h-4 w-4" />
                      View matches for this item
                    </Button>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-12 rounded-3xl border border-[#E4E4E7] bg-white px-6 py-8 text-center shadow-card">
          <h2 className="text-lg font-semibold text-[#18181B]">Found one of these items?</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#71717A]">
            Report it as found and the matcher will score every lost report against yours.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/found">
              <Button className="h-11 w-full rounded-xl px-5 sm:w-auto">
                <Camera className="mr-2 h-4 w-4" />
                Report a found item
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
