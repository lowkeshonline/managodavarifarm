"use client";

import { useActionState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { updateSupportAction } from "@/app/admin/actions";
import type { AdminActionState } from "@/lib/admin-action-types";
import { cn, SUPPORT_STATUS_LABELS } from "@/lib/format";
import { SUPPORT_STATUSES, type SupportStatus } from "@/lib/types";

interface SupportUpdateFormProps {
  queryId: string;
  status: SupportStatus;
  adminNote: string | null;
}

export function SupportUpdateForm({ queryId, status, adminNote }: SupportUpdateFormProps) {
  const [state, formAction, pending] = useActionState<AdminActionState | null, FormData>(
    updateSupportAction,
    null,
  );

  return (
    <form action={formAction} className="admin-support-form">
      <input type="hidden" name="queryId" value={queryId} />

      <div className="admin-field">
        <label htmlFor={`support-note-${queryId}`} className="admin-label">
          Internal note <span className="admin-optional">(not shown to customer)</span>
        </label>
        <textarea
          id={`support-note-${queryId}`}
          name="adminNote"
          className="admin-input admin-textarea"
          rows={2}
          maxLength={1000}
          defaultValue={state?.values?.adminNote ?? adminNote ?? ""}
          placeholder="e.g. Called customer, shared UTR confirmation on WhatsApp"
          disabled={pending}
        />
      </div>

      <div className="admin-inline-row">
        <div className="admin-field admin-field-grow">
          <label htmlFor={`support-status-${queryId}`} className="admin-label">
            Status
          </label>
          <select
            id={`support-status-${queryId}`}
            name="status"
            className="admin-input admin-select"
            defaultValue={state?.values?.status ?? status}
            disabled={pending}
          >
            {SUPPORT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {SUPPORT_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={pending}>
          {pending ? (
            <LoaderCircle size={16} className="spin" aria-hidden="true" />
          ) : (
            <Save size={16} aria-hidden="true" />
          )}
          {pending ? "Saving…" : "Save"}
        </button>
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
