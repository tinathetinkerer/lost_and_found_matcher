import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";
import { toast } from "sonner";
import { useSparks, type SparkKind } from "@/lib/sparks";

const kinds: SparkKind[] = ["thought", "quote", "link", "image"];

export function AddSparkDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { addSpark } = useSparks();
  const [kind, setKind] = useState<SparkKind>("thought");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [source, setSource] = useState("");
  const [url, setUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  const reset = () => {
    setKind("thought");
    setTitle("");
    setBody("");
    setSource("");
    setUrl("");
    setImageUrl("");
    setTagDraft("");
    setTags([]);
  };

  const commitTag = () => {
    const t = tagDraft.trim().toLowerCase().replace(/\s+/g, "-");
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagDraft("");
  };

  const submit = () => {
    if (!title.trim()) {
      toast.error("Give the spark a name so it can call you back.");
      return;
    }
    if (!tags.length) {
      toast.error("Add at least one keyword — that's how it finds its neighbours.");
      return;
    }
    addSpark({
      kind,
      title: title.trim(),
      body: body.trim(),
      tags,
      ...(source.trim() ? { source: source.trim() } : {}),
      ...(url.trim() ? { url: url.trim() } : {}),
      ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : {}),
    });
    toast.success("Spark caught. It will come back for you.");
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Catch a spark</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          <div className="flex flex-wrap gap-2">
            {kinds.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded-full border px-3 py-1.5 text-xs capitalize transition-colors ${
                  kind === k
                    ? "border-ember/60 bg-ember/15 text-ember"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">The idea, in a line</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="body">{kind === "quote" ? "The quote" : "Why it sparked"}</Label>
            <Textarea
              id="body"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>

          {kind === "quote" && (
            <div className="space-y-2">
              <Label htmlFor="source">Who said it</Label>
              <Input id="source" value={source} onChange={(e) => setSource(e.target.value)} />
            </div>
          )}

          {kind === "link" && (
            <div className="space-y-2">
              <Label htmlFor="url">Link</Label>
              <Input
                id="url"
                placeholder="https://"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
          )}

          {kind === "image" && (
            <div className="space-y-2">
              <Label htmlFor="image">Image URL</Label>
              <Input
                id="image"
                placeholder="https://"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="tags">Keywords</Label>
            <Input
              id="tags"
              placeholder="Type a keyword and press Enter"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  commitTag();
                }
              }}
            />
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {tags.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTags(tags.filter((x) => x !== t))}
                    className="inline-flex items-center gap-1 rounded-full border border-ember/40 bg-ember/10 px-2.5 py-1 text-[0.7rem] text-ember"
                  >
                    {t}
                    <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button onClick={submit} className="w-full" size="lg">
            Keep this spark alive
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
