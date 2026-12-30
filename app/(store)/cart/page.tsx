import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { getI18n } from "@/lib/i18n/server";
import { getStore } from "@/lib/store";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.meta.cart.title,
    description: t.meta.cart.description,
  };
}

export default async function CartPage() {
  const store = getStore();
  const [products, settings] = await Promise.all([
    store.listProducts(),
    store.getSettings(),
  ]);

  return <CartView products={products} settings={settings} />;
}
