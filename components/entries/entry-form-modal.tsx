"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { createEntry, updateEntry } from "@/actions/entries";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { usePiggyCelebration } from "@/hooks/use-piggy-celebration";
import { CATEGORIES, TRIGGERS, type Category, type Trigger } from "@/lib/constants";
import { centsToDollars, parseMoneyInput } from "@/lib/money";
import type { Entry } from "@/types/database";

export type EntryFormPreset = {
  name?: string;
  category?: Category;
  amountCents?: number;
};

type EntryFormModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset?: EntryFormPreset | null;
  entry?: Entry | null;
  mode?: "create" | "edit";
};

export function EntryFormModal({
  open,
  onOpenChange,
  preset,
  entry,
  mode = "create",
}: EntryFormModalProps) {
  const { celebrate } = usePiggyCelebration();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Category>("pure_impulse");
  const [notes, setNotes] = useState("");
  const [trigger, setTrigger] = useState<Trigger | "none">("none");

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && entry) {
      setName(entry.name);
      setAmount(centsToDollars(entry.amount_cents).toFixed(2));
      setCategory(entry.category);
      setNotes(entry.notes ?? "");
      setTrigger(entry.trigger ?? "none");
      return;
    }
    setName(preset?.name ?? "");
    setAmount(
      preset?.amountCents && preset.amountCents > 0
        ? centsToDollars(preset.amountCents).toFixed(2)
        : "",
    );
    setCategory(preset?.category ?? "pure_impulse");
    setNotes("");
    setTrigger("none");
  }, [open, preset, entry, mode]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const amountCents = parseMoneyInput(amount);
    if (!amountCents) {
      toast.error("Enter a valid amount.");
      return;
    }

    startTransition(async () => {
      const payload = {
        name,
        amountCents,
        category,
        notes: notes || null,
        trigger: trigger === "none" ? null : trigger,
        entryDate: entry?.entry_date,
      };

      const result =
        mode === "edit" && entry
          ? await updateEntry(entry.id, payload)
          : await createEntry(payload);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      onOpenChange(false);
      if (mode === "create") {
        celebrate(amountCents);
        toast.success("Saved to your piggy bank!");
        if (result.unlockedTitles?.length) {
          toast.message("Achievement unlocked!", {
            description: result.unlockedTitles.join(" · "),
          });
        }
      } else {
        toast.success("Entry updated.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "Edit entry" : "Log a resisted purchase"}
          </DialogTitle>
          <DialogDescription>
            Capture what you almost bought — and celebrate the save.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="entry-name">Purchase name</Label>
            <Input
              id="entry-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Iced latte"
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="entry-amount">Amount</Label>
              <Input
                id="entry-amount"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5.50"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as Category)}
              >
                <SelectTrigger aria-label="Category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Trigger (optional)</Label>
            <Select
              value={trigger}
              onValueChange={(v) => setTrigger(v as Trigger | "none")}
            >
              <SelectTrigger aria-label="Trigger">
                <SelectValue placeholder="What prompted the urge?" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {TRIGGERS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="entry-notes">Notes (optional)</Label>
            <Textarea
              id="entry-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Walked past the shop after lunch…"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "edit" ? "Update" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
