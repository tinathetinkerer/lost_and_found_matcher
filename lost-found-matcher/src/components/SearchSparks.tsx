import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { allTags, useSparks, type Spark } from "@/lib/sparks";
import { SparkDetail } from "@/components/SparkDetail";

export function SearchSparks({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { sparks, visit } = useSparks();
  const [active, setActive] = useState<Spark | null>(null);
  const navigate = useNavigate();

  return (
    <>
      <CommandDialog open={open} onOpenChange={onOpenChange}>
        <CommandInput placeholder="Search sparks, keywords, quotes…" />
        <CommandList>
          <CommandEmpty>Nothing here yet — catch a spark first.</CommandEmpty>
          <CommandGroup heading="Sparks">
            {sparks.map((s) => (
              <CommandItem
                key={s.id}
                value={`${s.title} ${s.body} ${s.tags.join(" ")} ${s.source ?? ""}`}
                onSelect={() => {
                  visit(s.id);
                  setActive(s);
                  onOpenChange(false);
                }}
              >
                <span className="truncate">{s.title}</span>
                <span className="ml-auto shrink-0 text-[0.7rem] text-muted-foreground">
                  {s.tags.map((t) => `#${t}`).join(" ")}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Keywords">
            {allTags(sparks).map(([t, count]) => (
              <CommandItem
                key={t}
                value={`tag ${t}`}
                onSelect={() => {
                  onOpenChange(false);
                  navigate({ to: "/network", search: { tag: t } });
                }}
              >
                #{t}
                <span className="ml-auto text-[0.7rem] text-muted-foreground">{count}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      <SparkDetail spark={active} onClose={() => setActive(null)} />
    </>
  );
}
