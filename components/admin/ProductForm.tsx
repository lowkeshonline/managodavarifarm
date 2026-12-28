"use client";

import { useActionState, useEffect, useRef } from "react";
import { LoaderCircle, Plus, Save } from "lucide-react";
import { saveProductAction } from "@/app/admin/actions";
import type { AdminActionState } from "@/lib/admin-action-types";
import { cn, paiseToRupees } from "@/lib/format";
import type { Product } from "@/lib/types";

interface ProductFormProps {
  product?: Product;
}

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  hint?: string;
  children: React.ReactNode;
}

function Field({ id, label, error, optional, hint, children }: FieldProps) {
  return (
    <div className="admin-field">
      <label htmlFor={id} className="admin-label">
        {label}{" "}
        {optional ? <span className="admin-optional">(optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p className="admin-field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="admin-hint">{hint}</p>
      ) : null}
    </div>
  );
}

export function ProductForm({ product }: ProductFormProps) {
  const [state, formAction, pending] = useActionState<AdminActionState | null, FormData>(
    saveProductAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const isNew = !product;

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.closest("details")?.removeAttribute("open");
    }
  }, [state]);

  const errors = state?.fieldErrors ?? {};
  const v = state?.values;
  const idBase = product?.id ?? "new-product";
  const effectiveId = product?.id ?? state?.createdId ?? "";

  return (
    <form ref={formRef} action={formAction} className="admin-product-form" noValidate>
      <input type="hidden" name="productId" value={effectiveId} />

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

      <div className="admin-form-grid">
        <Field id={`${idBase}-name`} label="Product name" error={errors.name}>
          <input
            id={`${idBase}-name`}
            name="name"
            type="text"
            className={cn("admin-input", errors.name && "has-error")}
            defaultValue={v?.name ?? product?.name ?? ""}
            placeholder="e.g. Regular Eggs"
            maxLength={60}
            required
            disabled={pending}
          />
        </Field>

        <Field id={`${idBase}-packSize`} label="Pack size (number of eggs)" error={errors.packSize}>
          <input
            id={`${idBase}-packSize`}
            name="packSize"
            type="number"
            inputMode="numeric"
            min={1}
            max={200}
            step={1}
            className={cn("admin-input", errors.packSize && "has-error")}
            defaultValue={v?.packSize ?? product?.packSize ?? 12}
            required
            disabled={pending}
          />
        </Field>

        <Field
          id={`${idBase}-priceRupees`}
          label="Price (₹ per pack)"
          error={errors.priceRupees}
          hint="Enter in rupees, e.g. 110 or 99.50."
        >
          <input
            id={`${idBase}-priceRupees`}
            name="priceRupees"
            type="number"
            inputMode="decimal"
            min={1}
            max={100000}
            step="0.01"
            className={cn("admin-input", errors.priceRupees && "has-error")}
            defaultValue={
              v?.priceRupees ?? (product ? String(paiseToRupees(product.pricePaise)) : "")
            }
            placeholder="e.g. 110"
            required
            disabled={pending}
          />
        </Field>

        <Field
          id={`${idBase}-sortOrder`}
          label="Display order"
          error={errors.sortOrder}
          hint="Lower numbers appear first."
        >
          <input
            id={`${idBase}-sortOrder`}
            name="sortOrder"
            type="number"
            inputMode="numeric"
            min={0}
            max={999}
            step={1}
            className={cn("admin-input", errors.sortOrder && "has-error")}
            defaultValue={v?.sortOrder ?? product?.sortOrder ?? 10}
            required
            disabled={pending}
          />
        </Field>

        <div className="admin-field admin-field-full">
          <Field id={`${idBase}-description`} label="Description" error={errors.description}>
            <textarea
              id={`${idBase}-description`}
              name="description"
              className={cn("admin-input admin-textarea", errors.description && "has-error")}
              defaultValue={v?.description ?? product?.description ?? ""}
              rows={3}
              maxLength={300}
              placeholder="A short, friendly description shown on the product card."
              required
              disabled={pending}
            />
          </Field>
        </div>

        <div className="admin-field admin-field-full">
          <Field
            id={`${idBase}-imageUrl`}
            label="Image path or URL"
            error={errors.imageUrl}
            hint="Use a local path like /images/product-12.jpg or an https:// image URL."
          >
            <input
              id={`${idBase}-imageUrl`}
              name="imageUrl"
              type="text"
              className={cn("admin-input", errors.imageUrl && "has-error")}
              defaultValue={v?.imageUrl ?? product?.imageUrl ?? "/images/product-12.jpg"}
              placeholder="/images/product-12.jpg"
              maxLength={500}
              required
              disabled={pending}
            />
          </Field>
        </div>

        <Field
          id={`${idBase}-badge`}
          label="Badge"
          optional
          error={errors.badge}
          hint="Short label such as “Most popular”. Leave empty for no badge."
        >
          <input
            id={`${idBase}-badge`}
            name="badge"
            type="text"
            className={cn("admin-input", errors.badge && "has-error")}
            defaultValue={v?.badge ?? product?.badge ?? ""}
            placeholder="e.g. Most popular"
            maxLength={30}
            disabled={pending}
          />
        </Field>

        <div className="admin-field">
          <span className="admin-label">Availability</span>
          <label className="admin-check" htmlFor={`${idBase}-isActive`}>
            <input
              id={`${idBase}-isActive`}
              name="isActive"
              type="checkbox"
              defaultChecked={v ? v.isActive === "on" : (product?.isActive ?? true)}
              disabled={pending}
            />
            <span>
              <strong>Available to order</strong>
              <span className="admin-hint">
                Uncheck to hide this pack from customers (sold out).
              </span>
            </span>
          </label>
        </div>
      </div>

      <div className="admin-form-actions">
        <button
          type="submit"
          className={cn("admin-btn", isNew && !effectiveId ? "admin-btn-primary" : "admin-btn-dark")}
          disabled={pending}
        >
          {pending ? (
            <LoaderCircle size={16} className="spin" aria-hidden="true" />
          ) : isNew && !effectiveId ? (
            <Plus size={16} aria-hidden="true" />
          ) : (
            <Save size={16} aria-hidden="true" />
          )}
          {pending
            ? "Saving…"
            : isNew
              ? effectiveId
                ? "Save changes"
                : "Add product"
              : "Save changes"}
        </button>
        {isNew && effectiveId ? (
          <span className="admin-hint">
            Product added — edits below now update this product.
          </span>
        ) : null}
      </div>
    </form>
  );
}
