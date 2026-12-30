"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin, signInAdmin, signOutAdmin } from "@/lib/admin-auth";
import type { AdminActionState } from "@/lib/admin-action-types";
import {
  createDeliveryZoneId,
  MAX_DELIVERY_ZONES,
} from "@/lib/delivery-zones";
import { packLabel, rupeesToPaise, slugify, SUPPORT_STATUS_LABELS } from "@/lib/format";
import {
  setEstimatedDeliveryDate,
  setOrderStatus,
  setPaymentStatus,
} from "@/lib/orders";
import { checkRateLimit } from "@/lib/rate-limit";
import { getStore } from "@/lib/store";
import type { Product, StoreSettings } from "@/lib/types";
import {
  fieldErrors,
  firstIssue,
  productInputSchema,
  settingsInputSchema,
  supportUpdateSchema,
} from "@/lib/validation";

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Raw submitted values, echoed back so forms keep what the admin typed. */
function rawValues(formData: FormData, keys: readonly string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const key of keys) values[key] = text(formData, key);
  return values;
}

const PRODUCT_FIELDS = [
  "name",
  "description",
  "packSize",
  "priceRupees",
  "imageUrl",
  "badges",
  "isActive",
  "sortOrder",
] as const;

const SETTINGS_FIELDS = [
  "brandName",
  "tagline",
  "phone",
  "email",
  "instagram",
  "address",
  "deliveryAreas",
  "deliveryEstimate",
  "acceptingOrders",
  "deliveryFeeRupees",
  "upiId",
  "upiPayeeName",
  "announcement",
] as const;

function revalidateStorefront(): void {
  revalidatePath("/", "layout");
}

/** Revalidates views touched by an order or payment change. */
function revalidateOrder(orderId: string): void {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/payments");
  revalidatePath(`/order/${orderId}`);
  revalidatePath(`/order/${orderId}/pay`);
  revalidatePath("/track");
}

// --- Authentication ---------------------------------------------------------

