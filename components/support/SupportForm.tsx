"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Send } from "lucide-react";
import { cn } from "@/lib/format";

const SUBJECT_OPTIONS = [
  "Payment or UTR issue",
  "Order or delivery question",
  "Change or cancel my order",
  "Bulk or festival order",
  "Product feedback",
  "Something else",
] as const;

interface SupportFormProps {
  defaultSubject?: string;
  defaultMessage?: string;
}

interface FormErrors {
  name?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

export function SupportForm({ defaultSubject, defaultMessage }: SupportFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState(defaultSubject ?? "");
  const [message, setMessage] = useState(defaultMessage ?? "");
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  function clearError(key: keyof FormErrors) {
    setErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    const nextErrors: FormErrors = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your name.";
    if (!/^[6-9]\d{9}$/.test(phone)) {
      nextErrors.phone = "Enter a valid 10-digit Indian mobile number.";
    }
    if (!subject) nextErrors.subject = "Choose a subject.";
    if (message.trim().length < 10) {
      nextErrors.message = "Tell us a little more so we can help (at least 10 characters).";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError("Please check the highlighted details and try again.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone,
          subject,
          message: message.trim(),
          website,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setFormError(data.error ?? "We couldn't send your message right now. Please try again.");
        setSubmitting(false);
        return;
      }
      setSent(true);
      setSubmitting(false);
    } catch {
      setFormError("Network error. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="support-success" role="status" aria-live="polite">
        <span className="support-success-icon" aria-hidden="true">
          <CheckCircle2 size={30} />
        </span>
        <h3>Message sent!</h3>
        <p>
          Thanks for reaching out, {name.trim().split(" ")[0] || "friend"}. Our team usually
          replies within a few hours during delivery hours. For urgent payment or delivery
          issues, please call us directly.
        </p>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            setSent(false);
            setSubject(defaultSubject ?? "");
            setMessage("");
          }}
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form className="support-form" onSubmit={handleSubmit} noValidate>
      {formError ? (
        <div className="notice notice-error" role="alert">
          {formError}
        </div>
      ) : null}

      <div className="form-grid">
        <div className="form-field" data-field="name">
          <label htmlFor="support-name" className="form-label">
            Your Name <span className="req">*</span>
          </label>
          <input
            id="support-name"
            name="name"
            type="text"
            className={cn("input", errors.name && "has-error")}
            placeholder="Enter your full name"
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearError("name");
            }}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "support-name-error" : undefined}
            required
          />
          {errors.name ? (
            <p className="field-error" id="support-name-error" role="alert">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="form-field" data-field="phone">
          <label htmlFor="support-phone" className="form-label">
            Mobile Number <span className="req">*</span>
          </label>
          <div className={cn("phone-input", errors.phone && "has-error")}>
            <span className="phone-prefix" aria-hidden="true">
              +91
            </span>
            <input
              id="support-phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              placeholder="10-digit mobile number"
              autoComplete="tel-national"
              maxLength={10}
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
                clearError("phone");
              }}
              aria-label="Mobile number (10 digits)"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "support-phone-error" : undefined}
              required
            />
          </div>
          {errors.phone ? (
            <p className="field-error" id="support-phone-error" role="alert">
              {errors.phone}
            </p>
          ) : null}
        </div>

        <div className="form-field form-field-full" data-field="subject">
          <label htmlFor="support-subject" className="form-label">
            Subject <span className="req">*</span>
          </label>
          <select
            id="support-subject"
            name="subject"
            className={cn("input select", errors.subject && "has-error")}
            value={subject}
            onChange={(event) => {
              setSubject(event.target.value);
              clearError("subject");
            }}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? "support-subject-error" : undefined}
            required
          >
            <option value="" disabled>
              Choose a subject
            </option>
            {SUBJECT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {errors.subject ? (
            <p className="field-error" id="support-subject-error" role="alert">
              {errors.subject}
            </p>
          ) : null}
        </div>

        <div className="form-field form-field-full" data-field="message">
          <label htmlFor="support-message" className="form-label">
            How can we help? <span className="req">*</span>
          </label>
          <textarea
            id="support-message"
            name="message"
            className={cn("input textarea", errors.message && "has-error")}
            rows={5}
            placeholder="Share your order number, UTR number or question so we can help quickly."
            maxLength={1000}
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              clearError("message");
            }}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? "support-message-error" : "support-message-help"
            }
            required
          />
          {errors.message ? (
            <p className="field-error" id="support-message-error" role="alert">
              {errors.message}
            </p>
          ) : (
            <p className="field-help" id="support-message-help">
              {message.length}/1000 characters
            </p>
          )}
        </div>
      </div>

      {/* Honeypot: hidden from people, visible to bots. */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="support-website">Website</label>
        <input
          id="support-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
        {submitting ? (
          <>
            <span className="spinner spinner-light" aria-hidden="true" />
            Sending…
          </>
        ) : (
          <>
            <Send size={17} aria-hidden="true" />
            Send Message
          </>
        )}
      </button>
      <p className="summary-note">
        We&apos;ll only use your number to respond to this message. For order-specific queries,
        include your order number. <ArrowRight size={14} aria-hidden="true" /> It&apos;s on
        your order confirmation page.
      </p>
    </form>
  );
}
