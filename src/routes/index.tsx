import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NavBar } from "@/components/NavBar";
import { MapPin, Camera, Search, ArrowRight, CheckCircle2, Sparkles, Clock } from "lucide-react";
import { useLostItems, useFoundItems, useAllMatches } from "@/hooks";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Foundly - Reunite lost items with their owners" },
      {
        name: "description",
        content: "An AI-powered lost and found matcher that helps reunite lost items with their owners",
      },
      { property: "og:title", content: "Foundly - Reunite lost items" },
      {
        property: "og:description",
        content: "Report lost items and find matches with AI-powered image analysis.",
      },
    ],
  }),
  component: Home,
});

type CardItem = {
  id: string;
  name: string;
  location: string;
  description: string;
  category: string;
  image_url?: string;
  lost_date?: string;
  found_date?: string;
};

// Fallback content so the homepage never looks empty when the API is cold or unreachable.
const demoLostItems: CardItem[] = [
  {
    id: "1",
    name: "Blue Backpack",
    location: "Central Park",
    description: "Navy backpack with red stripes and a laptop sleeve inside.",
    category: "Bags",
    lost_date: "15 Jan 2024",
  },
  {
    id: "2",
    name: "Black Wallet",
    location: "Main Street Coffee Shop",
    description: "Slim black leather wallet holding two bank cards.",
    category: "Wallet",
    lost_date: "14 Jan 2024",
  },
  {
    id: "3",
    name: "Aviator Sunglasses",
    location: "City Bus Station",
    description: "Ray-Ban aviators with a brown hard case.",
    category: "Accessories",
    lost_date: "13 Jan 2024",
  },
];

const demoFoundItems: CardItem[] = [
  {
    id: "1",
    name: "Aviator Sunglasses",
    location: "Central Library",
    description: "Black aviators with a slightly scratched left lens.",
    category: "Accessories",
    found_date: "16 Jan 2024",
  },
  {
    id: "2",
    name: "Black Umbrella",
    location: "Riverside Mall",
    description: "Compact umbrella with blue tips and one bent spoke.",
    category: "Umbrellas",
    found_date: "15 Jan 2024",
  },
  {
    id: "3",
    name: "House Keys",
    location: "Oak Street Gym",
    description: "Three keys on a green carabiner ring.",
    category: "Keys",
    found_date: "14 Jan 2024",
  },
];

function Stat({
  value,
  label,
  to,
}: {
  value: number;
  label: string;
  to?: "/matches" | "/lost-items" | "/found-items";
}) {
  const body = (
    <>
      <div className="text-2xl font-bold text-[#18181B] sm:text-3xl">{value}</div>
      <div className="mt-1 text-xs font-medium text-[#71717A] sm:text-sm">{label}</div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className="px-4 text-center transition-opacity hover:opacity-70">
        {body}
      </Link>
    );
  }

  return <div className="px-4 text-center">{body}</div>;
}

