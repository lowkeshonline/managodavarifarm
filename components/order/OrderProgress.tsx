import { Check, XCircle } from "lucide-react";
import type { OrderStatus } from "@/lib/types";

const PROGRESS_STEPS: Array<{ key: OrderStatus; label: string; hint: string }> = [
  { key: "pending", label: "Order Placed", hint: "We've received your order" },
  { key: "confirmed", label: "Confirmed", hint: "Payment verified & order accepted" },
  { key: "preparing", label: "Preparing", hint: "Your eggs are being packed" },
  { key: "out_for_delivery", label: "Out for Delivery", hint: "On the way to your home" },
  { key: "delivered", label: "Delivered", hint: "Enjoy your farm-fresh eggs" },
];

const STEP_INDEX: Record<Exclude<OrderStatus, "cancelled">, number> = {
  pending: 0,
  confirmed: 1,
  preparing: 2,
  out_for_delivery: 3,
  delivered: 4,
};

export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return (
      <div className="order-progress-cancelled" role="status">
        <XCircle size={19} aria-hidden="true" />
        <div>
          <strong>Order cancelled</strong>
          <span>
            This order was cancelled. If you already paid, our team will contact you about a
            refund.
          </span>
        </div>
      </div>
    );
  }

  const currentIndex = STEP_INDEX[status];

  return (
    <ol className="order-progress" aria-label="Order progress">
      {PROGRESS_STEPS.map((step, index) => {
        const isDone = index < currentIndex;
        const isCurrent = index === currentIndex;
        return (
          <li
            key={step.key}
            className={`order-progress-step${isDone ? " is-done" : ""}${
              isCurrent ? " is-current" : ""
            }`}
            aria-current={isCurrent ? "step" : undefined}
          >
            <span className="order-progress-dot" aria-hidden="true">
              {isDone ? <Check size={13} strokeWidth={3} /> : index + 1}
            </span>
            <div className="order-progress-copy">
              <strong>{step.label}</strong>
              <span>{isDone ? "Completed" : step.hint}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
