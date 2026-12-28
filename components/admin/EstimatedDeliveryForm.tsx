"use client";

import { useActionState, useEffect, useRef } from "react";
import { CalendarDays, LoaderCircle, Save } from "lucide-react";
import { updateEstimatedDeliveryDateAction } from "@/app/admin/actions";
import type { AdminActionState } from "@/lib/admin-action-types";
import { cn, formatDateKey, istDateKey } from "@/lib/format";

interface EstimatedDeliveryFormProps {
  orderId: string;
  currentDate: string | null;
}

export function EstimatedDeliveryForm({
  orderId,
  currentDate,
}: EstimatedDeliveryFormProps) {
  const [state, formAction, pending] = useActionState<AdminActionState | null, FormData>(
    updateEstimatedDeliveryDateAction,
    null,
  );
  const value = state?.values?.estimatedDeliveryDate ?? currentDate ?? "";
  const formRef = useRef<HTMLFormElement>(null);

  // React resets action forms after submission; keep the date the admin picked.
  useEffect(() => {
    const input = formRef.current?.querySelector<HTMLInputElement>("#estimated-delivery-date");
    if (input && input.value !== value) input.value = value;
  }, [state, value]);

  return (
    <form ref={formRef} action={formAction} className="admin-inline-form">
      <input type="hidden" name="orderId" value={orderId} />
      <label htmlFor="estimated-delivery-date" className="admin-label">
        Estimated delivery date
      </label>
      <div className="admin-inline-row">
        <input
          id="estimated-delivery-date"
          name="estimatedDeliveryDate"
          type="date"
          className="admin-input"
          min={istDateKey()}
          defaultValue={value}
          disabled={pending}
          required
        />
        <button type="submit" className="admin-btn admin-btn-primary" disabled={pending}>
          {pending ? (
            <LoaderCircle size={16} className="spin" aria-hidden="true" />
          ) : (
            <Save size={16} aria-hidden="true" />
          )}
          {pending ? "Saving…" : "Save date"}
        </button>
      </div>
      {state?.ok && state.values?.estimatedDeliveryDate ? (
        <p className="admin-hint">
          <CalendarDays size={14} aria-hidden="true" /> Currently showing{" "}
          {formatDateKey(state.values.estimatedDeliveryDate)} on the customer&apos;s order
          tracking page.
        </p>
      ) : currentDate ? (
        <p className="admin-hint">
          <CalendarDays size={14} aria-hidden="true" /> Currently showing{" "}
          {formatDateKey(currentDate)} on the customer&apos;s order tracking page.
        </p>
      ) : (
        <p className="admin-hint">
          Customers see a confirmation message until you save a date here.
        </p>
      )}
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
