import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import {
  OrderNotFoundError,
  OrderNumberConflictError,
  OrderStateError,
  OrderingPausedError,
  OrderValidationError,
} from "@/lib/errors";
import { checkDeliveryEligibility } from "@/lib/delivery-check";
import { istDateKey, normalizePhone } from "@/lib/format";
import { getStore } from "@/lib/store";
import type {
  DailyOrderPoint,
  DashboardStats,
  Order,
  OrderItem,
  OrderWithDetails,
  Payment,
} from "@/lib/types";
import {
  createOrderSchema,
  firstIssue,
  orderStatusUpdateSchema,
  estimatedDeliveryDateSchema,
  paymentReferenceSchema,
  paymentStatusUpdateSchema,
} from "@/lib/validation";
import type { OrderStatus } from "@/lib/types";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ORDER_NUMBER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_ORDER_NUMBER_ATTEMPTS = 5;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function generateOrderNumber(): string {
  const datePart = istDateKey().replaceAll("-", "").slice(2);
  let code = "";
  for (let index = 0; index < 4; index += 1) {
    code += ORDER_NUMBER_ALPHABET[randomInt(ORDER_NUMBER_ALPHABET.length)];
  }
  return `MGF-${datePart}-${code}`;
}

/**
 * Validates the request, re-prices every line from active products in storage
 * (never trusting client prices), and persists the order + items + pending
 * payment in one atomic insert.
 */
export async function createOrder(rawInput: unknown): Promise<{
  id: string;
  orderNumber: string;
  totalPaise: number;
}> {
  const parsed = createOrderSchema.safeParse(rawInput);
  if (!parsed.success) throw new OrderValidationError(firstIssue(parsed.error));
  const input = parsed.data;

  const store = getStore();
  const settings = await store.getSettings();
  if (!settings.acceptingOrders) throw new OrderingPausedError();

  // Never trust the browser's geofence result: re-check road distance from the
  // pin to the customer's selected active delivery hub before accepting the
  // order. A Google Routes/cache/budget failure fails closed.
  const deliveryCheck = await checkDeliveryEligibility(
    input.latitude,
    input.longitude,
    settings,
    input.hubId,
  );
  if (!deliveryCheck.deliverable) {
    throw new OrderValidationError(
      "Currently Outside Our Delivery Area. Move your delivery pin inside one of our delivery zones and try again.",
    );
  }

  const activeProducts = await store.listProducts({ activeOnly: true });
  const productsById = new Map(activeProducts.map((product) => [product.id, product]));

  const quantities = new Map<string, number>();
  for (const item of input.items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }

  const lines: Array<{
    productId: string;
    productName: string;
    packSize: number;
    unitPricePaise: number;
    quantity: number;
    lineTotalPaise: number;
  }> = [];
  let subtotalPaise = 0;

  for (const [productId, quantity] of quantities) {
    const product = productsById.get(productId);
    if (!product) {
      throw new OrderValidationError(
        "One of the items in your cart is no longer available. Please review your cart and try again.",
      );
    }
    if (quantity > 20) {
      throw new OrderValidationError(
        `You can order up to 20 packs of ${product.name} (${product.packSize} pcs) at a time. Please reduce the quantity or place a second order.`,
      );
    }
    const lineTotalPaise = product.pricePaise * quantity;
    subtotalPaise += lineTotalPaise;
    lines.push({
      productId: product.id,
      productName: product.name,
      packSize: product.packSize,
      unitPricePaise: product.pricePaise,
      quantity,
      lineTotalPaise,
    });
  }

  if (lines.length === 0) throw new OrderValidationError("Your cart is empty.");

  const deliveryFeePaise = Math.max(0, settings.deliveryFeePaise);
  const totalPaise = subtotalPaise + deliveryFeePaise;
  const now = new Date().toISOString();

  for (let attempt = 0; attempt < MAX_ORDER_NUMBER_ATTEMPTS; attempt += 1) {
    const orderId = randomUUID();
    const orderNumber = generateOrderNumber();

    const order: Order = {
      id: orderId,
      orderNumber,
      customerName: input.customerName.trim(),
      customerPhone: normalizePhone(input.customerPhone),
      deliveryAddress: input.deliveryAddress.trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      subtotalPaise,
      deliveryFeePaise,
      totalPaise,
      orderStatus: "pending",
      paymentStatus: "pending",
      paymentMethod: "upi",
      notes: input.notes?.trim() || null,
      hubId: deliveryCheck.matchedZone?.id ?? input.hubId,
      hubName: deliveryCheck.matchedZone?.name ?? null,
      estimatedDeliveryDate: null,
      createdAt: now,
      updatedAt: now,
    };

    const items: OrderItem[] = lines.map((line) => ({
      id: randomUUID(),
      orderId,
      productId: line.productId,
      productName: line.productName,
      packSize: line.packSize,
      unitPricePaise: line.unitPricePaise,
      quantity: line.quantity,
      lineTotalPaise: line.lineTotalPaise,
    }));

    const payment: Payment = {
      id: randomUUID(),
      orderId,
      amountPaise: totalPaise,
      method: "upi",
      status: "pending",
      upiId: settings.upiId,
      transactionRef: null,
      verifiedAt: null,
      verifiedBy: null,
      adminNote: null,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await store.insertOrder({ order, items, payment });
      return { id: orderId, orderNumber, totalPaise };
    } catch (error) {
      if (error instanceof OrderNumberConflictError) continue;
      throw error;
    }
  }

  throw new Error("Could not allocate a unique order number. Please try again.");
}

