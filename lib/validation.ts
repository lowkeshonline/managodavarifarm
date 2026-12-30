import { z } from "zod";
import { MAX_DELIVERY_ZONES, MIN_DELIVERY_ZONES } from "./delivery-zones";
import { istDateKey, normalizePhone } from "./format";
import { ORDER_STATUSES, PAYMENT_STATUSES, SUPPORT_STATUSES } from "./types";

const mobileNumber = z
  .string()
  .trim()
  .min(1, "Enter your mobile number.")
  .transform(normalizePhone)
  .refine(
    (value) => /^[6-9]\d{9}$/.test(value),
    "Enter a valid 10-digit Indian mobile number.",
  );

const emailAddress = z
  .string()
  .trim()
  .min(1, "Enter an email address.")
  .email("Enter a valid email address.")
  .max(120, "Email address is too long.");

const imageUrlSchema = z
  .string()
  .trim()
  .min(1, "Enter an image path or URL.")
  .max(500, "Image URL is too long.")
  .refine(
    (value) =>
      /^\/images\/[A-Za-z0-9._/-]+$/.test(value) ||
      /^https:\/\/[^\s]+$/i.test(value),
    "Use a local path like /images/product-6.jpg or an https:// image URL.",
  );

const upiIdSchema = z
  .string()
  .trim()
  .min(3, "Enter the farm's UPI ID.")
  .max(100, "UPI ID is too long.")
  .regex(/^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9.]{1,64}$/, "Enter a valid UPI ID, for example name@bank.");

export const cartItemSchema = z.object({
  productId: z.string().trim().min(1, "Missing product."),
  quantity: z
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(20, "Maximum 20 packs per item."),
});

const hubIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{1,64}$/, "Select your nearest delivery hub.");

function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const estimatedDeliveryDateSchema = z.object({
  orderId: z.string().trim().min(1, "Missing order."),
  estimatedDeliveryDate: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Choose a valid estimated delivery date.")
    .refine(
      (value) => value >= istDateKey(),
      "Estimated delivery date cannot be in the past.",
    ),
});

export const createOrderSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(80, "Name is too long.")
    .regex(/^[\p{L}\p{M}.' -]+$/u, "Name can only contain letters, spaces and . ' -"),
  customerPhone: mobileNumber,
  deliveryAddress: z
    .string()
    .trim()
    .min(10, "Enter your complete delivery address with house number and landmark.")
    .max(400, "Address is too long."),
  latitude: z
    .number({ error: "Pin your delivery location on the map." })
    .finite("Pin your delivery location on the map.")
    .min(6, "Location must be within India.")
    .max(38, "Location must be within India."),
  longitude: z
    .number({ error: "Pin your delivery location on the map." })
    .finite("Pin your delivery location on the map.")
    .min(68, "Location must be within India.")
    .max(98, "Location must be within India."),
  items: z
    .array(cartItemSchema)
    .min(1, "Your cart is empty.")
    .max(10, "Too many different items in one order."),
  hubId: hubIdSchema,
  notes: z.string().trim().max(300, "Note is too long.").optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const deliveryCheckInputSchema = z
  .object({
    hubId: hubIdSchema,
    latitude: z
      .number({ error: "Pin your delivery location on the map." })
      .finite("Pin your delivery location on the map.")
      .min(6, "Location must be within India.")
      .max(38, "Location must be within India."),
    longitude: z
      .number({ error: "Pin your delivery location on the map." })
      .finite("Pin your delivery location on the map.")
      .min(68, "Location must be within India.")
      .max(98, "Location must be within India."),
  })
  .strict();

export const paymentReferenceSchema = z.object({
  reference: z
    .string()
    .trim()
    .min(8, "Enter the UPI reference / UTR number from your payment app.")
    .max(24, "Reference number is too long.")
    .regex(/^[A-Za-z0-9]+$/, "Use only letters and numbers from your payment reference."),
});

export const supportQuerySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your name.")
    .max(80, "Name is too long."),
  phone: mobileNumber,
  subject: z
    .string()
    .trim()
    .min(2, "Choose a subject.")
    .max(120, "Subject is too long."),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more so we can help (at least 10 characters).")
    .max(1000, "Message is too long."),
});

export const adminLoginSchema = z.object({
  email: emailAddress,
  password: z.string().min(6, "Enter your password.").max(200),
});

export const geoReverseSchema = z.object({
  lat: z.string().trim().min(1).pipe(z.coerce.number<string>().finite().min(-90).max(90)),
  lng: z.string().trim().min(1).pipe(z.coerce.number<string>().finite().min(-180).max(180)),
});

export const geoSearchSchema = z.object({
  q: z.string().trim().min(2, "Type a village, area or pincode.").max(120),
});

