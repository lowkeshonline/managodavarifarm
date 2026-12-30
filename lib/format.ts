import type { Locale } from "./i18n/config";
import type {
  OrderStatus,
  PaymentStatus,
  SupportStatus,
} from "./types";

function dateLocale(locale: Locale): string {
  return locale === "te" ? "te-IN-u-nu-latn" : "en-IN";
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Payment pending",
  awaiting_verification: "Verification pending",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
};

export const SUPPORT_STATUS_LABELS: Record<SupportStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
};

export function formatINR(paise: number): string {
  const rupees = paise / 100;
  const hasFraction = !Number.isInteger(rupees);
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);
  return `₹${formatted}`;
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function formatDateTime(iso: string, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(dateLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export function formatDate(iso: string, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(dateLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export function formatTime(iso: string, locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(dateLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

/** Formats a YYYY-MM-DD calendar date as e.g. "Monday, 5 January 2027". */
export function formatDateKey(dateKey: string, locale: Locale = "en"): string {
  const date = new Date(`${dateKey}T00:00:00+05:30`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return new Intl.DateTimeFormat(dateLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

/** Returns an IST calendar date key such as "2026-12-23". */
export function istDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Normalises +91 / 0 prefixes and strips spaces so Indian mobile numbers compare cleanly. */
export function normalizePhone(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function formatPhoneDisplay(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length !== 10) return phone;
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function packLabel(packSize: number, locale: Locale = "en"): string {
  return locale === "te" ? `${packSize} గుడ్లు` : `${packSize} pcs`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function paymentBadgeTone(status: PaymentStatus): string {
  switch (status) {
    case "paid":
      return "success";
    case "awaiting_verification":
      return "warning";
    case "failed":
      return "danger";
    case "refunded":
      return "neutral";
    default:
      return "neutral";
  }
}

export function orderBadgeTone(status: OrderStatus): string {
  switch (status) {
    case "delivered":
      return "success";
    case "out_for_delivery":
    case "preparing":
      return "info";
    case "confirmed":
      return "warning";
    case "cancelled":
      return "danger";
    default:
      return "neutral";
  }
}
