"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Send } from "lucide-react";
import { cn } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import { formatMessage } from "@/lib/i18n/config";
import { translateServerError } from "@/lib/i18n/dynamic";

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
  const { t, locale } = useI18n();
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
    if (name.trim().length < 2) nextErrors.name = t.support.form.errors.name;
    if (!/^[6-9]\d{9}$/.test(phone)) {
      nextErrors.phone = t.support.form.errors.phone;
    }
    if (!subject) nextErrors.subject = t.support.form.errors.subject;
    if (message.trim().length < 10) {
      nextErrors.message = t.support.form.errors.message;
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError(t.support.form.errors.form);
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
        setFormError(
          data.error
            ? translateServerError(data.error, locale)
            : t.support.form.errors.sendFallback,
        );
        setSubmitting(false);
        return;
      }
      setSent(true);
      setSubmitting(false);
    } catch {
      setFormError(t.support.form.errors.network);
      setSubmitting(false);
    }
  }

  if (sent) {
    const firstName = name.trim().split(" ")[0] || t.support.form.success.friendFallback;
    return (
      <div className="support-success" role="status" aria-live="polite">
        <span className="support-success-icon" aria-hidden="true">
          <CheckCircle2 size={30} />
        </span>
        <h3>{t.support.form.success.title}</h3>
        <p>{formatMessage(t.support.form.success.text, { name: firstName })}</p>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            setSent(false);
            setSubject(defaultSubject ?? "");
            setMessage("");
          }}
        >
          {t.support.form.success.sendAnother}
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
            {t.support.form.nameLabel} <span className="req">*</span>
          </label>
          <input
            id="support-name"
            name="name"
            type="text"
            className={cn("input", errors.name && "has-error")}
            placeholder={t.support.form.namePlaceholder}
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
            {t.support.form.phoneLabel} <span className="req">*</span>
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
              placeholder={t.support.form.phonePlaceholder}
              autoComplete="tel-national"
              maxLength={10}
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
                clearError("phone");
              }}
              aria-label={t.support.form.phoneAria}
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
            {t.support.form.subjectLabel} <span className="req">*</span>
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
              {t.support.form.subjectPlaceholder}
            </option>
            {t.support.subjectOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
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
            {t.support.form.messageLabel} <span className="req">*</span>
          </label>
          <textarea
            id="support-message"
            name="message"
            className={cn("input textarea", errors.message && "has-error")}
            rows={5}
            placeholder={t.support.form.messagePlaceholder}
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
              {formatMessage(t.support.form.charactersCount, { count: message.length })}
            </p>
          )}
        </div>
      </div>

      {/* Honeypot: hidden from people, visible to bots. */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor="support-website">{t.support.form.honeypotLabel}</label>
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
            {t.support.form.sending}
          </>
        ) : (
          <>
            <Send size={17} aria-hidden="true" />
            {t.support.form.submit}
          </>
        )}
      </button>
      <p className="summary-note">
        {t.support.form.note} <ArrowRight size={14} aria-hidden="true" />
      </p>
    </form>
  );
}
