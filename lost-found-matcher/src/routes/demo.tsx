import { createFileRoute } from "@tanstack/react-router";
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

export const Route = createFileRoute("/demo")({
  component: Demo,
});

function Demo() {
  const [value, setValue] = useState("");

  return (
    <div className="min-h-screen px-6 py-16">
      <Toaster />

      <h1 className="font-display text-3xl mb-6 animate-rise">Micro-interactions demo</h1>

      <div className="max-w-xl space-y-4">
        <Input
          value={value}
          onChange={(e) => setValue((e.target as HTMLInputElement).value)}
          placeholder="Focus me to see a subtle motion"
        />

        <div className="flex flex-wrap gap-3">
          <Button
            onClick={() => {
              toast.success("Saved — animations working!");
            }}
          >
            Show success toast
          </Button>

          <Button
            variant="outline"
            onClick={() => {
              toast("A simple toast — try the button press animation too");
            }}
          >
            Show toast
          </Button>

          <Button
            variant="ghost"
            onClick={() => {
              toast.error("Error toast example");
            }}
          >
            Show error toast
          </Button>
        </div>

        <p className="text-sm text-muted-foreground mt-4">Try pressing buttons, focusing the input, and triggering toasts. If animations don't show, check OS "prefers-reduced-motion" settings.</p>
      </div>
    </div>
  );
}