export async function getOrderById(id: string): Promise<OrderWithDetails | null> {
  if (!isUuid(id)) return null;
  return getStore().getOrder(id);
}

/**
 * Customer-facing lookup without login: accepts either the human-readable
 * order number (MGF-YYMMDD-XXXX, dashes optional) or an order UUID.
 */
export async function getOrderByReference(
  rawReference: string,
): Promise<OrderWithDetails | null> {
  const cleaned = rawReference.replace(/\s+/g, "");
  if (!cleaned) return null;

  const store = getStore();
  if (isUuid(cleaned)) return store.getOrder(cleaned.toLowerCase());

  const compact = cleaned.toUpperCase().replaceAll("-", "");
  if (!/^MGF\d{6}[A-Z0-9]{4}$/.test(compact)) return null;
  const orderNumber = `MGF-${compact.slice(3, 9)}-${compact.slice(9)}`;
  return store.getOrderByNumber(orderNumber);
}

/** Customer submits a UTR/reference after paying. Never marks the payment as paid. */
export async function submitPaymentReference(
  orderId: string,
  rawInput: unknown,
): Promise<OrderWithDetails> {
  if (!isUuid(orderId)) throw new OrderNotFoundError();
  const parsed = paymentReferenceSchema.safeParse(rawInput);
  if (!parsed.success) throw new OrderValidationError(firstIssue(parsed.error));

  const store = getStore();
  const order = await store.getOrder(orderId);
  if (!order) throw new OrderNotFoundError();
  if (!order.payment) {
    throw new OrderStateError("Payment details are missing for this order. Please contact us.");
  }
  if (order.orderStatus === "cancelled") {
    throw new OrderStateError("This order was cancelled. Please contact us for help.");
  }
  if (order.payment.status === "paid" || order.payment.status === "refunded") {
    throw new OrderStateError("This payment has already been reviewed. No changes are needed.");
  }

  const reference = parsed.data.reference.toUpperCase();
  const updated = await store.submitPaymentReference(orderId, reference);
  if (!updated) throw new OrderNotFoundError();
  if (updated.payment?.status === "paid") {
    throw new OrderStateError("This payment has already been verified.");
  }
  return updated;
}

export async function setOrderStatus(
  rawInput: { orderId: string; orderStatus: string },
): Promise<OrderWithDetails> {
  const parsed = orderStatusUpdateSchema.safeParse(rawInput);
  if (!parsed.success) throw new OrderValidationError(firstIssue(parsed.error));
  const { orderId, orderStatus } = parsed.data;
  if (!isUuid(orderId)) throw new OrderNotFoundError();
  const updated = await getStore().updateOrderStatus(orderId, orderStatus as OrderStatus);
  if (!updated) throw new OrderNotFoundError();
  return updated;
}

