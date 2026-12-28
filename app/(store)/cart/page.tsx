import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Your Cart",
  description: "Review your farm-fresh egg packs before checkout.",
};

export default async function CartPage() {
  const store = getStore();
  const [products, settings] = await Promise.all([
    store.listProducts(),
    store.getSettings(),
  ]);

  return <CartView products={products} settings={settings} />;
}
