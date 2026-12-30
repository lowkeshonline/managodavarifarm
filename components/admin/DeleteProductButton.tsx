"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2 } from "lucide-react";
import { deleteProductAction } from "@/app/admin/actions";
import type { AdminActionState } from "@/lib/admin-action-types";
import { cn } from "@/lib/format";

interface DeleteProductButtonProps {
  productId: string;
  productLabel: string;
}

export function DeleteProductButton({ productId, productLabel }: DeleteProductButtonProps) {
  const [state, formAction, pending] = useActionState<AdminActionState | null, FormData>(
    deleteProductAction,
    null,
  );
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form
      action={formAction}
      className="admin-delete-product"
      onSubmit={(event) => {
        if (!window.confirm(`Delete "${productLabel}"? This cannot be undone.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="productId" value={productId} />
      {state && !state.ok ? (
        <p className="admin-alert admin-alert-error" role="status">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        className={cn("admin-btn admin-btn-outline-danger admin-btn-sm")}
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
  );
}