function ItemCard({ item, kind }: { item: CardItem; kind: "lost" | "found" }) {
  const isLost = kind === "lost";
  const date = isLost ? item.lost_date : item.found_date;

  return (
    <Link
      to={isLost ? "/lost-items" : "/found-items"}
      className="group flex h-full flex-col rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E07A5F]/60 hover:shadow-lift"
    >
      <div className="mb-4 flex items-start gap-3">
        <span
          className={
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl " +
            (isLost ? "bg-[#E07A5F]/10 text-[#E07A5F]" : "bg-emerald-50 text-emerald-600")
          }
        >
          {isLost ? <MapPin className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-[#18181B] transition-colors group-hover:text-[#E07A5F]">
            {item.name}
          </h3>
          <p className="truncate text-xs font-medium uppercase tracking-wide text-[#71717A]">
            {item.category}
          </p>
        </div>
        <span
          className={
            "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold " +
            (isLost ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600")
          }
        >
          {isLost ? "Lost" : "Found"}
        </span>
      </div>

      <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-[#71717A]">{item.description}</p>

      <div className="mt-auto space-y-2 border-t border-[#E4E4E7] pt-3 text-sm text-[#71717A]">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0" />
          <span className="truncate">{item.location}</span>
        </div>
        {date ? (
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0" />
            <span>{date}</span>
          </div>
        ) : null}
      </div>
    </Link>
  );
}

function Home() {
  const { lostItems, isLoading: lostLoading } = useLostItems();
  const { foundItems, isLoading: foundLoading } = useFoundItems();
  const { matches } = useAllMatches();
  const [searchTerm, setSearchTerm] = useState("");

  const lostList = (lostLoading && lostItems.length === 0 ? demoLostItems : lostItems) as CardItem[];
  const foundList = (foundLoading && foundItems.length === 0 ? demoFoundItems : foundItems) as CardItem[];

  const query = searchTerm.trim().toLowerCase();
  const matchesQuery = (item: CardItem) =>
    !query ||
    [item.name, item.location, item.category, item.description].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(query),
    );

  const visibleLost = lostList.filter(matchesQuery);
  const visibleFound = foundList.filter(matchesQuery);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <NavBar />

      {/* Hero */}
      <section className="relative overflow-hidden px-5 pb-14 pt-28 sm:pt-32">
        <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 h-96 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(224,122,95,0.16),transparent)]" />

        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#E07A5F] shadow-card backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            AI-powered matching
          </span>

          <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight text-[#18181B] sm:text-5xl">
            Lost something?
            <span className="mt-1 block text-[#E07A5F]">Let us help you get it back.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#71717A] sm:text-lg">
            Report a lost or found item in under two minutes. Foundly compares the details and lets you
            know as soon as there is a likely match.
          </p>

          <div className="mt-8 grid gap-3 text-left sm:grid-cols-2">
            <Link
              to="/lost"
              className="group flex items-center gap-4 rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E07A5F]/60 hover:shadow-lift"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E07A5F]/10 text-[#E07A5F]">
                <MapPin className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-[#18181B]">I lost something</span>
                <span className="block text-sm text-[#71717A]">Report it in 2 minutes</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#71717A] transition-transform group-hover:translate-x-1 group-hover:text-[#E07A5F]" />
            </Link>

            <Link
              to="/found"
              className="group flex items-center gap-4 rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/60 hover:shadow-lift"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Camera className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-[#18181B]">I found something</span>
                <span className="block text-sm text-[#71717A]">Help return it</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#71717A] transition-transform group-hover:translate-x-1 group-hover:text-emerald-600" />
            </Link>
          </div>

          <div className="relative mx-auto mt-6 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#71717A]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by item, place or category"
              aria-label="Search lost and found items"
              className="h-14 w-full rounded-full border border-[#E4E4E7] bg-white pl-12 pr-4 text-base text-[#18181B] shadow-card outline-none transition placeholder:text-[#A1A1AA] focus:border-[#E07A5F] focus:ring-2 focus:ring-[#E07A5F]/20"
            />
          </div>

          <div className="mx-auto mt-8 grid max-w-md grid-cols-3 divide-x divide-[#E4E4E7] rounded-2xl border border-[#E4E4E7] bg-white py-4 shadow-card">
            <Stat value={lostList.length} label="Lost items" to="/lost-items" />
            <Stat value={foundList.length} label="Found items" to="/found-items" />
            <Stat value={matches.length} label="Matches" to="/matches" />
          </div>

          <Link
            to="/matches"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#E07A5F] hover:underline"
          >
            View all matches <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Recently lost */}
      <section className="px-5 pb-4 pt-10">
        <div className="mx-auto max-w-5xl">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#18181B] sm:text-2xl">Recently lost</h2>
              <p className="mt-1 text-sm text-[#71717A]">Recognise one of these? Open it to claim it.</p>
            </div>
            <Link
              to="/lost-items"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#E07A5F] hover:underline"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {visibleLost.length === 0 ? (
            <EmptyState
              title={query ? "No lost items match your search" : "No lost items reported yet"}
              hint={query ? "Try a different word, or clear the search to see everything." : "Nothing here yet. New reports appear here right away."}
              onClear={query ? () => setSearchTerm("") : undefined}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleLost.slice(0, 6).map((item) => (
                <ItemCard key={item.id} item={item} kind="lost" />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recently found */}
      <section className="px-5 pb-4 pt-10">
        <div className="mx-auto max-w-5xl">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#18181B] sm:text-2xl">Recently found</h2>
              <p className="mt-1 text-sm text-[#71717A]">Someone handed these in. Is one of them yours?</p>
            </div>
            <Link
              to="/found-items"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#E07A5F] hover:underline"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {visibleFound.length === 0 ? (
            <EmptyState
              title={query ? "No found items match your search" : "No found items reported yet"}
              hint={query ? "Try a different word, or clear the search to see everything." : "Nothing here yet. New reports appear here right away."}
              onClear={query ? () => setSearchTerm("") : undefined}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleFound.slice(0, 6).map((item) => (
                <ItemCard key={item.id} item={item} kind="found" />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="mt-14 border-y border-[#E4E4E7] bg-white px-5 py-14">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-xl font-bold text-[#18181B] sm:text-2xl">How Foundly works</h2>
          <p className="mx-auto mt-2 max-w-lg text-center text-sm text-[#71717A]">
            Three short steps from lost to found again.
          </p>

          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            <Step
              number="1"
              title="Report it"
              text="Describe the item, add the place and date, and include a photo if you have one."
            />
            <Step
              number="2"
              title="Let it match"
              text="Foundly compares every new report against the opposite list and scores the similarity."
            />
            <Step
              number="3"
              title="Get reunited"
              text="When a strong match appears, you get notified and can arrange the handover."
            />
          </ol>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="px-5 py-14">
        <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl bg-gradient-to-br from-[#E07A5F] to-[#C8634B] px-6 py-10 text-center shadow-lift sm:px-10">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to get it back?</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-white/90 sm:text-base">
            It only takes two minutes, it is free, and you only need to do it once.
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/lost" className="sm:w-auto">
              <Button className="h-12 w-full rounded-xl bg-white px-6 text-base font-semibold text-[#C8634B] shadow-none hover:bg-white/90 sm:w-auto">
                <MapPin className="mr-2 h-4 w-4" />
                Report a lost item
              </Button>
            </Link>
            <Link to="/found" className="sm:w-auto">
              <Button className="h-12 w-full rounded-xl border border-white/40 bg-white/10 px-6 text-base font-semibold text-white shadow-none hover:bg-white/20 sm:w-auto">
                <Camera className="mr-2 h-4 w-4" />
                Report a found item
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E4E4E7] px-5 py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-[#E07A5F]" />
            <span className="font-display text-base font-bold text-[#18181B]">Foundly</span>
          </div>
          <nav className="flex items-center gap-5 text-sm text-[#71717A]">
            <Link to="/lost-items" className="transition-colors hover:text-[#E07A5F]">
              Lost items
            </Link>
            <Link to="/found-items" className="transition-colors hover:text-[#E07A5F]">
              Found items
            </Link>
            <Link to="/matches" className="transition-colors hover:text-[#E07A5F]">
              Matches
            </Link>
          </nav>
          <p className="text-xs text-[#71717A]">Reuniting lost items with their owners.</p>
        </div>
      </footer>
    </div>
  );
}

function Step({ number, title, text }: { number: string; title: string; text: string }) {
  return (
    <li className="rounded-2xl border border-[#E4E4E7] bg-[#FAF9F6] p-5">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E07A5F] text-sm font-bold text-white">
        {number}
      </span>
      <h3 className="mt-4 text-base font-semibold text-[#18181B]">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[#71717A]">{text}</p>
    </li>
  );
}

function EmptyState({
  title,
  hint,
  onClear,
}: {
  title: string;
  hint: string;
  onClear?: (() => void) | undefined;
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[#E4E4E7] bg-white/70 px-6 py-8 text-center sm:flex-row sm:text-left">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5F0EB] text-[#A1A1AA]">
        <Search className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#18181B]">{title}</p>
        <p className="text-sm text-[#71717A]">{hint}</p>
      </div>
      {onClear ? (
        <button
          type="button"
          onClick={onClear}
          className="shrink-0 rounded-full border border-[#E4E4E7] bg-white px-4 py-2 text-sm font-semibold text-[#E07A5F] transition-colors hover:bg-[#F5F0EB]"
        >
          Clear search
        </button>
      ) : null}
    </div>
  );
}
