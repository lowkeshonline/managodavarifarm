"use client";

import { Plus } from "lucide-react";

interface AddProductButtonProps {
  label: string;
}

export function AddProductButton({ label }: AddProductButtonProps) {
  return (
    <a
      href="#add-product"
      className="admin-btn admin-btn-primary"
      onClick={() => {
        const panel = document.getElementById("add-product");
        if (panel instanceof HTMLDetailsElement) panel.open = true;
      }}
    >
      <Plus size={16} aria-hidden="true" />
      {label}
    </a>
  );
}
