export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "pending",
  "awaiting_verification",
  "paid",
  "failed",
  "refunded",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SUPPORT_STATUSES = ["open", "in_progress", "resolved"] as const;

export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  packSize: number;
  pricePaise: number;
  imageUrl: string;
  badge: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type ProductEditableFields = Pick<
  Product,
  | "name"
  | "description"
  | "packSize"
  | "pricePaise"
  | "imageUrl"
  | "badge"
  | "isActive"
  | "sortOrder"
>;

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  latitude: number;
  longitude: number;
  subtotalPaise: number;
  deliveryFeePaise: number;
  totalPaise: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  notes: string | null;
  hubId: string | null;
  hubName: string | null;
  estimatedDeliveryDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string | null;
  productName: string;
  packSize: number;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface Payment {
  id: string;
  orderId: string;
  amountPaise: number;
  method: string;
  status: PaymentStatus;
  upiId: string;
  transactionRef: string | null;
  verifiedAt: string | null;
  verifiedBy: string | null;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupportQuery {
  id: string;
  name: string;
  phone: string;
  subject: string;
  message: string;
  status: SupportStatus;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderWithDetails extends Order {
  items: OrderItem[];
  payment: Payment | null;
}

export interface DeliveryZone {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  isActive: boolean;
}

export interface StoreSettings {
  brandName: string;
  tagline: string;
  phone: string;
  email: string;
  instagram: string;
  address: string;
  deliveryAreas: string;
  deliveryZones: DeliveryZone[];
  deliveryEstimate: string;
  acceptingOrders: boolean;
  deliveryFeePaise: number;
  upiId: string;
  upiPayeeName: string;
  announcement: string;
}

export interface DailyOrderPoint {
  /** ISO date (YYYY-MM-DD) in IST */
  date: string;
  /** Short label like "Mon" or "23 Dec" */
  label: string;
  orders: number;
  revenuePaise: number;
}

export interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  activeOrders: number;
  verifiedRevenuePaise: number;
  awaitingVerificationCount: number;
  awaitingVerificationPaise: number;
  openQueries: number;
  activeProducts: number;
  averageOrderPaise: number;
  last7Days: DailyOrderPoint[];
  recentOrders: OrderWithDetails[];
  needsAttention: OrderWithDetails[];
}
