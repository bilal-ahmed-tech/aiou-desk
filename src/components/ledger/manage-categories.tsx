"use client";

import { useState, useTransition } from "react";
import { addCategory, renameCategory, setCategoryActive } from "@/app/(app)/ledger/actions";
import { categoryNameError, cleanCategoryName } from "@/components/ledger/category-utils";
import { RequiredMark } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { LedgerKind } from "@/lib/ledger";

export interface ManagedCategory {
  id: string;
  kind: LedgerKind;
  name: string;
  isActive: boolean;
}

const KIND_ITEMS = [
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
];

function CategoryRow({ category }: { category: ManagedCategory }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save() {
    const problem = categoryNameError(cleanCategoryName(name));
    if (problem !== null) return setError(problem);
    setError(null);
    start(async () => {
      const result = await renameCategory({ categoryId: category.id, name });
      if (result.ok) setEditing(false);
      else setError(result.error);
    });
  }

  function toggle() {
    setError(null);
    start(async () => {
      const result = await setCategoryActive({ categoryId: category.id, active: !category.isActive });
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 text-sm">
      <div className="min-w-0 flex-1">
        {editing ? (
          <div className="flex items-center gap-2">
            <Input
              aria-label={`New name for ${category.name}`}
              value={name}
              maxLength={200}
              autoFocus
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
                if (e.key === "Escape") {
                  setName(category.name);
                  setEditing(false);
                }
              }}
              className="h-7 max-w-56"
            />
            <Button size="sm" disabled={pending} onClick={save}>
              Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setName(category.name);
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <p className={category.isActive ? "font-medium" : "text-muted-foreground line-through"}>{category.name}</p>
        )}
        {error ? (
          <p role="alert" className="mt-1 text-xs text-danger-700 dark:text-danger-300">
            {error}
          </p>
        ) : null}
      </div>
      {!editing ? (
        <div className="flex max-w-full flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-xs text-muted-foreground">{category.isActive ? "in use" : "switched off"}</span>
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => setEditing(true)}>
            Rename
          </Button>
          <Button variant="outline" size="sm" disabled={pending} onClick={toggle}>
            {category.isActive ? "Switch off" : "Switch on"}
          </Button>
        </div>
      ) : null}
    </li>
  );
}

function AddCategoryForm() {
  const [kind, setKind] = useState<LedgerKind>("expense");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = categoryNameError(cleanCategoryName(name));
    if (problem !== null) return setError(problem);
    setError(null);
    start(async () => {
      const result = await addCategory({ kind, name });
      if (result.ok) setName("");
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-wrap items-end gap-2 border-b border-border px-4 py-3">
      <div className="space-y-1.5">
        <label htmlFor="new-category-kind" className="block text-sm font-medium">
          Type
          <RequiredMark />
        </label>
        <Select
          items={KIND_ITEMS}
          value={kind}
          onValueChange={(v) => {
            if (v === "income" || v === "expense") setKind(v);
          }}
        >
          <SelectTrigger id="new-category-kind" className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {KIND_ITEMS.map((k) => (
              <SelectItem key={k.value} value={k.value}>
                {k.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="min-w-40 flex-1 space-y-1.5">
        <label htmlFor="new-category-name" className="block text-sm font-medium">
          Name
          <RequiredMark />
        </label>
        <Input
          id="new-category-name"
          value={name}
          maxLength={200}
          placeholder="e.g. Fuel"
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add"}
      </Button>
      {error ? (
        <p role="alert" className="w-full text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </form>
  );
}

/** Owner only: rename, add and switch ledger categories on or off. */
export function ManageCategories({ categories }: { categories: ManagedCategory[] }) {
  const income = categories.filter((c) => c.kind === "income");
  const expense = categories.filter((c) => c.kind === "expense");

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Manage categories</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Categories</DialogTitle>
          <DialogDescription>
            The short list the Add entry form picks from. Switched-off categories stay on old entries but
            cannot be picked again.
          </DialogDescription>
        </DialogHeader>
        <AddCategoryForm />
        <div className="max-h-80 overflow-y-auto rounded-lg border border-border">
          {(["income", "expense"] as const).map((kind) => {
            const rows = kind === "income" ? income : expense;
            return (
              <div key={kind}>
                <p className="border-b border-border bg-muted px-4 py-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {kind === "income" ? "Income" : "Expense"}
                </p>
                {rows.length === 0 ? (
                  <p className="px-4 py-3 text-sm text-muted-foreground">None yet.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {rows.map((c) => (
                      <CategoryRow key={c.id} category={c} />
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
