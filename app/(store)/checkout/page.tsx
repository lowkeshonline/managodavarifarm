import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { getGoogleMapsApiKey } from "@/lib/config";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Enter your delivery details and place your farm-fresh egg order.",
};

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
