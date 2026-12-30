import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { OrderNumberConflictError, OrderStateError } from "@/lib/errors";
import { DEFAULT_SETTINGS, SEED_PRODUCTS } from "@/lib/seed";
import type {
  Order,
  OrderItem,
  OrderStatus,
  OrderWithDetails,
  Payment,
  Product,
  StoreSettings,
  SupportQuery,
} from "@/lib/types";
import type {
  DeliveryCheckCacheRecord,
  InsertOrderInput,
  NewSupportQuery,
  PaymentStatusUpdate,
  Store,
  SupportUpdate,
} from "./types";

/**
 * Local-only persistence used when DEMO_MODE=true. Not intended for Vercel or
 * any multi-instance deployment — production uses the Supabase store.
 */
interface DemoDb {
  products: Product[];
  orders: Order[];
  orderDrafts: InsertOrderInput[];
  orderItems: OrderItem[];
  payments: Payment[];
  supportQueries: SupportQuery[];
  settings: StoreSettings;
  deliveryChecks: DeliveryCheckCacheRecord[];
  routesUsage: Record<string, number>;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "demo-db.json");

let mutationQueue: Promise<unknown> = Promise.resolve();

function seedDb(): DemoDb {
  const now = new Date().toISOString();
  return {
    products: SEED_PRODUCTS.map((product) => ({
      ...product,
      createdAt: now,
      updatedAt: now,
    })),
    orders: [],
    orderDrafts: [],
    orderItems: [],
    payments: [],
    supportQueries: [],
    settings: { ...DEFAULT_SETTINGS },
    deliveryChecks: [],
    routesUsage: {},
  };
}

async function writeDb(db: DemoDb): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DB_FILE}.${process.pid}.${randomUUID()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tempFile, DB_FILE);
}

async function readDb(): Promise<DemoDb> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<DemoDb>;
    return {
      products: (parsed.products ?? []).map((product) => {
        const legacy = product as Product & { badge?: string | null };
        const badges = Array.isArray(legacy.badges)
          ? legacy.badges.filter((badge) => typeof badge === "string" && badge.trim())
          : legacy.badge
            ? [legacy.badge]
            : [];
        const rest = { ...legacy };
        delete rest.badge;
        return { ...rest, badges };
      }),
      orders: parsed.orders ?? [],
      orderDrafts: parsed.orderDrafts ?? [],
      orderItems: parsed.orderItems ?? [],
      payments: parsed.payments ?? [],
      supportQueries: parsed.supportQueries ?? [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}),
        address: parsed.settings?.address === "Godavari Delta, Rajahmundry, East Godavari, Andhra Pradesh 533101" ? "Kakinada" : (parsed.settings?.address ?? DEFAULT_SETTINGS.address),
      },
      deliveryChecks: parsed.deliveryChecks ?? [],
      routesUsage: parsed.routesUsage ?? {},
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return seedDb();
    }
    throw error;
  }
}