export async function setPaymentStatus(input: {
  orderId: string;
  status: string;
  adminEmail: string;
  adminNote?: string;
}): Promise<OrderWithDetails> {
  const parsed = paymentStatusUpdateSchema.safeParse({
    orderId: input.orderId,
    status: input.status,
    adminNote: input.adminNote,
  });
  if (!parsed.success) throw new OrderValidationError(firstIssue(parsed.error));
  if (!isUuid(parsed.data.orderId)) throw new OrderNotFoundError();
  const updated = await getStore().updatePaymentStatus(parsed.data.orderId, {
    status: parsed.data.status,
    adminEmail: input.adminEmail,
    adminNote: parsed.data.adminNote,
  });
  if (!updated) throw new OrderNotFoundError();
  return updated;
}

export async function setEstimatedDeliveryDate(input: {
  orderId: string;
  estimatedDeliveryDate: string;
}): Promise<OrderWithDetails> {
  const parsed = estimatedDeliveryDateSchema.safeParse(input);
  if (!parsed.success) throw new OrderValidationError(firstIssue(parsed.error));
  if (!isUuid(parsed.data.orderId)) throw new OrderNotFoundError();

  const store = getStore();
  const order = await store.getOrder(parsed.data.orderId);
  if (!order) throw new OrderNotFoundError();
  const paymentStatus = order.payment?.status ?? order.paymentStatus;
  if (paymentStatus !== "paid") {
    throw new OrderStateError("Mark the order as paid before assigning an estimated delivery date.");
  }

  const updated = await store.updateEstimatedDeliveryDate(
    parsed.data.orderId,
    parsed.data.estimatedDeliveryDate,
  );
  if (!updated) throw new OrderNotFoundError();
  return updated;
}

function lastSevenDays(orders: OrderWithDetails[]): DailyOrderPoint[] {
  const buckets = new Map<string, { orders: number; revenuePaise: number }>();
  const keys: string[] = [];
  const now = Date.now();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const key = istDateKey(new Date(now - offset * 86_400_000));
    keys.push(key);
    buckets.set(key, { orders: 0, revenuePaise: 0 });
  }
  for (const order of orders) {
    const key = istDateKey(new Date(order.createdAt));
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.orders += 1;
    if (order.orderStatus !== "cancelled") bucket.revenuePaise += order.totalPaise;
  }
  return keys.map((date) => {
    const bucket = buckets.get(date) ?? { orders: 0, revenuePaise: 0 };
    const label = new Intl.DateTimeFormat("en-IN", {
      weekday: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(`${date}T00:00:00+05:30`));
    return {
      date,
      label,
      orders: bucket.orders,
      revenuePaise: bucket.revenuePaise,
    };
  });
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const store = getStore();
  const [orders, queries, products] = await Promise.all([
    store.listOrders(),
    store.listSupportQueries(),
    store.listProducts(),
  ]);

  const nonCancelled = orders.filter((order) => order.orderStatus !== "cancelled");
  const verifiedRevenuePaise = orders.reduce((sum, order) => {
    const payment = order.payment;
    if (payment?.status !== "paid") return sum;
    return sum + payment.amountPaise;
  }, 0);
  const awaiting = orders.filter(
    (order) => (order.payment?.status ?? order.paymentStatus) === "awaiting_verification",
  );
  const totalOrderValue = nonCancelled.reduce((sum, order) => sum + order.totalPaise, 0);

  return {
    totalOrders: orders.length,
    pendingOrders: orders.filter((order) => order.orderStatus === "pending").length,
    activeOrders: orders.filter(
      (order) => order.orderStatus !== "delivered" && order.orderStatus !== "cancelled",
    ).length,
    verifiedRevenuePaise,
    awaitingVerificationCount: awaiting.length,
    awaitingVerificationPaise: awaiting.reduce(
      (sum, order) => sum + (order.payment?.amountPaise ?? order.totalPaise),
      0,
    ),
    openQueries: queries.filter((query) => query.status !== "resolved").length,
    activeProducts: products.filter((product) => product.isActive).length,
    averageOrderPaise:
      nonCancelled.length > 0 ? Math.round(totalOrderValue / nonCancelled.length) : 0,
    last7Days: lastSevenDays(orders),
    recentOrders: orders.slice(0, 5),
    needsAttention: orders
      .filter(
        (order) =>
          (order.payment?.status ?? order.paymentStatus) === "awaiting_verification" ||
          order.orderStatus === "pending",
      )
      .slice(0, 5),
  };
}