export async function signInAction(
  _previous: AdminActionState | null,
  formData: FormData,
): Promise<AdminActionState> {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientKey = forwarded || headerList.get("x-real-ip")?.trim() || "local";
  const limit = checkRateLimit(`admin-login:${clientKey}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return {
      ok: false,
      message: "Too many sign-in attempts. Please wait a few minutes and try again.",
    };
  }

  const email = text(formData, "email");
  const result = await signInAdmin(email, text(formData, "password"));
  if (!result.ok) {
    return { ok: false, message: result.error, values: { email } };
  }
  redirect("/admin");
}

export async function signOutAction(): Promise<void> {
  await signOutAdmin();
  redirect("/admin/login");
}

// --- Orders & payments ------------------------------------------------------

export async function updateOrderStatusAction(
  _previous: AdminActionState | null,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const orderId = text(formData, "orderId");
  const orderStatus = text(formData, "orderStatus");
  const values = { orderStatus };

  try {
    const updated = await setOrderStatus({ orderId, orderStatus });
    revalidateOrder(updated.id);
    const label =
      orderStatus === "out_for_delivery"
        ? "Out for Delivery"
        : orderStatus.charAt(0).toUpperCase() + orderStatus.slice(1);
    return { ok: true, message: `Order status updated to ${label}.`, values };
  } catch (error) {
    console.error("[admin] updateOrderStatus failed:", error);
    return {
      ok: false,
      message: errorText(error, "Could not update the order status."),
      values,
    };
  }
}

export async function updatePaymentStatusAction(
  _previous: AdminActionState | null,
  formData: FormData,
): Promise<AdminActionState> {
  const admin = await requireAdmin();
  const orderId = text(formData, "orderId");
  const status = text(formData, "status");
  const adminNote = text(formData, "adminNote");

  try {
    await setPaymentStatus({
      orderId,
      status,
      adminEmail: admin.email,
      expectedUpdatedAt: text(formData, "expectedUpdatedAt"),
      adminNote: formData.has("adminNote") ? adminNote : undefined,
    });
    revalidateOrder(orderId);
    const messages: Record<string, string> = {
      paid: "Payment verified and marked as paid.",
      failed: "Payment marked as not received / failed.",
      refunded: "Payment marked as refunded.",
      pending: "Payment reopened and set back to pending.",
      awaiting_verification: "Payment set to verification pending.",
    };
    return {
      ok: true,
      message: messages[status] ?? "Payment status updated.",
      values: { adminNote },
    };
  } catch (error) {
    console.error("[admin] updatePaymentStatus failed:", error);
    return {
      ok: false,
      message: errorText(error, "Could not update the payment status."),
      values: { adminNote },
    };
  }
}

export async function updateEstimatedDeliveryDateAction(
  _previous: AdminActionState | null,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const orderId = text(formData, "orderId");
  const estimatedDeliveryDate = text(formData, "estimatedDeliveryDate");
  const values = { estimatedDeliveryDate };

  try {
    const updated = await setEstimatedDeliveryDate({ orderId, estimatedDeliveryDate });
    revalidateOrder(updated.id);
    return {
      ok: true,
      message: "Estimated delivery date saved.",
      values,
    };
  } catch (error) {
    console.error("[admin] updateEstimatedDeliveryDate failed:", error);
    return {
      ok: false,
      message: errorText(error, "Could not save the estimated delivery date."),
      values,
    };
  }
}

// --- Support queries --------------------------------------------------------

export async function updateSupportAction(
  _previous: AdminActionState | null,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const values = rawValues(formData, ["status", "adminNote"]);
  const parsed = supportUpdateSchema.safeParse({
    queryId: text(formData, "queryId"),
    status: values.status,
    adminNote: values.adminNote,
  });
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), values };
  }

  try {
    const updated = await getStore().updateSupportQuery(parsed.data.queryId, {
      status: parsed.data.status,
      adminNote: parsed.data.adminNote ?? "",
    });
    if (!updated) return { ok: false, message: "That query no longer exists.", values };
    revalidatePath("/admin");
    revalidatePath("/admin/support");
    return {
      ok: true,
      message: `Query marked as ${SUPPORT_STATUS_LABELS[updated.status]}.`,
      values,
    };
  } catch (error) {
    console.error("[admin] updateSupportQuery failed:", error);
    return {
      ok: false,
      message: "Could not update this query. Please try again.",
      values,
    };
  }
}

// --- Products ---------------------------------------------------------------

export async function saveProductAction(
  _previous: AdminActionState | null,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const productId = text(formData, "productId").trim();
  const values = rawValues(formData, PRODUCT_FIELDS);

  const parsed = productInputSchema.safeParse({
    name: values.name,
    description: values.description,
    packSize: values.packSize,
    priceRupees: values.priceRupees,
    imageUrl: values.imageUrl,
    badges: values.badges,
    isActive: values.isActive === "on",
    sortOrder: values.sortOrder,
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
      values,
    };
  }

  const data = parsed.data;
  const patch = {
    name: data.name,
    description: data.description,
    packSize: data.packSize,
    pricePaise: rupeesToPaise(data.priceRupees),
    imageUrl: data.imageUrl,
    badges: data.badges,
    isActive: data.isActive,
    sortOrder: data.sortOrder,
  };

  try {
    const store = getStore();
    if (productId) {
      const existing = await store.getProductById(productId);
      if (!existing) {
        return { ok: false, message: "That product no longer exists.", values };
      }
      await store.updateProduct(productId, patch);
      revalidateStorefront();
      return {
        ok: true,
        message: `Saved ${patch.name} (${packLabel(patch.packSize)}).`,
        values,
      };
    }

    const existingProducts = await store.listProducts();
    const takenSlugs = new Set(existingProducts.map((product) => product.slug));
    const baseSlug = slugify(`${data.name} ${packLabel(data.packSize)}`) || `product-${Date.now()}`;
    let slug = baseSlug;
    let suffix = 2;
    while (takenSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const now = new Date().toISOString();
    const product: Product = {
      id: randomUUID(),
      slug,
      ...patch,
      createdAt: now,
      updatedAt: now,
    };
    await store.createProduct(product);
    revalidateStorefront();
    return {
      ok: true,
      message: `Added ${product.name} (${packLabel(product.packSize)}) to the store.`,
      values,
      createdId: product.id,
    };
  } catch (error) {
    console.error("[admin] saveProduct failed:", error);
    return {
      ok: false,
      message: errorText(error, "Could not save the product."),
      values,
    };
  }
}

export async function deleteProductAction(
  _previous: AdminActionState | null,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const productId = text(formData, "productId").trim();
  if (!productId) {
    return { ok: false, message: "Missing product." };
  }

  try {
    const store = getStore();
    const existing = await store.getProductById(productId);
    if (!existing) {
      return { ok: false, message: "That product no longer exists." };
    }
    const deleted = await store.deleteProduct(productId);
    if (!deleted) {
      return { ok: false, message: "That product no longer exists." };
    }
    revalidateStorefront();
    revalidatePath("/admin/products");
    return {
      ok: true,
      message: `Deleted ${existing.name} (${packLabel(existing.packSize)}).`,
    };
  } catch (error) {
    console.error("[admin] deleteProduct failed:", error);
    return {
      ok: false,
      message: errorText(error, "Could not delete the product."),
    };
  }
}

// --- Settings ---------------------------------------------------------------

export async function saveSettingsAction(
  _previous: AdminActionState | null,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const values = rawValues(formData, SETTINGS_FIELDS);
  const requestedZoneCount = Number.parseInt(text(formData, "zoneCount"), 10);
  // Collect one extra entry when over the limit so the schema can reject it clearly.
  const zoneCount = Number.isFinite(requestedZoneCount)
    ? Math.min(Math.max(requestedZoneCount, 0), MAX_DELIVERY_ZONES + 1)
    : 0;
  const submittedZones = Array.from({ length: zoneCount }, (_, index) => {
    const prefix = `zone-${index}`;
    const isActive = text(formData, `${prefix}-isActive`) === "on";
    const zone = {
      id: text(formData, `${prefix}-id`).trim(),
      name: text(formData, `${prefix}-name`),
      latitude: text(formData, `${prefix}-latitude`),
      longitude: text(formData, `${prefix}-longitude`),
      radiusKm: text(formData, `${prefix}-radiusKm`),
      isActive,
    };
    values[`${prefix}-id`] = zone.id;
    values[`${prefix}-name`] = zone.name;
    values[`${prefix}-latitude`] = zone.latitude;
    values[`${prefix}-longitude`] = zone.longitude;
    values[`${prefix}-radiusKm`] = zone.radiusKm;
    values[`${prefix}-isActive`] = isActive ? "on" : "";
    return zone;
  });

  const parsed = settingsInputSchema.safeParse({
    brandName: values.brandName,
    tagline: values.tagline,
    phone: values.phone,
    email: values.email,
    instagram: values.instagram,
    address: values.address,
    deliveryAreas: values.deliveryAreas,
    deliveryZones: submittedZones,
    deliveryEstimate: values.deliveryEstimate,
    acceptingOrders: values.acceptingOrders === "on",
    deliveryFeeRupees: values.deliveryFeeRupees,
    upiId: values.upiId,
    upiPayeeName: values.upiPayeeName,
    announcement: values.announcement,
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
      values,
    };
  }

  const data = parsed.data;
  const usedZoneIds = new Set<string>();
  const deliveryZones = data.deliveryZones.map((zone) => {
    let id = zone.id?.trim();
    if (!id || usedZoneIds.has(id)) id = createDeliveryZoneId();
    while (usedZoneIds.has(id)) id = createDeliveryZoneId();
    usedZoneIds.add(id);
    return {
      id,
      name: zone.name,
      latitude: zone.latitude,
      longitude: zone.longitude,
      radiusKm: zone.radiusKm,
      isActive: zone.isActive,
    };
  });
  const nextSettings: StoreSettings = {
    brandName: data.brandName,
    tagline: data.tagline,
    phone: data.phone,
    email: data.email,
    instagram: data.instagram,
    address: data.address,
    deliveryAreas: data.deliveryAreas,
    deliveryZones,
    deliveryEstimate: data.deliveryEstimate,
    acceptingOrders: data.acceptingOrders,
    deliveryFeePaise: rupeesToPaise(data.deliveryFeeRupees),
    upiId: data.upiId,
    upiPayeeName: data.upiPayeeName,
    announcement: data.announcement?.trim() ?? "",
  };

  try {
    await getStore().updateSettings(nextSettings);
    revalidateStorefront();
    return { ok: true, message: "Store settings saved.", values };
  } catch (error) {
    console.error("[admin] saveSettings failed:", error);
    return {
      ok: false,
      message: errorText(error, "Could not save the settings."),
      values,
    };
  }
}