/** Splits the admin's comma/newline-separated labels into a clean, unique list. */
export function parseProductBadges(value: string): string[] {
  const seen = new Set<string>();
  const badges: string[] = [];
  for (const part of value.split(/[\n,]+/)) {
    const badge = part.trim();
    if (!badge) continue;
    const key = badge.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    badges.push(badge);
  }
  return badges;
}

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "Enter a product name.").max(60, "Name is too long."),
  description: z
    .string()
    .trim()
    .min(10, "Write a short description (at least 10 characters).")
    .max(300, "Description is too long."),
  packSize: z.coerce
    .number({ error: "Enter the pack size." })
    .int("Pack size must be a whole number.")
    .min(1, "Pack size must be at least 1.")
    .max(200, "Pack size cannot exceed 200."),
  priceRupees: z.coerce
    .number({ error: "Enter a price." })
    .min(1, "Price must be at least ₹1.")
    .max(100000, "Price is too high."),
  imageUrl: imageUrlSchema,
  badges: z
    .string()
    .max(400, "Labels are too long.")
    .optional()
    .transform((value) => parseProductBadges(value ?? ""))
    .pipe(
      z
        .array(z.string().max(30, "Each label must be 30 characters or fewer."))
        .max(8, "Add at most 8 labels."),
    ),
  isActive: z.boolean(),
  sortOrder: z.coerce
    .number({ error: "Enter a display order." })
    .int("Display order must be a whole number.")
    .min(0, "Display order cannot be negative.")
    .max(999, "Display order is too high."),
});

export const deliveryZoneInputSchema = z.object({
  id: z
    .string()
    .trim()
    .max(64, "Hub reference is too long.")
    .regex(/^[A-Za-z0-9_-]*$/, "Invalid delivery hub reference.")
    .optional(),
  name: z
    .string()
    .trim()
    .min(2, "Enter a hub name (at least 2 characters).")
    .max(60, "Hub name is too long."),
  latitude: z.coerce
    .number({ error: "Enter the hub latitude." })
    .finite("Enter a valid hub latitude.")
    .min(6, "Latitude must be between 6 and 38 (India).")
    .max(38, "Latitude must be between 6 and 38 (India)."),
  longitude: z.coerce
    .number({ error: "Enter the hub longitude." })
    .finite("Enter a valid hub longitude.")
    .min(68, "Longitude must be between 68 and 98 (India).")
    .max(98, "Longitude must be between 68 and 98 (India)."),
  radiusKm: z.coerce
    .number({ error: "Enter the delivery radius." })
    .finite("Enter a valid delivery radius.")
    .min(1, "Radius must be at least 1 km.")
    .max(100, "Radius cannot exceed 100 km."),
  isActive: z.boolean().optional().default(true),
});

export const settingsInputSchema = z.object({
  brandName: z.string().trim().min(2, "Enter the farm name.").max(60),
  tagline: z.string().trim().min(2, "Enter a short tagline.").max(100),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a contact phone number.")
    .max(20, "Phone number is too long.")
    .regex(/^[+0-9() -]+$/, "Use digits, spaces and + ( ) - only."),
  email: emailAddress,
  instagram: z
    .string()
    .trim()
    .max(200, "Instagram link is too long.")
    .refine(
      (value) =>
        value === "" ||
        /^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?$/.test(value),
      "Enter a valid Instagram profile link.",
    ),
  address: z.string().trim().min(5, "Enter the farm address.").max(200),
  deliveryAreas: z.string().trim().min(3, "Enter the delivery areas.").max(200),
  deliveryZones: z
    .array(deliveryZoneInputSchema)
    .min(MIN_DELIVERY_ZONES, "Configure at least 1 delivery hub.")
    .max(MAX_DELIVERY_ZONES, `Configure at most ${MAX_DELIVERY_ZONES} delivery hubs.`)
    .refine(
      (zones) => zones.some((zone) => zone.isActive),
      "Keep at least one delivery hub active.",
    ),
  deliveryEstimate: z.string().trim().min(3, "Enter a delivery note.").max(120),
  acceptingOrders: z.boolean(),
  deliveryFeeRupees: z.coerce
    .number({ error: "Enter a delivery fee (0 for free)." })
    .min(0, "Delivery fee cannot be negative.")
    .max(500, "Delivery fee cannot exceed ₹500."),
  upiId: upiIdSchema,
  upiPayeeName: z.string().trim().min(2, "Enter the UPI payee name.").max(60),
  announcement: z.string().trim().max(160, "Announcement is too long.").optional(),
});

export const orderStatusUpdateSchema = z.object({
  orderId: z.string().trim().min(1),
  orderStatus: z.enum(ORDER_STATUSES),
});

export const paymentStatusUpdateSchema = z.object({
  expectedUpdatedAt: z.iso.datetime({ offset: true }),
  orderId: z.string().trim().min(1),
  status: z.enum(PAYMENT_STATUSES),
  adminNote: z.string().trim().max(300, "Note is too long.").optional(),
});

export const supportUpdateSchema = z.object({
  queryId: z.string().trim().min(1),
  status: z.enum(SUPPORT_STATUSES),
  adminNote: z.string().trim().max(1000, "Note is too long.").optional(),
});

/** First error per field, compatible with zod v3 and v4. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key =
      issue.path[0] === "deliveryZones" && issue.path.length >= 2
        ? issue.path.map(String).join("-")
        : issue.path[0];
    if (typeof key === "string" && !out[key]) out[key] = issue.message;
  }
  return out;
}

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the details and try again.";
}
