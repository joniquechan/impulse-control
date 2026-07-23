"use client";

import { useCallback, useState } from "react";
import { Plus } from "lucide-react";
import {
  EntryFormModal,
  type EntryFormPreset,
} from "@/components/entries/entry-form-modal";
import { Button } from "@/components/ui/button";
import { useKeyboardShortcut } from "@/hooks/use-keyboard-shortcut";
import { QUICK_ADD_PRESETS } from "@/lib/constants";

export function QuickAddBar() {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<EntryFormPreset | null>(null);

  const openOther = useCallback(() => {
    setPreset({ name: "", category: "pure_impulse", amountCents: 0 });
    setOpen(true);
  }, []);

  useKeyboardShortcut("n", openOther);

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Quick add</h2>
          <p className="text-sm text-muted-foreground">
            Log a temptation you resisted. Press <kbd className="rounded bg-muted px-1.5 py-0.5 text-xs">N</kbd> for Other.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_ADD_PRESETS.map((item) => (
          <Button
            key={item.id}
            type="button"
            variant="secondary"
            size="lg"
            className="rounded-2xl"
            onClick={() => {
              setPreset({
                name: item.name,
                category: item.category,
                amountCents: item.amountCents,
              });
              setOpen(true);
            }}
          >
            <Plus className="size-4" />
            {item.label}
          </Button>
        ))}
      </div>

      <EntryFormModal open={open} onOpenChange={setOpen} preset={preset} />
    </div>
  );
}
