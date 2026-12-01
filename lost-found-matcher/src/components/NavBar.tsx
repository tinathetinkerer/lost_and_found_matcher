import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Network, Plus, Search, Sparkles } from "lucide-react";
import { AddSparkDialog } from "@/components/AddSparkDialog";
import { SearchSparks } from "@/components/SearchSparks";

export function NavBar() {
  const [addOpen, setAddOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
        <div className="pointer-events-auto mx-auto flex max-w-6xl items-center gap-3 px-5 pt-5">
          <Link to="/" className="group flex items-center gap-2 pr-2">
            <Sparkles className="h-4 w-4 text-ember" />
            <span className="font-display text-lg tracking-tight">Emberfield</span>
          </Link>

          <nav className="glass ml-auto flex items-center gap-1 rounded-full p-1.5 shadow-lift">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs text-foreground/80 transition-colors hover:bg-ember/15 hover:text-ember"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add a spark</span>
            </button>
            <button
              type="button"
              onClick={() => navigate({ to: "/network", search: { tag: "" } })}
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs text-foreground/80 transition-colors hover:bg-ember/15 hover:text-ember"
            >
              <Network className="h-4 w-4" />
              <span className="hidden sm:inline">Network</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs text-foreground/80 transition-colors hover:bg-ember/15 hover:text-ember"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </nav>
        </div>
      </header>

      <AddSparkDialog open={addOpen} onOpenChange={setAddOpen} />
      <SearchSparks open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
