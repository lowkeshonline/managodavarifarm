import type { Product, StoreSettings } from "./types";
import { defaultDeliveryZones } from "./delivery-zones";

/**
 * Initial catalog. Kept in sync with supabase/migrations/0001_initial.sql.
 * Prices are stored in paise (₹1 = 100 paise) to avoid floating-point money bugs.
 */
export const SEED_PRODUCTS: Product[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    slug: "regular-eggs-6",
    name: "Regular Eggs",
    description:
      "Six farm-fresh country eggs, collected every morning — just right for a small family breakfast.",
    packSize: 6,
    pricePaise: 6000,
    imageUrl: "/images/product-6.jpg",
    badge: "Everyday essential",
    isActive: true,
    sortOrder: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    slug: "regular-eggs-12",
    name: "Regular Eggs",
    description:
      "A dozen wholesome, protein-rich country eggs from our farm — our most-loved family pack.",
    packSize: 12,
    pricePaise: 11000,
    imageUrl: "/images/product-12.jpg",
    badge: "Most popular",
    isActive: true,
    sortOrder: 2,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    slug: "farm-pack-30",
    name: "Farm Pack",
    description:
      "Thirty fresh eggs in a sturdy farm pack — great for big families, weekend baking and sharing.",
    packSize: 30,
    pricePaise: 26000,
    imageUrl: "/images/product-30.jpg",
    badge: "Best value",
    isActive: true,
    sortOrder: 3,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

export const DEFAULT_SETTINGS: StoreSettings = {
  brandName: "Mana Godavari Farm",
  tagline: "Fresh & Healthy Country Eggs",
  phone: "+91 89855 54242",
  email: "managodavarifarm@gmail.com",
  instagram: "https://www.instagram.com/managodavarifarm/",
  address: "Godavari Delta, Rajahmundry, East Godavari, Andhra Pradesh 533101",
  deliveryAreas: "Rajahmundry, Kakinada and selected areas in Hyderabad",
  deliveryZones: defaultDeliveryZones(),
  deliveryEstimate: "We collect all orders first, then source fresh stock and deliver as it arrives.",
  acceptingOrders: true,
  deliveryFeePaise: 0,
  upiId: "managodavarifarm@upi",
  upiPayeeName: "Mana Godavari Farm",
  announcement: "Free local delivery in Rajahmundry & Kakinada",
};
