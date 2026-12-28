"use client";

import { useSyncExternalStore } from "react";

export interface CartLine {
  productId: string;
  quantity: number;
}

export const MAX_ITEM_QUANTITY = 20;
export const CART_STORAGE_KEY = "mgf-cart-v1";

const EMPTY_CART: CartLine[] = [];

let lines: CartLine[] = EMPTY_CART;
let loaded = false;
let pendingCheckout: { orderId: string; cart: CartLine[] } | null = null;
const listeners = new Set<() => void>();

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.floor(value)));
}

function readFromStorage(): CartLine[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY_CART;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_CART;
    const seen = new Set<string>();
    const cleaned: CartLine[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const productId = (entry as { productId?: unknown }).productId;
      const quantity = (entry as { quantity?: unknown }).quantity;
      if (typeof productId !== "string" || !productId || seen.has(productId)) continue;
      if (typeof quantity !== "number" || !Number.isFinite(quantity)) continue;
      seen.add(productId);
      cleaned.push({ productId, quantity: clampQuantity(quantity) });
    }
    return cleaned;
  } catch {
    return EMPTY_CART;
  }
}

function ensureLoaded(): void {
  if (loaded || typeof window === "undefined") return;
  lines = readFromStorage();
  loaded = true;
}

function emit(): void {
  for (const listener of listeners) listener();
}

function commit(next: CartLine[]): void {
  lines = next;
  loaded = true;
  if (typeof window !== "undefined") {
    try {
      if (next.length === 0) {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } else {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // Storage can be unavailable (private mode/quota). Cart still works in memory.
    }
  }
  emit();
}

function subscribe(listener: () => void): () => void {
  ensureLoaded();
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== CART_STORAGE_KEY) return;
    lines = readFromStorage();
    emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): CartLine[] {
  ensureLoaded();
  return lines;
}

function getServerSnapshot(): CartLine[] {
  return EMPTY_CART;
}

export function useCartLines(): CartLine[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** False during SSR/first hydration, true once localStorage has been read. */
export function useCartReady(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => loaded,
    () => false,
  );
}

export function useCartCount(): number {
  return useCartLines().reduce((total, line) => total + line.quantity, 0);
}

export function addToCart(productId: string, quantity = 1): void {
  ensureLoaded();
  const qty = clampQuantity(quantity);
  const existing = lines.find((line) => line.productId === productId);
  if (existing) {
    const nextQuantity = Math.min(MAX_ITEM_QUANTITY, existing.quantity + qty);
    if (nextQuantity === existing.quantity) return;
    commit(
      lines.map((line) =>
        line.productId === productId ? { ...line, quantity: nextQuantity } : line,
      ),
    );
    return;
  }
  commit([...lines, { productId, quantity: qty }]);
}

export function setCartQuantity(productId: string, quantity: number): void {
  ensureLoaded();
  if (!Number.isFinite(quantity) || quantity <= 0) {
    removeFromCart(productId);
    return;
  }
  const nextQuantity = clampQuantity(quantity);
  if (!lines.some((line) => line.productId === productId)) return;
  commit(
    lines.map((line) =>
      line.productId === productId ? { ...line, quantity: nextQuantity } : line,
    ),
  );
}

export function removeFromCart(productId: string): void {
  ensureLoaded();
  if (!lines.some((line) => line.productId === productId)) return;
  commit(lines.filter((line) => line.productId !== productId));
}

export function prepareCartClear(orderId: string, cart: CartLine[]): void {
  pendingCheckout = { orderId, cart };
}

export function clearCartOnPaymentArrival(orderId: string): void {
  if (pendingCheckout?.orderId !== orderId) return;
  const { cart } = pendingCheckout;
  pendingCheckout = null;
  // Preserve cart edits made while checkout or navigation was in flight.
  if (getSnapshot() === cart) commit([]);
}
