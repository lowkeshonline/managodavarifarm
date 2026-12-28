import "server-only";
import { OrderNumberConflictError } from "@/lib/errors";
import { DEFAULT_SETTINGS } from "@/lib/seed";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type {
  Order,
  OrderItem,
  OrderStatus,
  OrderWithDetails,
  Payment,
  PaymentStatus,
  Product,
  StoreSettings,
  SupportQuery,
  SupportStatus,
} from "@/lib/types";
import type { DeliveryCheckResult } from "@/lib/delivery-zones";
import type {
  DeliveryCheckCacheRecord,
  InsertOrderInput,
  NewSupportQuery,
  PaymentStatusUpdate,
  Store,
  SupportUpdate,
} from "./types";

const SETTINGS_KEY = "store";

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  pack_size: number;
  price_paise: number;
  image_url: string;
  badge: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  latitude: number;
  longitude: number;
  subtotal_paise: number;
  delivery_fee_paise: number;
  total_paise: number;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: string;
  notes: string | null;
  hub_id: string | null;
  hub_name: string | null;
  estimated_delivery_date: string | null;
  created_at: string;
  updated_at: string;
}

interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  pack_size: number;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
}

interface PaymentRow {
  id: string;
  order_id: string;
  amount_paise: number;
  method: string;
  status: PaymentStatus;
  upi_id: string;
  transaction_ref: string | null;
  verified_at: string | null;
  verified_by: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

interface SupportRow {
  id: string;
  name: string;
  phone: string;
  subject: string;
  message: string;
  status: SupportStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

interface DeliveryCheckRow {
  cache_key: string;
  latitude: number;
  longitude: number;
  zones_hash: string;
  result: DeliveryCheckResult;
  expires_at: string;
  created_at: string;
}

type OrderRowWithRelations = OrderRow & {
  order_items?: OrderItemRow[] | OrderItemRow | null;
  payments?: PaymentRow[] | PaymentRow | null;
};

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    packSize: row.pack_size,
    pricePaise: row.price_paise,
    imageUrl: row.image_url,
    badge: row.badge,
    isActive: row.is_active,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    deliveryAddress: row.delivery_address,
    latitude: row.latitude,
    longitude: row.longitude,
    subtotalPaise: row.subtotal_paise,
    deliveryFeePaise: row.delivery_fee_paise,
    totalPaise: row.total_paise,
    orderStatus: row.order_status,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method,
    notes: row.notes,
    hubId: row.hub_id ?? null,
    hubName: row.hub_name ?? null,
    estimatedDeliveryDate: row.estimated_delivery_date ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapOrderItem(row: OrderItemRow): OrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    productName: row.product_name,
    packSize: row.pack_size,
    unitPricePaise: row.unit_price_paise,
    quantity: row.quantity,
    lineTotalPaise: row.line_total_paise,
  };
}

function mapPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    orderId: row.order_id,
    amountPaise: row.amount_paise,
    method: row.method,
    status: row.status,
    upiId: row.upi_id,
    transactionRef: row.transaction_ref,
    verifiedAt: row.verified_at,
    verifiedBy: row.verified_by,
    adminNote: row.admin_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSupport(row: SupportRow): SupportQuery {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    subject: row.subject,
    message: row.message,
    status: row.status,
    adminNote: row.admin_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapOrderWithDetails(row: OrderRowWithRelations): OrderWithDetails {
  const payments = asArray(row.payments).map(mapPayment);
  return {
    ...mapOrder(row),
    items: asArray(row.order_items).map(mapOrderItem),
    payment:
      payments.find((payment) => payment.status === "paid") ?? payments[0] ?? null,
  };
}

function fail(context: string, error: { message: string }): never {
  console.error(`[supabase] ${context}: ${error.message}`);
  throw new Error(`${context} failed.`);
}

const ORDER_WITH_RELATIONS = "*, order_items(*), payments(*)";

export const supabaseStore: Store = {
  async listProducts(options) {
    const supabase = createAdminSupabase();
    let query = supabase
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (options?.activeOnly) query = query.eq("is_active", true);
    const { data, error } = await query;
    if (error) fail("listProducts", error);
    return ((data ?? []) as ProductRow[]).map(mapProduct);
  },

  async getProductById(id) {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) fail("getProductById", error);
    return data ? mapProduct(data as ProductRow) : null;
  },

  async createProduct(product) {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("products")
      .insert({
        id: product.id,
        slug: product.slug,
        name: product.name,
        description: product.description,
        pack_size: product.packSize,
        price_paise: product.pricePaise,
        image_url: product.imageUrl,
        badge: product.badge,
        is_active: product.isActive,
        sort_order: product.sortOrder,
        created_at: product.createdAt,
        updated_at: product.updatedAt,
      })
      .select("*")
      .single();
    if (error) fail("createProduct", error);
    return mapProduct(data as ProductRow);
  },

  async updateProduct(id, patch) {
    const supabase = createAdminSupabase();
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.description !== undefined) row.description = patch.description;
    if (patch.packSize !== undefined) row.pack_size = patch.packSize;
    if (patch.pricePaise !== undefined) row.price_paise = patch.pricePaise;
    if (patch.imageUrl !== undefined) row.image_url = patch.imageUrl;
    if (patch.badge !== undefined) row.badge = patch.badge;
    if (patch.isActive !== undefined) row.is_active = patch.isActive;
    if (patch.sortOrder !== undefined) row.sort_order = patch.sortOrder;

    const { data, error } = await supabase
      .from("products")
      .update(row)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) fail("updateProduct", error);
    return data ? mapProduct(data as ProductRow) : null;
  },

  async getSettings() {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("settings")
      .select("value")
      .eq("key", SETTINGS_KEY)
      .maybeSingle();
    if (error) fail("getSettings", error);
    const stored = ((data as { value?: Partial<StoreSettings> } | null)?.value ??
      {}) as Partial<StoreSettings>;
    return { ...DEFAULT_SETTINGS, ...stored };
  },

  async updateSettings(settings) {
    const supabase = createAdminSupabase();
    const { error } = await supabase.from("settings").upsert(
      {
        key: SETTINGS_KEY,
        value: settings,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );
    if (error) fail("updateSettings", error);
    return settings;
  },

  async insertOrder(input: InsertOrderInput) {
    const supabase = createAdminSupabase();
    const { order, items, payment } = input;
    const { error } = await supabase.from("orders").insert({
      id: order.id,
      order_number: order.orderNumber,
      customer_name: order.customerName,
      customer_phone: order.customerPhone,
      delivery_address: order.deliveryAddress,
      latitude: order.latitude,
      longitude: order.longitude,
      subtotal_paise: order.subtotalPaise,
      delivery_fee_paise: order.deliveryFeePaise,
      total_paise: order.totalPaise,
      order_status: order.orderStatus,
      payment_status: order.paymentStatus,
      payment_method: order.paymentMethod,
      notes: order.notes,
      hub_id: order.hubId,
      hub_name: order.hubName,
      estimated_delivery_date: order.estimatedDeliveryDate,
      created_at: order.createdAt,
      updated_at: order.updatedAt,
    });
    if (error) {
      if (error.code === "23505") throw new OrderNumberConflictError();
      fail("insertOrder", error);
    }

    const { error: itemsError } = await supabase.from("order_items").insert(
      items.map((item) => ({
        id: item.id,
        order_id: item.orderId,
        product_id: item.productId,
        product_name: item.productName,
        pack_size: item.packSize,
        unit_price_paise: item.unitPricePaise,
        quantity: item.quantity,
        line_total_paise: item.lineTotalPaise,
      })),
    );
    if (itemsError) {
      console.error(`[supabase] insertOrderItems: ${itemsError.message}`);
      await supabase.from("orders").delete().eq("id", order.id);
      throw new Error("insertOrder failed.");
    }

    const { error: paymentError } = await supabase.from("payments").insert({
      id: payment.id,
      order_id: payment.orderId,
      amount_paise: payment.amountPaise,
      method: payment.method,
      status: payment.status,
      upi_id: payment.upiId,
      transaction_ref: payment.transactionRef,
      verified_at: payment.verifiedAt,
      verified_by: payment.verifiedBy,
      admin_note: payment.adminNote,
      created_at: payment.createdAt,
      updated_at: payment.updatedAt,
    });
    if (paymentError) {
      console.error(`[supabase] insertOrderPayment: ${paymentError.message}`);
      await supabase.from("orders").delete().eq("id", order.id);
      throw new Error("insertOrder failed.");
    }
  },

  async getOrder(id) {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("orders")
      .select(ORDER_WITH_RELATIONS)
      .eq("id", id)
      .maybeSingle();
    if (error) fail("getOrder", error);
    return data ? mapOrderWithDetails(data as OrderRowWithRelations) : null;
  },

  async getOrderByNumber(orderNumber) {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("orders")
      .select(ORDER_WITH_RELATIONS)
      .eq("order_number", orderNumber)
      .maybeSingle();
    if (error) fail("getOrderByNumber", error);
    return data ? mapOrderWithDetails(data as OrderRowWithRelations) : null;
  },

  async listOrders() {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("orders")
      .select(ORDER_WITH_RELATIONS)
      .order("created_at", { ascending: false });
    if (error) fail("listOrders", error);
    return ((data ?? []) as OrderRowWithRelations[]).map(mapOrderWithDetails);
  },

  async updateOrderStatus(id, status) {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("orders")
      .update({ order_status: status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id");
    if (error) fail("updateOrderStatus", error);
    if (!data || data.length === 0) return null;
    return supabaseStore.getOrder(id);
  },

  async updateEstimatedDeliveryDate(orderId, estimatedDeliveryDate) {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("orders")
      .update({
        estimated_delivery_date: estimatedDeliveryDate,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .select("id");
    if (error) fail("updateEstimatedDeliveryDate", error);
    if (!data || data.length === 0) return null;
    return supabaseStore.getOrder(orderId);
  },

  async submitPaymentReference(orderId, reference) {
    const supabase = createAdminSupabase();
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("payments")
      .update({
        transaction_ref: reference,
        status: "awaiting_verification",
        updated_at: now,
      })
      .eq("order_id", orderId)
      .in("status", ["pending", "awaiting_verification", "failed"])
      .select("id");
    if (error) fail("submitPaymentReference", error);
    if (!data || data.length === 0) {
      return supabaseStore.getOrder(orderId);
    }
    // The DB trigger syncs orders.payment_status; return the fresh order.
    return supabaseStore.getOrder(orderId);
  },

  async updatePaymentStatus(orderId, update: PaymentStatusUpdate) {
    const supabase = createAdminSupabase();
    const { data: existingData, error: existingError } = await supabase
      .from("payments")
      .select("*")
      .eq("order_id", orderId)
      .maybeSingle();
    if (existingError) fail("updatePaymentStatus.read", existingError);
    if (!existingData) return null;
    const existing = existingData as PaymentRow;
    const now = new Date().toISOString();
    let verifiedAt: string | null = null;
    if (update.status === "paid") verifiedAt = now;
    else if (update.status === "refunded") verifiedAt = existing.verified_at;

    const patch: Record<string, unknown> = {
      status: update.status,
      verified_at: verifiedAt,
      verified_by: update.adminEmail,
      updated_at: now,
    };
    if (update.adminNote !== undefined) {
      patch.admin_note = update.adminNote.trim() || null;
    }

    const { data, error } = await supabase
      .from("payments")
      .update(patch)
      .eq("order_id", orderId)
      .select("id");
    if (error) fail("updatePaymentStatus", error);
    if (!data || data.length === 0) return null;
    return supabaseStore.getOrder(orderId);
  },

  async createSupportQuery(input: NewSupportQuery) {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("support_queries")
      .insert({
        name: input.name,
        phone: input.phone,
        subject: input.subject,
        message: input.message,
      })
      .select("*")
      .single();
    if (error) fail("createSupportQuery", error);
    return mapSupport(data as SupportRow);
  },

  async listSupportQueries() {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("support_queries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) fail("listSupportQueries", error);
    return ((data ?? []) as SupportRow[]).map(mapSupport);
  },

  async updateSupportQuery(id, update: SupportUpdate) {
    const supabase = createAdminSupabase();
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (update.status !== undefined) patch.status = update.status;
    if (update.adminNote !== undefined) {
      patch.admin_note = update.adminNote.trim() || null;
    }
    const { data, error } = await supabase
      .from("support_queries")
      .update(patch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) fail("updateSupportQuery", error);
    return data ? mapSupport(data as SupportRow) : null;
  },

  async getCachedDeliveryCheck(cacheKey) {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("delivery_checks")
      .select("cache_key, latitude, longitude, zones_hash, result, expires_at, created_at")
      .eq("cache_key", cacheKey)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (error) fail("getCachedDeliveryCheck", error);
    if (!data) return null;
    const row = data as DeliveryCheckRow;
    return {
      cacheKey: row.cache_key,
      latitude: row.latitude,
      longitude: row.longitude,
      zonesHash: row.zones_hash,
      result: row.result,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    };
  },

  async saveDeliveryCheck(check: DeliveryCheckCacheRecord) {
    const supabase = createAdminSupabase();
    const { error } = await supabase.from("delivery_checks").upsert(
      {
        cache_key: check.cacheKey,
        latitude: check.latitude,
        longitude: check.longitude,
        zones_hash: check.zonesHash,
        result: check.result,
        expires_at: check.expiresAt,
        created_at: check.createdAt,
      },
      { onConflict: "cache_key" },
    );
    if (error) fail("saveDeliveryCheck", error);
  },

  async consumeGoogleRoutesBudget(monthKey: string, limit: number) {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase.rpc("consume_delivery_routes_budget", {
      p_month: monthKey,
      p_limit: limit,
    });
    if (error) fail("consumeGoogleRoutesBudget", error);
    return data === true;
  },
};
