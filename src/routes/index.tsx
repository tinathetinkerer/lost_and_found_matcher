import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { MapPin, Camera, CheckCircle, Search, Clock, Users, Shield } from "lucide-react";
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

// Demo data for when backend is not available
const demoLostItems = [
  {
    id: "1",
    name: "Blue Backpack",
    location: "Central Park",
    description: "Blue backpack with red stripes, lost during afternoon walk",
    category: "Personal Items",
    lost_date: "2024-01-15",
    status: "unclaimed",
  },
  {
    id: "2",
    name: "Black Wallet",
    location: "Main Street Coffee Shop",
    description: "Black leather wallet with business cards inside",
    category: "Wallet/Purses",
    lost_date: "2024-01-14",
    status: "unclaimed",
  },
  {
    id: "3",
    name: "Sunglasses",
    location: "City Bus Station",
    description: "Ray-Ban aviator sunglasses in brown case",
    category: "Accessories",
    lost_date: "2024-01-13",
    status: "unclaimed",
  },
];

const demoFoundItems = [
  {
    id: "1",
    name: "Sunglasses",
    location: "Central Library",
    description: "Black aviator sunglasses, slightly scratched lens",
    category: "Accessories",
    found_date: "2024-01-16",
    status: "unclaimed",
  },
  {
    id: "2",
    name: "Umbrella",
    location: "Shopping Mall",
    description: "Black umbrella with blue tips, one broken spoke",
    category: "Outerwear",
    found_date: "2024-01-15",
    status: "unclaimed",
  },
];

const demoMatches = [
  {
    found_item: demoFoundItems[0],
    lost_item: demoLostItems[2],
    match_score: 0.85,
    match_reason: "Similar description and location",
    key_similarities: ["Black color", "Aviator style"],
    key_differences: ["Scratched lens"],
    confidence: 0.85,
  },
];

