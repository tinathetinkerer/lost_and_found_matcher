import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { MapPin, Camera, CheckCircle, Search, MapPinIcon } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { useLostItems, useFoundItems, useMatchFoundItems } from "@/hooks";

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

function Home() {
  const { lostItems } = useLostItems();
  const { foundItems } = useFoundItems();
  const { matches } = useMatchFoundItems();

  return (
    <div className="min-h-screen bg-background">
      <NavBar />

      {/* Hero Section */}
      <section className="pt-32 pb-20 bg-background">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h1 className="text-5xl sm:text-7xl font-semibold tracking-tight mb-6">
            Reunite lost items
            <br className="hidden sm:block" />
            <span className="text-[#E07A5F]">with their owners</span>
          </h1>
          <p className="text-lg sm:text-xl text-[#71717A] mb-8 max-w-2xl mx-auto">
            An AI-powered platform that matches lost and found items using image recognition
            and smart algorithms.
          </p>

          <div className="flex flex-wrap justify-center gap-4 mb-12">
            <Link to="/lost">
              <Button className="bg-[#E07A5F] hover:bg-[#C8634B] text-white px-6 py-3 rounded-lg font-medium transition-all duration-150">
                <MapPin className="mr-2 h-4 w-4" />
                Report a Lost Item
              </Button>
            </Link>
            <Link to="/found">
              <Button className="bg-[#F5F0EB] hover:bg-[#EFE9E4] text-[#18181B] px-6 py-3 rounded-lg font-medium transition-all duration-150 border border-[#E4E4E7]">
                <Camera className="mr-2 h-4 w-4" />
                Report a Found Item
              </Button>
            </Link>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto pt-8">
            <div className="space-y-2">
              <div className="text-3xl font-bold text-[#18181B]">{lostItems.length}</div>
              <div className="text-sm text-[#71717A]">Lost Items</div>
            </div>
            <div className="space-y-2">
              <div className="text-3xl font-bold text-[#18181B]">{foundItems.length}</div>
              <div className="text-sm text-[#71717A]">Found Items</div>
            </div>
            <div className="space-y-2">
              <div className="text-3xl font-bold text-[#18181B]">{matches.length}</div>
              <div className="text-sm text-[#71717A]">Matches</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-[#F5F0EB]">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-3xl font-semibold text-center mb-16">How it works</h2>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="h-12 w-12 rounded-xl bg-[#E07A5F]/10 flex items-center justify-center mb-6">
                <MapPin className="h-6 w-6 text-[#E07A5F]" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Report Lost Item</h3>
              <p className="text-[#71717A]">
                Describe your lost item and upload a photo. Our AI will analyze the details
                to help find matches.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="h-12 w-12 rounded-xl bg-[#E07A5F]/10 flex items-center justify-center mb-6">
                <Camera className="h-6 w-6 text-[#E07A5F]" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Report Found Item</h3>
              <p className="text-[#71717A]">
                Upload a photo of a found item and describe its details. We'll match it
                with reported lost items.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="h-12 w-12 rounded-xl bg-[#E07A5F]/10 flex items-center justify-center mb-6">
                <CheckCircle className="h-6 w-6 text-[#E07A5F]" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Get Notified</h3>
              <p className="text-[#71717A]">
                Receive instant notifications when potential matches are found. Connect
                with owners or find your items quickly.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Matches */}
      {matches.length > 0 && (
        <section className="py-20">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-3xl font-semibold mb-12">Recent Matches</h2>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {matches.slice(0, 6).map((match, i) => (
                <div key={i} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="flex items-start justify-between mb-4">
                    <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">Excellent Match</span>
                  </div>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="h-16 w-16 rounded-lg overflow-hidden bg-[#F5F0EB]">
                      <img
                        src={match.matchedImage}
                        alt="Matched item"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                          e.currentTarget.parentElement.innerHTML = '<div class="h-full w-full flex items-center justify-center text-3xl">📷</div>';
                        }}
                      />
                    </div>
                    <div>
                      <h3 className="font-medium">{match.matchedTitle}</h3>
                      <p className="text-sm text-[#71717A]">{match.matchedLocation}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-[#71717A]">{match.itemType}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-[#71717A]">{match.matchedLocation}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Empty State */}
      {matches.length === 0 && (
        <section className="py-20">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <div className="h-20 w-20 rounded-full bg-[#F5F0EB] flex items-center justify-center mx-auto mb-6">
              <Search className="h-10 w-10 text-[#71717A]" />
            </div>
            <h2 className="text-2xl font-semibold mb-4">No matches yet</h2>
            <p className="text-[#71717A] mb-8 max-w-md mx-auto">
              Be the first to report a lost or found item. Our AI will help match them
              automatically.
            </p>
            <div className="flex gap-4 justify-center">
              <Link to="/lost">
                <Button className="bg-[#E07A5F] hover:bg-[#C8634B] text-white px-6 py-3 rounded-lg font-medium transition-all duration-150">Report Lost Item</Button>
              </Link>
              <Link to="/found">
                <Button className="bg-[#F5F0EB] hover:bg-[#EFE9E4] text-[#18181B] px-6 py-3 rounded-lg font-medium transition-all duration-150 border border-[#E4E4E7]">Report Found Item</Button>
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default Home;
