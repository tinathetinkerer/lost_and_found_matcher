import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { MapPin, Camera, Search, CheckCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NavBar() {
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
            <CheckCircle className="h-6 w-6 text-[#E07A5F]" />
            <span className="font-display text-xl font-bold tracking-tight text-[#18181B]">Foundly</span>
          </Link>

          <nav className="glass ml-auto flex items-center gap-1 rounded-full p-1.5 shadow-lift bg-white/80 backdrop-blur-sm border border-[#E4E4E7]">
            <Link to="/lost">
              <Button className="rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-[#F5F0EB] border border-[#E4E4E7]">
                <MapPin className="mr-2 h-4 w-4" />
                Lost
              </Button>
            </Link>
            <Link to="/found">
              <Button className="rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-[#F5F0EB] border border-[#E4E4E7]">
                <Camera className="mr-2 h-4 w-4" />
                Found
              </Button>
            </Link>
            <Link to="/matches">
              <Button className="rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-[#F5F0EB] border border-[#E4E4E7]">
                <Sparkles className="mr-2 h-4 w-4" />
                Matches
              </Button>
            </Link>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs text-[#71717A] transition-colors hover:bg-[#F5F0EB]"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </nav>
        </div>
      </header>
    </>
  );
}
