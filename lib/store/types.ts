import type { DeliveryCheckResult } from "@/lib/delivery-zones";
import type {
  Order,
  OrderItem,
  OrderStatus,
  OrderWithDetails,
  Payment,
  PaymentStatus,
  Product,
  ProductEditableFields,
  StoreSettings,
  SupportQuery,
  SupportStatus,
} from "@/lib/types";

export interface NewSupportQuery {
  name: string;
  phone: string;
  subject: string;
  message: string;
}

export interface InsertOrderInput {
  order: Order;
  items: OrderItem[];
  payment: Payment;
}

export interface PaymentStatusUpdate {
  expectedUpdatedAt: string;
  status: PaymentStatus;
  adminEmail: string;
  adminNote?: string;
}

export interface SupportUpdate {
  status?: SupportStatus;
  adminNote?: string;
}

export interface DeliveryCheckCacheRecord {
  cacheKey: string;
  latitude: number;
  longitude: number;
  zonesHash: string;
  result: DeliveryCheckResult;
  expiresAt: string;
  createdAt: string;
}

/**
 * Storage boundary shared by the Supabase store (production) and the local JSON
 * demo store. Business rules live in lib/orders.ts, not in either implementation.
 */
export interface Store {
  listProducts(options?: { activeOnly?: boolean }): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
  createProduct(product: Product): Promise<Product>;
  updateProduct(
    id: string,
    patch: Partial<ProductEditableFields>,
  ): Promise<Product | null>;
  deleteProduct(id: string): Promise<boolean>;

  getSettings(): Promise<StoreSettings>;
  updateSettings(settings: StoreSettings): Promise<StoreSettings>;

  insertOrder(input: InsertOrderInput): Promise<void>;
  getOrder(id: string): Promise<OrderWithDetails | null>;
  getOrderByNumber(orderNumber: string): Promise<OrderWithDetails | null>;
  listOrders(): Promise<OrderWithDetails[]>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<OrderWithDetails | null>;
  submitPaymentReference(
    orderId: string,
    reference: string,
  ): Promise<"created" | "updated" | "unchanged" | "missing" | "closed">;
  updatePaymentStatus(
    orderId: string,
    update: PaymentStatusUpdate,
  ): Promise<OrderWithDetails | null>;
  updateEstimatedDeliveryDate(
    orderId: string,
    estimatedDeliveryDate: string,
  ): Promise<OrderWithDetails | null>;

  createSupportQuery(input: NewSupportQuery): Promise<SupportQuery>;
  listSupportQueries(): Promise<SupportQuery[]>;
  updateSupportQuery(
    id: string,
    update: SupportUpdate,
  ): Promise<SupportQuery | null>;

  getCachedDeliveryCheck(cacheKey: string): Promise<DeliveryCheckCacheRecord | null>;
  saveDeliveryCheck(check: DeliveryCheckCacheRecord): Promise<void>;
  consumeGoogleRoutesBudget(monthKey: string, limit: number): Promise<boolean>;
}
