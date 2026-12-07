import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { NavBar } from "@/components/NavBar";
import { CameraCapture } from "@/components/CameraCapture";
import { useCategories } from "@/hooks/use-categories";
import { createFoundItem } from "@/lib/lost-found-api";
import { Loader2, Camera, MapPin, Tag, Info } from "lucide-react";

export const Route = createFileRoute("/found")({
  component: FoundItemReport,
  head: () => ({
    meta: [
      { title: "Report Found Item - Lost and Found Matcher" },
      { name: "description", content: "Report a found item to help reunite it with its owner" },
    ],
  }),
});

type FormValues = {
  name: string;
  location: string;
  description: string;
  category: string;
  image_url: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

const EMPTY_FORM: FormValues = {
  name: "",
  location: "",
  description: "",
  category: "",
  image_url: "",
};

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  if (values.name.trim().length < 2) {
    errors.name = "Item name must be at least 2 characters.";
  }
  if (values.location.trim().length < 2) {
    errors.location = "Location must be at least 2 characters.";
  }
  if (values.category.trim().length === 0) {
    errors.category = "Please choose a category.";
  }
  if (values.description.trim().length < 10) {
    errors.description = "Please describe the item in at least 10 characters.";
  }
  return errors;
}

function FieldError({ message }: { message: string | undefined }) {
  if (!message) {
    return null;
  }
  return <p className="text-sm text-destructive">{message}</p>;
}

function FoundItemReport() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { categories } = useCategories();

  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange =
    (field: keyof FormValues) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value = event.target.value;
      setValues((previous) => ({ ...previous, [field]: value }));
      setErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous));
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(values);
    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    setError(null);

    try {
      const item = await createFoundItem({
        name: values.name.trim(),
        location: values.location.trim(),
        description: values.description.trim(),
        category: values.category,
        image_url: values.image_url.trim() || undefined,
        status: "unclaimed",
      });

      setSuccess(true);
      queryClient.invalidateQueries({ queryKey: ["found-items"] });
      queryClient.invalidateQueries({ queryKey: ["lost-items"] });
      queryClient.invalidateQueries({ queryKey: ["all-matches"] });
      navigate({ to: "/confirmation", search: { kind: "found", id: item.id, name: item.name } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit found item");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 pb-16 pt-28 sm:px-6 lg:px-8">
      <NavBar />

      <div className="mx-auto max-w-2xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Report Found Item
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            Tell us what you found and where. It takes about two minutes.
          </p>
        </div>

        {success ? (
          <Card className="border-emerald-500/30 bg-emerald-500/10">
            <CardHeader>
              <CardTitle className="text-emerald-700">Item reported successfully</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Your found item has been submitted. AI will compare it against lost reports and
                surface likely matches.
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Taking you to your confirmation…
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Found item details</CardTitle>
              <CardDescription>Please provide accurate information about the item.</CardDescription>
            </CardHeader>
            <CardContent>
              {error ? (
                <Alert variant="destructive" className="mb-6">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}

              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">
                    <span className="flex items-center gap-2">
                      <Info className="h-4 w-4" />
                      Item name
                    </span>
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    value={values.name}
                    onChange={handleChange("name")}
                    placeholder="e.g., Black leather wallet"
                    disabled={isSubmitting}
                  />
                  <FieldError message={errors.name} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">
                    <span className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      Where did you find it
                    </span>
                  </Label>
                  <Input
                    id="location"
                    name="location"
                    value={values.location}
                    onChange={handleChange("location")}
                    placeholder="e.g., Central Library, 2nd floor"
                    disabled={isSubmitting}
                  />
                  <FieldError message={errors.location} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">
                    <span className="flex items-center gap-2">
                      <Tag className="h-4 w-4" />
                      Category
                    </span>
                  </Label>
                  <select
                    id="category"
                    name="category"
                    value={values.category}
                    onChange={handleChange("category")}
                    disabled={isSubmitting}
                    className="flex h-11 w-full rounded-md border border-input bg-white px-3 text-sm text-foreground shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.category} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">
                    <span className="flex items-center gap-2">
                      <Info className="h-4 w-4" />
                      Description
                    </span>
                  </Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={values.description}
                    onChange={handleChange("description")}
                    placeholder="Describe the item: colour, brand, marks, what was inside..."
                    className="min-h-[120px]"
                    disabled={isSubmitting}
                  />
                  <FieldError message={errors.description} />
                </div>

                <div className="space-y-2">
                  <Label>
                    <span className="flex items-center gap-2">
                      <Camera className="h-4 w-4" />
                      Photo (optional)
                    </span>
                  </Label>
                  <CameraCapture
                    value={values.image_url}
                    onChange={(dataUrl) =>
                      setValues((previous) => ({ ...previous, image_url: dataUrl }))
                    }
                    disabled={isSubmitting}
                  />
                  <p className="text-xs text-muted-foreground">
                    Take a photo of the item right now with your camera. The AI uses it to
                    describe and match the item more accurately.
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
            Lost something instead?{" "}
            <a href="/lost" className="font-medium text-primary hover:underline">
              Report a lost item
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
