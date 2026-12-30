"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2 } from "lucide-react";
import { deleteProductAction } from "@/app/admin/actions";
import type { AdminActionState } from "@/lib/admin-action-types";

interface DeleteProductButtonProps {
  productId: string;
  productLabel: string;
}

export function DeleteProductButton({ productId, productLabel }: DeleteProductButtonProps) {
  const [state, formAction, pending] = useActionState<AdminActionState | null, FormData>(
    deleteProductAction,
    null,
  );
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, pending]);

  return (
    <div className="admin-delete-product">
      <button
        type="button"
        className="admin-btn admin-btn-outline-danger admin-btn-sm"
        disabled={pending}
        onClick={() => setOpen(true)}
      >
        <Trash2 size={15} aria-hidden="true" />
        Delete product
      </button>

      {state && !state.ok && !open ? (
        <p className="admin-alert admin-alert-error" role="status">
          {state.message}
        </p>
      ) : null}

      {open && !state?.ok ? (
        <div
          className="admin-confirm-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !pending) setOpen(false);
          }}
        >
          <div
            className="admin-confirm-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
          >
            <span className="admin-confirm-icon" aria-hidden="true">
              <Trash2 size={20} />
            </span>
            <h2 id="delete-product-title">Delete this product?</h2>
            <p>
              <strong>{productLabel}</strong> will be removed from the storefront and admin
              catalog. Existing orders keep their saved item details. This cannot be undone.
            </p>
            {state && !state.ok ? (
              <p className="admin-alert admin-alert-error" role="alert">
                {state.message}
              </p>
            ) : null}
            <form action={formAction} className="admin-confirm-actions">
              <input type="hidden" name="productId" value={productId} />
              <button
                type="button"
                className="admin-btn admin-btn-outline admin-btn-sm"
                disabled={pending}
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="admin-btn admin-btn-outline-danger admin-btn-sm"
                disabled={pending}
              >
                {pending ? (
                  <LoaderCircle size={15} className="spin" aria-hidden="true" />
                ) : (
                  <Trash2 size={15} aria-hidden="true" />
                )}
                {pending ? "Deleting…" : "Delete product"}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