function Home() {
  const { lostItems, isLoading: lostLoading } = useLostItems();
  const { foundItems, isLoading: foundLoading } = useFoundItems();
  const { matches, isLoading: matchesLoading } = useMatchFoundItems();
  const [isLoading, setIsLoading] = useState(true);

  // Show loading state briefly
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const displayLostItems = lostLoading && lostItems.length === 0 ? demoLostItems : lostItems;
  const displayFoundItems = foundLoading && foundItems.length === 0 ? demoFoundItems : foundItems;
  const displayMatches = matchesLoading && matches.length === 0 ? demoMatches : matches;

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
              <div className="text-3xl font-bold text-[#18181B]">{displayLostItems.length}</div>
              <div className="text-sm text-[#71717A]">Lost Items</div>
            </div>
            <div className="space-y-2">
              <div className="text-3xl font-bold text-[#18181B]">{displayFoundItems.length}</div>
              <div className="text-sm text-[#71717A]">Found Items</div>
            </div>
            <div className="space-y-2">
              <div className="text-3xl font-bold text-[#18181B]">{displayMatches.length}</div>
              <div className="text-sm text-[#71717A]">Matches</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-[#F5F0EB]">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-3xl font-semibold text-center mb-16">Why use Foundly?</h2>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="h-12 w-12 rounded-xl bg-[#E07A5F]/10 flex items-center justify-center mb-6">
                <CheckCircle className="h-6 w-6 text-[#E07A5F]" />
              </div>
              <h3 className="text-xl font-semibold mb-3">AI-Powered Matching</h3>
              <p className="text-[#71717A]">
                Our intelligent algorithms analyze item descriptions and images to find the best matches.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="h-12 w-12 rounded-xl bg-[#E07A5F]/10 flex items-center justify-center mb-6">
                <Users className="h-6 w-6 text-[#E07A5F]" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Community Powered</h3>
              <p className="text-[#71717A]">
                Join thousands of users working together to return lost items to their owners.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="h-12 w-12 rounded-xl bg-[#E07A5F]/10 flex items-center justify-center mb-6">
                <Shield className="h-6 w-6 text-[#E07A5F]" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Secure & Private</h3>
              <p className="text-[#71717A]">
                Your data is protected with encryption and our strict privacy policy.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Lost Items */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center justify-between mb-12">
            <h2 className="text-3xl font-semibold">Recent Lost Items</h2>
            <Link to="/lost">
              <Button variant="outline" className="text-sm">
                View All Lost Items
              </Button>
            </Link>
          </div>

          {displayLostItems.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl">
              <Search className="h-12 w-12 text-[#71717A] mx-auto mb-4" />
              <p className="text-[#71717A]">No lost items reported yet.</p>
              <p className="text-sm text-[#71717A] mt-2">Be the first to report one!</p>
              <Link to="/lost" className="mt-4 inline-block">
                <Button className="bg-[#E07A5F] text-white">Report Lost Item</Button>
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayLostItems.slice(0, 6).map((item) => (
                <div key={item.id} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-lg">{item.name}</h3>
                      <p className="text-sm text-[#71717A]">{item.category}</p>
                    </div>
                    <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
                      Lost
                    </span>
                  </div>
                  <p className="text-[#71717A] text-sm mb-4 line-clamp-2">{item.description}</p>
                  <div className="flex items-center gap-2 text-sm text-[#71717A]">
                    <MapPin className="h-4 w-4" />
                    <span>{item.location}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Found Items */}
      <section className="py-20 bg-[#F5F0EB]">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex items-center justify-between mb-12">
            <h2 className="text-3xl font-semibold">Recent Found Items</h2>
            <Link to="/found">
              <Button variant="outline" className="text-sm">
                View All Found Items
              </Button>
            </Link>
          </div>

          {displayFoundItems.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl">
              <Search className="h-12 w-12 text-[#71717A] mx-auto mb-4" />
              <p className="text-[#71717A]">No found items reported yet.</p>
              <p className="text-sm text-[#71717A] mt-2">Help reunite items with their owners!</p>
              <Link to="/found" className="mt-4 inline-block">
                <Button className="bg-[#F5F0EB] text-[#18181B] border border-[#E4E4E7]">Report Found Item</Button>
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayFoundItems.slice(0, 6).map((item) => (
                <div key={item.id} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-lg">{item.name}</h3>
                      <p className="text-sm text-[#71717A]">{item.category}</p>
                    </div>
                    <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                      Found
                    </span>
                  </div>
                  <p className="text-[#71717A] text-sm mb-4 line-clamp-2">{item.description}</p>
                  <div className="flex items-center gap-2 text-sm text-[#71717A]">
                    <MapPin className="h-4 w-4" />
                    <span>{item.location}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Matching Success */}
      {displayMatches.length > 0 && (
        <section className="py-20">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-3xl font-semibold mb-12">Recent Matches</h2>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayMatches.map((match, i) => (
                <div key={i} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 border-l-4 border-green-500">
                  <div className="flex items-start justify-between mb-4">
                    <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                      Match Found!
                    </span>
                  </div>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="h-16 w-16 rounded-lg overflow-hidden bg-[#F5F0EB] flex items-center justify-center">
                      <CheckCircle className="h-8 w-8 text-[#E07A5F]" />
                    </div>
                    <div>
                      <h3 className="font-medium">{match.lost_item.name}</h3>
                      <p className="text-sm text-[#71717A]">Found: {match.found_item.name}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-[#71717A]">{match.match_reason}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-[#71717A]">Match Score: <span className="font-bold">{(match.match_score * 100).toFixed(0)}%</span></span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How It Works */}
      <section className="py-20 bg-[#F5F0EB]">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-3xl font-semibold text-center mb-16">How it works</h2>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="h-12 w-12 rounded-xl bg-[#E07A5F]/10 flex items-center justify-center mb-6">
                <MapPin className="h-6 w-6 text-[#E07A5F]" />
              </div>
              <h3 className="text-xl font-semibold mb-3">1. Report Lost Item</h3>
              <p className="text-[#71717A]">
                Describe your lost item and let us know where and when it was lost. Add a photo if you have one.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="h-12 w-12 rounded-xl bg-[#E07A5F]/10 flex items-center justify-center mb-6">
                <Camera className="h-6 w-6 text-[#E07A5F]" />
              </div>
              <h3 className="text-xl font-semibold mb-3">2. Report Found Item</h3>
              <p className="text-[#71717A]">
                Upload a photo of a found item and describe its details. We'll match it with reported lost items.
              </p>
            </div>

            <div className="bg-white p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="h-12 w-12 rounded-xl bg-[#E07A5F]/10 flex items-center justify-center mb-6">
                <Clock className="h-6 w-6 text-[#E07A5F]" />
              </div>
              <h3 className="text-xl font-semibold mb-3">3. Get Reunited</h3>
              <p className="text-[#71717A]">
                Receive instant notifications when potential matches are found. Connect with owners or find your items quickly.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 bg-[#E07A5F] text-white">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-3xl font-semibold mb-6">Ready to help reunite lost items?</h2>
          <p className="text-lg mb-8 opacity-90">
            Join our community of volunteers working together to return lost items to their owners.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/lost">
              <Button className="bg-white text-[#E07A5F] hover:bg-gray-100 px-6 py-3 rounded-lg font-medium transition-all duration-150">
                Report a Lost Item
              </Button>
            </Link>
            <Link to="/found">
              <Button className="bg-[#C8634B] text-white hover:bg-[#B0573E] px-6 py-3 rounded-lg font-medium transition-all duration-150">
                Report a Found Item
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
