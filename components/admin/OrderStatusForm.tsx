"use client";

import { useActionState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { updateOrderStatusAction } from "@/app/admin/actions";
import type { AdminActionState } from "@/lib/admin-action-types";
import { cn, ORDER_STATUS_LABELS } from "@/lib/format";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

interface OrderStatusFormProps {
  orderId: string;
  currentStatus: OrderStatus;
}

export function OrderStatusForm({ orderId, currentStatus }: OrderStatusFormProps) {
  const [state, formAction, pending] = useActionState<AdminActionState | null, FormData>(
    updateOrderStatusAction,
    null,
  );

  return (
    <form action={formAction} className="admin-inline-form">
      <input type="hidden" name="orderId" value={orderId} />
      <label htmlFor="order-status-select" className="admin-label">
        Update order status
      </label>
      <div className="admin-inline-row">
        <select
          id="order-status-select"
          name="orderStatus"
          className="admin-input admin-select"
          defaultValue={state?.values?.orderStatus ?? currentStatus}
          disabled={pending}
        >
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {ORDER_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={pending}>
          {pending ? (
            <LoaderCircle size={16} className="spin" aria-hidden="true" />
          ) : (
            <Save size={16} aria-hidden="true" />
          )}
          {pending ? "Saving…" : "Update"}
        </button>
      </div>
      <p className="admin-hint">
        Order status and payment status are tracked separately. Confirming an order never marks
        its payment as paid.
      </p>
      {state?.message ? (
        <div
          className={cn(
            "admin-alert",
            state.ok ? "admin-alert-success" : "admin-alert-error",
          )}
          role="status"
        >
          {state.message}
        </div>
      ) : null}
    </form>
  );
}
