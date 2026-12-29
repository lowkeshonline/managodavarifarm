"use client";

import { useActionState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { updatePaymentStatusAction } from "@/app/admin/actions";
import type { AdminActionState } from "@/lib/admin-action-types";
import { cn } from "@/lib/format";
import type { PaymentStatus } from "@/lib/types";

interface PaymentButton {
  value: PaymentStatus;
  label: string;
  className: string;
  Icon: LucideIcon;
}

function buttonsFor(status: PaymentStatus): PaymentButton[] {
  const buttons: PaymentButton[] = [];
  if (status === "pending" || status === "awaiting_verification" || status === "failed") {
    buttons.push({
      value: "paid",
      label: "Verify as Paid",
      className: "admin-btn admin-btn-success",
      Icon: CheckCircle2,
    });
  }
  if (status === "pending" || status === "awaiting_verification") {
    buttons.push({
      value: "failed",
      label: "Not received",
      className: "admin-btn admin-btn-outline-danger",
      Icon: XCircle,
    });
  }
  if (status === "paid") {
    buttons.push({
      value: "refunded",
      label: "Mark refunded",
      className: "admin-btn admin-btn-outline",
      Icon: RotateCcw,
    });
  }
  if (status === "failed" || status === "refunded") {
    buttons.push({
      value: "pending",
      label: "Reopen as pending",
      className: "admin-btn admin-btn-outline",
      Icon: RefreshCw,
    });
  }
  return buttons;
}

interface PaymentActionsProps {
  updatedAt: string;
  orderId: string;
  status: PaymentStatus;
  note?: string | null;
  compact?: boolean;
}

export function PaymentActions({
  updatedAt,
  orderId,
  status,
  note,
  compact = false,
}: PaymentActionsProps) {
  const [state, formAction, pending] = useActionState<AdminActionState | null, FormData>(
    updatePaymentStatusAction,
    null,
  );
  const buttons = buttonsFor(status);

  return (
    <form action={formAction} className={cn("admin-pay-actions", compact && "is-compact")}>
      <input type="hidden" name="expectedUpdatedAt" value={updatedAt} />
      <input type="hidden" name="orderId" value={orderId} />

      {!compact ? (
        <div className="admin-field">
          <label htmlFor={`admin-note-${orderId}`} className="admin-label">
            Payment note <span className="admin-optional">(optional, internal only)</span>
          </label>
          <input
            id={`admin-note-${orderId}`}
            name="adminNote"
            type="text"
            className="admin-input"
            defaultValue={state?.values?.adminNote ?? note ?? ""}
            placeholder="e.g. UTR matched with bank statement"
            maxLength={300}
            disabled={pending}
          />
        </div>
      ) : null}

      <div className="admin-pay-buttons">
        {buttons.map(({ value, label, className, Icon }) => (
          <button
            key={value}
            type="submit"
            name="status"
            value={value}
            className={cn(className, compact && "admin-btn-sm")}
            disabled={pending}
          >
            {pending ? (
              <LoaderCircle size={15} className="spin" aria-hidden="true" />
            ) : (
              <Icon size={15} aria-hidden="true" />
            )}
            {label}
          </button>
        ))}
      </div>

      {state?.message ? (
        <p
          className={cn("admin-form-msg", state.ok ? "is-success" : "is-error")}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
