import {
  cn,
  ORDER_STATUS_LABELS,
  orderBadgeTone,
  PAYMENT_STATUS_LABELS,
  paymentBadgeTone,
  SUPPORT_STATUS_LABELS,
} from "@/lib/format";
import type { OrderStatus, PaymentStatus, SupportStatus } from "@/lib/types";

const SUPPORT_TONES: Record<SupportStatus, string> = {
  open: "warning",
  in_progress: "info",
  resolved: "success",
};

export function OrderBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("admin-badge", `admin-badge-${orderBadgeTone(status)}`)}>
      <span className="admin-badge-dot" aria-hidden="true" />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={cn("admin-badge", `admin-badge-${paymentBadgeTone(status)}`)}>
      <span className="admin-badge-dot" aria-hidden="true" />
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}

export function SupportBadge({ status }: { status: SupportStatus }) {
  return (
    <span className={cn("admin-badge", `admin-badge-${SUPPORT_TONES[status]}`)}>
      <span className="admin-badge-dot" aria-hidden="true" />
      {SUPPORT_STATUS_LABELS[status]}
    </span>
  );
}
