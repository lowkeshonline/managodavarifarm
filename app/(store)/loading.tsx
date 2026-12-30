"use client";

import { useI18n } from "@/lib/i18n/client";

export default function StoreLoading() {
  const { t } = useI18n();
  return (
    <div className="page-shell">
      <div className="container">
        <div className="cart-loading" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          {t.common.loading}
        </div>
      </div>
    </div>
  );
}
