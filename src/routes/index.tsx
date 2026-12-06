import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MapPin, Camera, Search, ArrowRight, CheckCircle, Sparkles } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { useLostItems, useFoundItems } from "@/hooks";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Foundly - Reunite lost items with their owners" },
      { name: "description", content: "An AI-powered lost and found matcher" },
    ],
  }),
  component: Home,
});

const demoLostItems = [
  { id: "1", name: "Blue Backpack", location: "Central Park", category: "Bags", image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=300&fit=crop" },
  { id: "2", name: "Black Wallet", location: "Coffee Shop", category: "Wallet", image: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&h=300&fit=crop" },
  { id: "3", name: "Sunglasses", location: "Bus Station", category: "Accessories", image: "https://images.unsplash.com/photo-1511499767150-a43a377e3a77?w=400&h=300&fit=crop" },
];

const demoFoundItems = [
  { id: "1", name: "Sunglasses", location: "Library", category: "Accessories", image: "https://images.unsplash.com/photo-1511499767150-a43a377e3a77?w=400&h=300&fit=crop" },
  { id: "2", name: "Umbrella", location: "Shopping Mall", category: "Outerwear", image: "https://images.unsplash.com/photo-1516339403926-39504dfd474c?w=400&h=300&fit=crop" },
];

function Home() {
  const { lostItems, isLoading: lostLoading } = useLostItems();
  const { foundItems, isLoading: foundLoading } = useFoundItems();
  const [searchTerm, setSearchTerm] = useState("");

  const displayLostItems = lostLoading && lostItems.length === 0 ? demoLostItems : lostItems;
  const displayFoundItems = foundLoading && foundItems.length === 0 ? demoFoundItems : foundItems;

  const filteredLostItems = displayLostItems.filter(
    (item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase())

  return (
    <div className="min-h-screen bg-white">
      <NavBar />

      {/* Hero Section */}
      <section className="pt-40 pb-16 px-6">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-4xl sm:text-6xl font-bold text-[#18181B] mb-6 leading-tight">
            Lost something?
            <span className="text-[#E07A5F]"> We will help you find it.</span>
          </h1>
          <p className="text-lg text-[#71717A] mb-10 max-w-2xl mx-auto">
            The easiest way to report lost items and find what has been lost.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Link to="/lost">
              <Button className="w-full sm:w-auto bg-[#E07A5F] hover:bg-[#C8634B] text-white px-8 py-6 text-lg rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all">
                <MapPin className="mr-3 h-5 w-5" />
                I Lost Something
              </Button>
            </Link>
            <Link to="/found">
              <Button className="w-full sm:w-auto bg-[#18181B] hover:bg-[#27272A] text-white px-8 py-6 text-lg rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all">
                <Camera className="mr-3 h-5 w-5" />
                I Found Something
              </Button>
            </Link>
          </div>

          <div className="max-w-xl mx-auto">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#71717A]" />
              <input
                type="text"
                placeholder="Search for lost or found items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-xl border border-[#E4E4E7] bg-white text-[#18181B] placeholder:text-[#71717A] focus:outline-none focus:ring-2 focus:ring-[#E07A5F] focus:border-transparent"
              />
            </div>

      {/* Quick Stats */}
      <section className="py-12 border-y border-[#E4E4E7] bg-[#FAFAFA]">
        <div className="mx-auto max-w-4xl px-6">
          <div className="grid grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-[#E07A5F]">{displayLostItems.length}</div>
              <div className="text-sm text-[#71717A] mt-1">Lost Items</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-[#E07A5F]">{displayFoundItems.length}</div>
              <div className="text-sm text-[#71717A] mt-1">Found Items</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-[#E07A5F]">{Math.min(displayLostItems.length, displayFoundItems.length)}</div>
              <div className="text-sm text-[#71717A] mt-1">Potential Matches</div>
            </div>
          </div>
        </div>
      </section>

      {/* Lost Items */}
      <section className="py-20 px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-2xl font-bold text-[#18181B]">Recent Lost Items</h2>
            <Link to="/lost" className="text-[#E07A5F] hover:text-[#C8634B] font-medium flex items-center gap-2">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {filteredLostItems.length === 0 ? (
            <div className="text-center py-16 bg-[#FAFAFA] rounded-2xl">
              <Search className="h-12 w-12 text-[#71717A] mx-auto mb-4" />
              <p className="text-[#71717A]">No items match your search.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLostItems.slice(0, 6).map((item) => (
                <div key={item.id} className="bg-white p-6 rounded-2xl border border-[#E4E4E7] hover:border-[#E07A5F] hover:shadow-lg transition-all cursor-pointer group">
                  <div className="flex items-start justify-between mb-4">
                    <div className="h-12 w-12 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                      <MapPin className="h-6 w-6 text-red-600" />
                    </div>
                    <span className="text-xs font-medium text-red-600 bg-red-100 px-3 py-1 rounded-full">Lost</span>
                  </div>
                  <h3 className="font-semibold text-lg text-[#18181B] mb-1 group-hover:text-[#E07A5F] transition-colors">{item.name}</h3>
                  <p className="text-sm text-[#71717A] mb-3">{item.category}</p>
                  <div className="flex items-center gap-2 text-sm text-[#71717A]">
                    <MapPin className="h-4 w-4" />
                    <span className="truncate">{item.location}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
          </div>
        </div>
      </section>
  );


      {/* Found Items */}
      <section className="py-20 px-6 bg-[#FAFAFA]">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-2xl font-bold text-[#18181B]">Recent Found Items</h2>
            <Link to="/found" className="text-[#E07A5F] hover:text-[#C8634B] font-medium flex items-center gap-2">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayFoundItems.slice(0, 6).map((item) => (
              <div key={item.id} className="bg-white p-6 rounded-2xl border border-[#E4E4E7] hover:border-[#E07A5F] hover:shadow-lg transition-all cursor-pointer group">
                <div className="flex items-start justify-between mb-4">
                  <div className="h-12 w-12 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
                    <Camera className="h-6 w-6 text-green-600" />
                  </div>
                  <span className="text-xs font-medium text-green-600 bg-green-100 px-3 py-1 rounded-full">Found</span>
                </div>
                <h3 className="font-semibold text-lg text-[#18181B] mb-1 group-hover:text-[#E07A5F] transition-colors">{item.name}</h3>
                <p className="text-sm text-[#71717A] mb-3">{item.category}</p>
                <div className="flex items-center gap-2 text-sm text-[#71717A]">
                  <MapPin className="h-4 w-4" />
                  <span className="truncate">{item.location}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold text-[#18181B] mb-12">How it works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="h-16 w-16 rounded-2xl bg-[#E07A5F] text-white flex items-center justify-center mx-auto mb-6 text-2xl font-bold">1</div>
              <h3 className="font-semibold text-lg text-[#18181B] mb-2">Report</h3>
              <p className="text-[#71717A]">Tell us about your lost or found item in under 2 minutes.</p>
            </div>
            <div className="text-center">
              <div className="h-16 w-16 rounded-2xl bg-[#E07A5F] text-white flex items-center justify-center mx-auto mb-6 text-2xl font-bold">2</div>
              <h3 className="font-semibold text-lg text-[#18181B] mb-2">Match</h3>
              <p className="text-[#71717A]">Our AI finds potential matches automatically.</p>
            </div>
            <div className="text-center">
              <div className="h-16 w-16 rounded-2xl bg-[#E07A5F] text-white flex items-center justify-center mx-auto mb-6 text-2xl font-bold">3</div>
              <h3 className="font-semibold text-lg text-[#18181B] mb-2">Reunite</h3>
              <p className="text-[#71717A]">Connect with the owner or finder to get your item back.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-[#18181B] text-white">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-lg mb-8 opacity-80">Join hundreds of people reuniting lost items every day.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/lost">
              <Button className="w-full sm:w-auto bg-[#E07A5F] hover:bg-[#C8634B] text-white px-8 py-6 text-lg rounded-xl font-semibold">
                Report Lost Item
              </Button>
            </Link>
            <Link to="/found">
              <Button className="w-full sm:w-auto bg-white text-[#18181B] hover:bg-gray-100 px-8 py-6 text-lg rounded-xl font-semibold">
                Report Found Item
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-[#E4E4E7]">
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-6 w-6 text-[#E07A5F]" />
            <span className="font-bold text-[#18181B]">Foundly</span>
          </div>
          <p className="text-sm text-[#71717A]">© 2024 Foundly. Reuniting lost items with their owners.</p>
        </div>
      </footer>
    </div>
  );
}

export default Home;