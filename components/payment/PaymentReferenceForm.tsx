"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { clearCartOnPaymentArrival } from "@/lib/cart-store";
import { cn } from "@/lib/format";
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
        {paymentStatus === "paid"
          ? "Your payment has been verified. Nothing more to do."
          : "This payment has been marked as refunded. Contact us if you have any questions."}
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    const cleaned = reference.replace(/\s+/g, "").toUpperCase();
    if (cleaned.length < 8) {
      setError("Enter the UPI reference / UTR number from your payment app (at least 8 characters).");
      return;
    }
    if (!/^[A-Za-z0-9]+$/.test(cleaned)) {
      setError("Use only letters and numbers from your payment reference.");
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
        setError(data.error ?? "We couldn't save your payment reference. Please try again.");
        setSubmitting(false);
        return;
      }
      router.push(`/order/${orderId}?submitted=1`);
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
      setSubmitting(false);
    }
  };

  return (
    <form className="pay-ref-form" onSubmit={handleSubmit} noValidate>
      {previouslyFailed ? (
        <div className="notice notice-error" role="status">
          We couldn&apos;t verify the previous payment. If money was debited from your account,
          enter the correct UTR below or contact us — we&apos;ll sort it out.
        </div>
      ) : null}

      <label htmlFor="payment-reference" className="form-label">
        UPI Reference / UTR Number <span className="req">*</span>
      </label>
      <div className="pay-ref-row">
        <input
          id="payment-reference"
          name="reference"
          type="text"
          className={cn("input", error && "has-error")}
          placeholder="e.g. 402318765432"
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
              Submitting…
            </>
          ) : awaiting ? (
            "Update Reference"
          ) : (
            "Submit Reference"
          )}
        </button>
      </div>

      {error ? (
        <p className="field-error" id="payment-reference-error" role="alert">
          {error}
        </p>
      ) : (
        <p className="field-help" id="payment-reference-help">
          You&apos;ll find the 12-digit UTR / UPI reference in your payment app&apos;s
          transaction details or SMS. Submitting it does not mark the order paid — our team
          verifies it first.
        </p>
      )}

      {awaiting ? (
        <p className="pay-ref-status" role="status">
          <ShieldCheck size={16} aria-hidden="true" />
          Reference received — verification is pending. You can correct the reference above if
          you made a typo.
        </p>
      ) : null}

      <p className="pay-ref-help">
        Paid but the app didn&apos;t show a reference?{" "}
        <a href={`/support?order=${encodeURIComponent(orderId)}`}>
          Contact support with your order details
        </a>
        .
      </p>
    </form>
  );
}
