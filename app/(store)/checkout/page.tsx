import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { getGoogleMapsApiKey } from "@/lib/config";
import { getI18n } from "@/lib/i18n/server";
import { getStore } from "@/lib/store";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.meta.checkout.title,
    description: t.meta.checkout.description,
  };
}

export default async function CheckoutPage() {
  const store = getStore();
  const [products, settings] = await Promise.all([
    store.listProducts(),
    store.getSettings(),
  ]);

  return (
    <CheckoutView
      products={products}
      settings={settings}
      googleMapsApiKey={getGoogleMapsApiKey()}
    />
  );
}
