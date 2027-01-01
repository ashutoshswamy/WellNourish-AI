"use client";

import { useRef, useState } from "react";
import { ArrowPathIcon, CheckIcon, ClipboardDocumentIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { sileo } from "sileo";

interface ShoppingItem {
  id: string;
  item_name: string;
  amount?: string;
  is_checked: boolean;
  category?: string;
}

export function ShoppingListClient({
  initialItems,
}: {
  initialItems: ShoppingItem[];
}) {
  const [items, setItems] = useState<ShoppingItem[]>(initialItems);
  const [newItemName, setNewItemName] = useState("");
  const [isCopying, setIsCopying] = useState(false);
  const [adding, setAdding] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  // Ignore repeat clicks on an item while its update is in flight
  const pending = useRef(new Set<string>());

  const toggleItem = async (id: string, currentStatus: boolean) => {
    if (pending.current.has(id)) return;
    pending.current.add(id);
    setPendingIds((current) => new Set(current).add(id));
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_checked: !currentStatus } : item
      )
    );
    try {
      const response = await fetch(`/api/shopping-list?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_checked: !currentStatus }),
      });
      if (!response.ok) throw new Error("Failed to update item");
    } catch (error) {
      console.error("Toggle error:", error);
      sileo.error({ title: "Item could not be updated" });
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, is_checked: currentStatus } : item
        )
      );
    } finally {
      pending.current.delete(id);
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || adding) return;
    setAdding(true);
    try {
      const response = await fetch("/api/shopping-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item_name: newItemName.trim(), is_checked: false }),
      });
      if (!response.ok) throw new Error("Failed to add item");
      const newItem = await response.json();
      setItems((prev) => [...prev, newItem]);
      setNewItemName("");
      sileo.success({ title: "Item added" });
    } catch (error) {
      console.error("Add item error:", error);
      sileo.error({ title: "Item could not be added" });
    } finally {
      setAdding(false);
    }
  };

  const removeItem = async (id: string) => {
    if (pending.current.has(id)) return;
    pending.current.add(id);
    setPendingIds((current) => new Set(current).add(id));
    const originalItems = [...items];
    setItems((prev) => prev.filter((item) => item.id !== id));
    try {
      const response = await fetch(`/api/shopping-list?id=${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete item");
    } catch (error) {
      console.error("Remove item error:", error);
      setItems(originalItems);
      sileo.error({ title: "Item could not be removed" });
    } finally {
      pending.current.delete(id);
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };

  const copyToClipboard = () => {
    const text = items
      .map(
        (item) =>
          `${item.is_checked ? "[x]" : "[ ]"} ${item.item_name}${
            item.amount ? ` (${item.amount})` : ""
          }`
      )
      .join("\n");
    navigator.clipboard.writeText(text);
    setIsCopying(true);
    sileo.success({ title: "Shopping list copied" });
    setTimeout(() => setIsCopying(false), 2000);
  };

  const checkedCount = items.filter((i) => i.is_checked).length;
  const progress = items.length > 0 ? (checkedCount / items.length) * 100 : 0;

  return (
    <div className="rise mt-8">
      <div className="flex flex-col gap-3 sm:flex-row">
        <form onSubmit={addItem} className="flex flex-1 gap-2">
          <label htmlFor="new-item" className="sr-only">
            Add an item
          </label>
          <input
            id="new-item"
            type="text"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            placeholder="Add an item, e.g. lemons"
            className="field flex-1"
          />
          <button type="submit" disabled={adding} className="btn btn-primary w-[2.875rem] shrink-0 px-0" aria-label="Add item" aria-busy={adding}>
            {adding ? <ArrowPathIcon className="size-5 animate-spin" /> : <PlusIcon className="size-5" />}
          </button>
        </form>
        <button onClick={copyToClipboard} className="btn btn-secondary" disabled={!items.length}>
          {isCopying ? <CheckIcon className="size-4" /> : <ClipboardDocumentIcon className="size-4" />}
          {isCopying ? "Copied" : "Copy list"}
        </button>
      </div>

      <div className="panel mt-6 px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex items-baseline justify-between text-sm tabular-nums">
          <span className="text-ink-2">Collected</span>
          <span>
            <span className="font-semibold">{checkedCount}</span> / {items.length}
          </span>
        </div>
        {/* One dot per item, filled as it goes in the basket */}
        <div
          className="mt-3 flex flex-wrap gap-1.5"
          role="progressbar"
          aria-label="Items collected"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {items.map((item, i) => (
            <span
              key={item.id}
              className={`size-2.5 rounded-full transition duration-500 ease-[var(--ease)] ${i < checkedCount ? "bg-accent" : "scale-75 bg-line"}`}
            />
          ))}
        </div>

        {items.length > 0 ? (
          <ul className="mt-5 divide-y divide-line border-t border-line">
            {items.map((item) => (
              <li key={item.id} className="group flex items-center gap-3 py-2">
                <button
                  onClick={() => toggleItem(item.id, item.is_checked)}
                  disabled={pendingIds.has(item.id)}
                  role="checkbox"
                  aria-checked={item.is_checked}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className={`grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] transition duration-300 ease-[var(--ease)] ${
                      item.is_checked ? "scale-110 border-accent bg-accent text-on-accent" : "border-ink-3"
                    }`}
                  >
                    {pendingIds.has(item.id) ? <ArrowPathIcon className="size-3.5 animate-spin" /> : item.is_checked && <CheckIcon className="size-3.5" />}
                  </span>
                  <span className={`min-w-0 flex-1 transition-colors ${item.is_checked ? "text-ink-3 line-through" : ""}`}>
                    {item.item_name}
                  </span>
                  {item.amount && <span className="shrink-0 text-sm text-ink-3">{item.amount}</span>}
                </button>
                <button
                  onClick={() => removeItem(item.id)}
                  disabled={pendingIds.has(item.id)}
                  aria-label={`Remove ${item.item_name}`}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-danger-soft hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  {pendingIds.has(item.id) ? <ArrowPathIcon className="size-4 animate-spin" /> : <TrashIcon className="size-4" />}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-5 border-t border-line py-12 text-center">
            <p className="font-semibold">Nothing on the list yet</p>
            <p className="mt-1 text-sm text-ink-2">Add items above, or generate a new plan to fill it.</p>
          </div>
        )}
      </div>
    </div>
  );
}
