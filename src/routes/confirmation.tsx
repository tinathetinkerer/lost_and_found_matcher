import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NavBar } from "@/components/NavBar";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  MapPin,
  Sparkles,
  Search,
} from "lucide-react";

type ConfirmationSearch = {
  kind: "lost" | "found";
  id: string;
  name: string;
};

export const Route = createFileRoute("/confirmation")({
  validateSearch: (search: Record<string, unknown>): ConfirmationSearch => ({
    kind: search["kind"] === "found" ? "found" : "lost",
    id: typeof search["id"] === "string" ? search["id"] : "",
    name: typeof search["name"] === "string" ? search["name"] : "",
  }),
  component: ConfirmationPage,
  head: () => ({
    meta: [
      { title: "Report submitted - Lost and Found Matcher" },
      {
        name: "description",
        content: "Your report is in. Browse the opposite list or check your matches.",
      },
    ],
  }),
});

function ConfirmationPage() {
  const { kind, id, name } = Route.useSearch();
  const reportedLost = kind === "lost";

  return (
    <div className="min-h-screen bg-background px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <NavBar />

      <div className="mx-auto max-w-2xl">
        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardHeader className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <CardTitle className="mt-4 text-2xl text-emerald-700">
              {reportedLost ? "Your lost item is in." : "Thank you for handing it in."}
            </CardTitle>
            <CardDescription className="mx-auto mt-2 max-w-md text-base">
              {reportedLost
                ? "We saved your report and will keep comparing it against everything that gets handed in."
                : "We saved your report and will keep comparing it against everything people report as lost."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 text-center">
              <p className="text-xs font-medium uppercase tracking-wide text-[#71717A]">
                {reportedLost ? "Lost item" : "Found item"}
              </p>
              <p className="mt-1 text-base font-semibold text-[#18181B]">
                {name || (reportedLost ? "Your report" : "Your find")}
              </p>
              <Badge variant="outline" className="mt-2">
                Report ID: {id || "pending"}
              </Badge>
            </div>

            <div className="space-y-3">
              {reportedLost ? (
                <Link to="/found-items" className="block">
                  <Button className="h-12 w-full justify-between rounded-xl px-5 text-base">
                    <span className="flex items-center gap-2">
                      <Camera className="h-5 w-5" />
                      View all found items
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <Link to="/lost-items" className="block">
                  <Button className="h-12 w-full justify-between rounded-xl px-5 text-base">
                    <span className="flex items-center gap-2">
                      <MapPin className="h-5 w-5" />
                      View all lost items
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              )}

              <Link to="/matches" className="block">
                <Button
                  variant="outline"
                  className="h-12 w-full justify-between rounded-xl px-5 text-base"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5" />
                    View all matches
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>

              {reportedLost && id ? (
                <Link to="/results/$id" params={{ id }} className="block">
                  <Button
                    variant="outline"
                    className="h-12 w-full justify-between rounded-xl px-5 text-base"
                  >
                    <span className="flex items-center gap-2">
                      <Search className="h-5 w-5" />
                      See matches for this item
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : null}
            </div>

            <p className="text-center text-sm text-muted-foreground">
              {reportedLost
                ? "Found it already? Report it as claimed from your match list."
                : "Someone will be able to claim the item from the match list."}
            </p>
          </CardContent>
        </Card>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 text-sm text-muted-foreground sm:flex-row">
          <Link to="/lost" className="font-medium text-primary hover:underline">
            Report another lost item
          </Link>
          <span className="hidden sm:inline">·</span>
          <Link to="/found" className="font-medium text-primary hover:underline">
            Report another found item
          </Link>
          <span className="hidden sm:inline">·</span>
          <Link to="/" className="font-medium text-primary hover:underline">
            Back home
          </Link>
        </div>
      </div>
    </div>
  );
}
