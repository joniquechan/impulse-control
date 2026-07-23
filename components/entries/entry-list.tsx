"use client";

import { useState, useTransition } from "react";
import { format, parseISO } from "date-fns";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteEntry } from "@/actions/entries";
import { EntryFormModal } from "@/components/entries/entry-form-modal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CATEGORIES, TRIGGERS, type Currency } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import type { Entry } from "@/types/database";

function labelForCategory(value: string) {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

function labelForTrigger(value: string | null) {
  if (!value) return null;
  return TRIGGERS.find((t) => t.value === value)?.label ?? value;
}

export function EntryList({
  entries,
  currency,
}: {
  entries: Entry[];
  currency: Currency;
}) {
  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <ul className="space-y-3">
        {entries.map((entry) => (
          <li key={entry.id}>
            <Card>
              <CardContent className="flex items-start justify-between gap-4 p-4 sm:p-5">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="truncate font-medium">{entry.name}</h3>
                    <span className="text-sm font-semibold text-primary">
                      {formatMoney(entry.amount_cents, currency)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {format(parseISO(entry.entry_date), "MMM d, yyyy")} ·{" "}
                    {labelForCategory(entry.category)}
                    {entry.trigger ? ` · ${labelForTrigger(entry.trigger)}` : ""}
                  </p>
                  {entry.notes ? (
                    <p className="text-sm text-foreground/80">{entry.notes}</p>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Edit ${entry.name}`}
                    onClick={() => setEditing(entry)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${entry.name}`}
                    onClick={() => setDeleting(entry)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <EntryFormModal
        open={!!editing}
        onOpenChange={(open) => !open && setEditing(null)}
        entry={editing}
        mode="edit"
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the save from your totals and history. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={(e) => {
                e.preventDefault();
                if (!deleting) return;
                startTransition(async () => {
                  const result = await deleteEntry(deleting.id);
                  if (result.error) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success("Entry deleted.");
                  setDeleting(null);
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
