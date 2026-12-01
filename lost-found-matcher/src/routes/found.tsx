import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Camera, MapPin, Tag, Info } from "lucide-react";
import { createFoundItem, getCategories } from "@/lib/lost-found-api";

const foundItemSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  location: z.string().min(2, "Location must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  category: z.string().min(1, "Please select a category"),
  image_url: z.string().optional().or(z.literal("")),
});

type FoundItemForm = z.infer<typeof foundItemSchema>;

export const Route = createFileRoute("/found")({
  component: FoundItemReport,
  head: () => ({
    meta: [
      { title: "Report Found Item - Lost and Found Matcher" },
      { name: "description", content: "Report a found item to help reunite it with its owner" },
    ],
  }),
});

function FoundItemReport() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [categories, setCategories] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FoundItemForm>({
    resolver: zodResolver(foundItemSchema),
    defaultValues: {
      name: "",
      location: "",
      description: "",
      category: "",
      image_url: "",
    },
  });

  const onSubmit = async (data: FoundItemForm) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const item = await createFoundItem({
        name: data.name,
        location: data.location,
        description: data.description,
        category: data.category,
        image_url: data.image_url || undefined,
        status: "unclaimed" as const,
      });

      setSuccess(true);
      queryClient.invalidateQueries({ queryKey: ["found-items"] });
      queryClient.invalidateQueries({ queryKey: ["lost-items"] });
      setTimeout(() => {
        navigate({ to: "/" });
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit found item");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Report Found Item
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Help reunite lost items with their owners by reporting what you found
          </p>
        </div>

        {success ? (
          <Card className="border-green-500/30 bg-green-500/10">
            <CardHeader>
              <CardTitle className="text-green-600 dark:text-green-400">Item Reported Successfully!</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Your found item has been submitted. An AI analysis will be performed to help match it with any lost reports.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Found Item Details</CardTitle>
              <CardDescription>
                Please provide accurate information about the item you found
              </CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <Alert variant="destructive" className="mb-6">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Name Field */}
                <div className="space-y-2">
                  <Label htmlFor="name">
                    <div className="flex items-center gap-2">
                      <Info className="h-4 w-4" />
                      Item Name
                    </div>
                  </Label>
                  <Input
                    id="name"
                    {...form.register("name")}
                    placeholder="e.g., Black Leather Wallet"
                    disabled={isSubmitting}
                  />
                  {form.formState.errors.name && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.name.message}
                    </p>
                  )}
                </div>

                {/* Location Field */}
                <div className="space-y-2">
                  <Label htmlFor="location">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      Where Found
                    </div>
                  </Label>
                  <Input
                    id="location"
                    {...form.register("location")}
                    placeholder="e.g., Central Library, 2nd Floor"
                    disabled={isSubmitting}
                  />
                  {form.formState.errors.location && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.location.message}
                    </p>
                  )}
                </div>

                {/* Category Field */}
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <div className="relative">
                    <Tag className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <select
                      id="category"
                      {...form.register("category")}
                      disabled={isSubmitting}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-9 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">Select a category</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  {form.formState.errors.category && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.category.message}
                    </p>
                  )}
                </div>

                {/* Description Field */}
                <div className="space-y-2">
                  <Label htmlFor="description">
                    <div className="flex items-center gap-2">
                      <Info className="h-4 w-4" />
                      Description
                    </div>
                  </Label>
                  <Textarea
                    id="description"
                    {...form.register("description")}
                    placeholder="Describe the item in detail..."
                    className="min-h-[120px]"
                    disabled={isSubmitting}
                  />
                  {form.formState.errors.description && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.description.message}
                    </p>
                  )}
                </div>

                {/* Image URL Field */}
                <div className="space-y-2">
                  <Label htmlFor="image_url">
                    <div className="flex items-center gap-2">
                      <Camera className="h-4 w-4" />
                      Image URL (Optional)
                    </div>
                  </Label>
                  <Input
                    id="image_url"
                    {...form.register("image_url")}
                    placeholder="https://example.com/image.jpg"
                    disabled={isSubmitting}
                  />
                  <p className="text-xs text-muted-foreground">
                    Paste a URL to an image of the found item. This helps AI analyze the item.
                  </p>
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Report Found Item"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">
            Already reported an item?{" "}
            <a href="/lost" className="text-primary hover:underline">
              Check for matches
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

// Load categories on mount
FoundItemReport.useLoaderData = async () => {
  try {
    const categories = await getCategories();
    return { categories };
  } catch {
    return { categories: [] };
  }
};