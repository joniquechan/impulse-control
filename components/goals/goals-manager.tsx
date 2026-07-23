"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import {
  allocateToGoal,
  createGoal,
  deallocateFromGoal,
  deleteGoal,
  updateGoal,
} from "@/actions/goals";
import { EmptyState } from "@/components/shared/empty-state";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import type { Currency } from "@/lib/constants";
import { centsToDollars, formatMoney, parseMoneyInput } from "@/lib/money";
import type { Goal } from "@/types/database";

export function GoalsManager({
  goals,
  currency,
  unallocatedCents,
}: {
  goals: Goal[];
  currency: Currency;
  unallocatedCents: number;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [allocAmounts, setAllocAmounts] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function openCreate() {
    setName("");
    setTarget("");
    setCreateOpen(true);
  }

  function openEdit(goal: Goal) {
    setEditing(goal);
    setName(goal.name);
    setTarget(centsToDollars(goal.target_amount_cents).toFixed(2));
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    const targetAmountCents = parseMoneyInput(target);
    if (!targetAmountCents) {
      toast.error("Enter a valid target amount (e.g. 50 or 50.00).");
      return;
    }
    startTransition(async () => {
      const result = await createGoal({ name, targetAmountCents });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Goal created.");
      setCreateOpen(false);
      setName("");
      setTarget("");
    });
  }

  function handleUpdate(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const targetAmountCents = parseMoneyInput(target);
    if (!targetAmountCents) {
      toast.error("Enter a valid target amount (e.g. 50 or 50.00).");
      return;
    }
    startTransition(async () => {
      const result = await updateGoal(editing.id, { name, targetAmountCents });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Goal updated.");
      setEditing(null);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Unallocated savings</p>
          <p className="text-2xl font-semibold tabular-nums">
            {formatMoney(unallocatedCents, currency)}
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          New goal
        </Button>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          title="No goals yet"
          description="Earmark your resisted purchases toward something worth waiting for."
          action={
            <Button type="button" onClick={openCreate}>
              Create a goal
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round(
                (goal.allocated_amount_cents / goal.target_amount_cents) * 100,
              ),
            );
            return (
              <Card key={goal.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{goal.name}</CardTitle>
                    {goal.is_completed ? (
                      <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                        Complete
                      </span>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="tabular-nums text-muted-foreground">
                        {formatMoney(goal.allocated_amount_cents, currency)}
                      </span>
                      <span className="tabular-nums font-medium">
                        {formatMoney(goal.target_amount_cents, currency)}
                      </span>
                    </div>
                    <Progress value={pct} aria-label={`${pct}% funded`} />
                  </div>

                  <div className="flex gap-2">
                    <Input
                      inputMode="decimal"
                      placeholder="Amount"
                      value={allocAmounts[goal.id] ?? ""}
                      onChange={(e) =>
                        setAllocAmounts((prev) => ({
                          ...prev,
                          [goal.id]: e.target.value,
                        }))
                      }
                      aria-label={`Amount for ${goal.name}`}
                    />
                    <Button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        const cents = parseMoneyInput(allocAmounts[goal.id] ?? "");
                        if (!cents) {
                          toast.error("Enter a valid amount (e.g. 10.00).");
                          return;
                        }
                        startTransition(async () => {
                          const result = await allocateToGoal(goal.id, cents);
                          if (result.error) {
                            toast.error(result.error);
                            return;
                          }
                          toast.success("Allocated.");
                          setAllocAmounts((prev) => ({ ...prev, [goal.id]: "" }));
                        });
                      }}
                    >
                      Allocate
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pending || goal.allocated_amount_cents === 0}
                      onClick={() => {
                        const cents = parseMoneyInput(allocAmounts[goal.id] ?? "");
                        const amount = cents || goal.allocated_amount_cents;
                        startTransition(async () => {
                          const result = await deallocateFromGoal(goal.id, amount);
                          if (result.error) {
                            toast.error(result.error);
                            return;
                          }
                          toast.success("Returned to unallocated.");
                        });
                      }}
                    >
                      Return funds
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() => openEdit(goal)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() => setDeleting(goal)}
                    >
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a savings goal</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="goal-name">Name</Label>
              <Input
                id="goal-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Steam Deck"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="goal-target">Target amount</Label>
              <Input
                id="goal-target"
                inputMode="decimal"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="399.00"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Creating…" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit goal</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-goal-name">Name</Label>
              <Input
                id="edit-goal-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-goal-target">Target amount</Label>
              <Input
                id="edit-goal-target"
                inputMode="decimal"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this goal?</AlertDialogTitle>
            <AlertDialogDescription>
              Allocated funds return to your unallocated pool. This cannot be undone.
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
                  const result = await deleteGoal(deleting.id);
                  if (result.error) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success("Goal deleted.");
                  setDeleting(null);
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
