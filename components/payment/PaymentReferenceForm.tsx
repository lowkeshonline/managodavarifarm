"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { clearCartOnPaymentArrival } from "@/lib/cart-store";
import { cn } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import { translateServerError } from "@/lib/i18n/dynamic";
import type { PaymentStatus } from "@/lib/types";

interface PaymentReferenceFormProps {
  orderId: string;
  paymentStatus: PaymentStatus;
  initialReference?: string | null;
}

export function PaymentReferenceForm({
  orderId,
  paymentStatus,
  initialReference,
}: PaymentReferenceFormProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [reference, setReference] = useState(initialReference ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    clearCartOnPaymentArrival(orderId);
  }, [orderId]);

  const awaiting = paymentStatus === "awaiting_verification";
  const previouslyFailed = paymentStatus === "failed";

  if (paymentStatus === "paid" || paymentStatus === "refunded") {
    return (
      <div className="pay-ref-done">
        <CheckCircle2 size={18} aria-hidden="true" />
        {paymentStatus === "paid" ? t.pay.form.paidDone : t.pay.form.refundedDone}
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    const cleaned = reference.replace(/\s+/g, "").toUpperCase();
    if (cleaned.length < 8) {
      setError(t.pay.form.errMin);
      return;
    }
    if (!/^[A-Za-z0-9]+$/.test(cleaned)) {
      setError(t.pay.form.errChars);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/orders/${orderId}/payment-reference`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: cleaned }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(
          data.error
            ? translateServerError(data.error, locale)
            : t.pay.form.errSaveFallback,
        );
        setSubmitting(false);
        return;
      }
      router.push(`/order/${orderId}?submitted=1`);
      router.refresh();
    } catch {
      setError(t.pay.form.errNetwork);
      setSubmitting(false);
    }
  };

  return (
    <form className="pay-ref-form" onSubmit={handleSubmit} noValidate>
      {previouslyFailed ? (
        <div className="notice notice-error" role="status">
          {t.pay.form.failedNotice}
        </div>
      ) : null}

      <label htmlFor="payment-reference" className="form-label">
        {t.pay.form.referenceLabel} <span className="req">*</span>
      </label>
      <div className="pay-ref-row">
        <input
          id="payment-reference"
          name="reference"
          type="text"
          className={cn("input", error && "has-error")}
          placeholder={t.pay.form.referencePlaceholder}
          value={reference}
          onChange={(event) => {
            setReference(event.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 24));
            if (error) setError(null);
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          inputMode="text"
          maxLength={24}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "payment-reference-error" : "payment-reference-help"}
          required
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <span className="spinner spinner-light" aria-hidden="true" />
              {t.pay.form.submitting}
            </>
          ) : awaiting ? (
            t.pay.form.updateReference
          ) : (
            t.pay.form.submitReference
          )}
        </button>
      </div>

      {error ? (
        <p className="field-error" id="payment-reference-error" role="alert">
          {error}
        </p>
      ) : (
        <p className="field-help" id="payment-reference-help">
          {t.pay.form.referenceHelp}
        </p>
      )}

      {awaiting ? (
        <p className="pay-ref-status" role="status">
          <ShieldCheck size={16} aria-hidden="true" />
          {t.pay.form.awaitingStatus}
        </p>
      ) : null}

      <p className="pay-ref-help">
        {t.pay.form.paidNoRefBefore}
        <a href={`/support?order=${encodeURIComponent(orderId)}`}>
          {t.pay.form.contactSupportLink}
        </a>
        {t.pay.form.paidNoRefAfter}
      </p>
    </form>
  );
}