function mutate<T>(work: (db: DemoDb) => T | Promise<T>): Promise<T> {
  const run = mutationQueue.then(async () => {
    const db = await readDb();
    const result = await work(db);
    await writeDb(db);
    return result;
  });
  mutationQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function joinOrder(db: DemoDb, order: Order): OrderWithDetails {
  return {
    ...order,
    hubId: order.hubId ?? null,
    hubName: order.hubName ?? null,
    estimatedDeliveryDate: order.estimatedDeliveryDate ?? null,
    items: db.orderItems.filter((item) => item.orderId === order.id),
    payment: db.payments.find((payment) => payment.orderId === order.id) ?? null,
  };
}

export const demoStore: Store = {
  async listProducts(options) {
    const db = await readDb();
    return db.products
      .filter((product) => !options?.activeOnly || product.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  },

  async getProductById(id) {
    const db = await readDb();
    return db.products.find((product) => product.id === id) ?? null;
  },

  async createProduct(product) {
    return mutate((db) => {
      db.products.push(product);
      return product;
    });
  },

  async updateProduct(id, patch) {
    return mutate((db) => {
      const product = db.products.find((entry) => entry.id === id);
      if (!product) return null;
      Object.assign(product, patch, { updatedAt: new Date().toISOString() });
      return product;
    });
  },

  async deleteProduct(id) {
    return mutate((db) => {
      const index = db.products.findIndex((product) => product.id === id);
      if (index === -1) return false;
      db.products.splice(index, 1);
      return true;
    });
  },

  async getSettings() {
    const db = await readDb();
    return db.settings;
  },

  async updateSettings(settings) {
    return mutate((db) => {
      db.settings = { ...settings };
      return db.settings;
    });
  },

  async insertOrder(input: InsertOrderInput) {
    await mutate((db) => {
      if (db.orders.some((order) => order.orderNumber === input.order.orderNumber) || db.orderDrafts.some((draft) => draft.order.orderNumber === input.order.orderNumber)) {
        throw new OrderNumberConflictError();
      }
      db.orderDrafts.push(input);
    });
  },

  async getOrder(id) {
    const db = await readDb();
    const order = db.orders.find((entry) => entry.id === id);
    if (order) return joinOrder(db, order);
    const draft = db.orderDrafts.find((entry) => entry.order.id === id);
    return draft ? { ...draft.order, items: draft.items, payment: draft.payment } : null;
  },

  async getOrderByNumber(orderNumber) {
    const db = await readDb();
    const order = db.orders.find((entry) => entry.orderNumber === orderNumber);
    if (order) return joinOrder(db, order);
    const draft = db.orderDrafts.find((entry) => entry.order.orderNumber === orderNumber);
    return draft ? { ...draft.order, items: draft.items, payment: draft.payment } : null;
  },

  async listOrders() {
    const db = await readDb();
    return db.orders
      .filter((order) => ["paid", "refunded"].includes(order.paymentStatus) || db.payments.some((payment) => payment.orderId === order.id && payment.transactionRef))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((order) => joinOrder(db, order));
  },

  async updateOrderStatus(id, status: OrderStatus) {
    return mutate((db) => {
      const order = db.orders.find((entry) => entry.id === id);
      if (!order) return null;
      order.orderStatus = status;
      order.updatedAt = new Date().toISOString();
      return joinOrder(db, order);
    });
  },

  async submitPaymentReference(orderId, reference) {
    return mutate((db) => {
      const draftIndex = db.orderDrafts.findIndex((entry) => entry.order.id === orderId);
      if (draftIndex !== -1) {
        const [draft] = db.orderDrafts.splice(draftIndex, 1);
        db.orders.push(draft.order);
        db.orderItems.push(...draft.items);
        db.payments.push(draft.payment);
      }
      const order = db.orders.find((entry) => entry.id === orderId);
      const payment = db.payments.find((entry) => entry.orderId === orderId);
      if (!order || !payment) return "missing" as const;
      if (order.orderStatus === "cancelled" || payment.status === "paid" || payment.status === "refunded") {
        return "closed" as const;
      }
      if (payment.status === "awaiting_verification" && payment.transactionRef === reference) {
        return "unchanged" as const;
      }
      const now = new Date(Math.max(Date.now(), Date.parse(payment.updatedAt) + 1)).toISOString();
      payment.transactionRef = reference;
      payment.status = "awaiting_verification";
      payment.updatedAt = now;
      order.paymentStatus = "awaiting_verification";
      order.updatedAt = now;
      return draftIndex === -1 ? "updated" as const : "created" as const;
    });
  },

  async updatePaymentStatus(orderId, update: PaymentStatusUpdate) {
    return mutate((db) => {
      const order = db.orders.find((entry) => entry.id === orderId);
      const payment = db.payments.find((entry) => entry.orderId === orderId);
      if (!order || !payment) return null;
      const now = new Date(Math.max(Date.now(), Date.parse(payment.updatedAt) + 1)).toISOString();
      if (payment.updatedAt !== update.expectedUpdatedAt) {
        throw new OrderStateError("Payment changed. Refresh and review it again.");
      }
      payment.status = update.status;
      payment.verifiedBy = update.adminEmail;
      if (update.status === "paid") {
        payment.verifiedAt = now;
      } else if (update.status !== "refunded") {
        payment.verifiedAt = null;
      }
      if (update.adminNote !== undefined) {
        payment.adminNote = update.adminNote.trim() || null;
      }
      payment.updatedAt = now;
      order.paymentStatus = update.status;
      order.updatedAt = now;
      return joinOrder(db, order);
    });
  },

  async updateEstimatedDeliveryDate(orderId, estimatedDeliveryDate) {
    return mutate((db) => {
      const order = db.orders.find((entry) => entry.id === orderId);
      if (!order) return null;
      if (order.paymentStatus !== "paid") {
        throw new OrderStateError("Refresh and check the payment before scheduling delivery.");
      }
      order.estimatedDeliveryDate = estimatedDeliveryDate;
      order.updatedAt = new Date().toISOString();
      return joinOrder(db, order);
    });
  },

  async createSupportQuery(input: NewSupportQuery) {
    return mutate((db) => {
      const now = new Date().toISOString();
      const query: SupportQuery = {
        id: randomUUID(),
        name: input.name,
        phone: input.phone,
        subject: input.subject,
        message: input.message,
        status: "open",
        adminNote: null,
        createdAt: now,
        updatedAt: now,
      };
      db.supportQueries.push(query);
      return query;
    });
  },

  async listSupportQueries() {
    const db = await readDb();
    return db.supportQueries
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateSupportQuery(id, update: SupportUpdate) {
    return mutate((db) => {
      const query = db.supportQueries.find((entry) => entry.id === id);
      if (!query) return null;
      if (update.status) query.status = update.status;
      if (update.adminNote !== undefined) {
        query.adminNote = update.adminNote.trim() || null;
      }
      query.updatedAt = new Date().toISOString();
      return query;
    });
  },

  async getCachedDeliveryCheck(cacheKey) {
    const db = await readDb();
    const cached = db.deliveryChecks.find((entry) => entry.cacheKey === cacheKey);
    if (!cached || new Date(cached.expiresAt).getTime() <= Date.now()) return null;
    return cached;
  },

  async saveDeliveryCheck(check) {
    await mutate((db) => {
      const now = Date.now();
      db.deliveryChecks = db.deliveryChecks.filter(
        (entry) =>
          entry.cacheKey !== check.cacheKey && new Date(entry.expiresAt).getTime() > now,
      );
      db.deliveryChecks.push(check);
    });
  },

  async consumeGoogleRoutesBudget(monthKey, limit) {
    return mutate((db) => {
      const count = db.routesUsage[monthKey] ?? 0;
      if (count >= limit) return false;
      db.routesUsage[monthKey] = count + 1;
      return true;
    });
  },
};
