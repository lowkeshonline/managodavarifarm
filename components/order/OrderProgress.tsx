import { Check, XCircle } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import type { OrderStatus } from "@/lib/types";

const PROGRESS_KEYS: Array<{ key: OrderStatus; index: number }> = [
  { key: "pending", index: 0 },
  { key: "confirmed", index: 1 },
  { key: "preparing", index: 2 },
  { key: "out_for_delivery", index: 3 },
  { key: "delivered", index: 4 },
];

const STEP_INDEX: Record<Exclude<OrderStatus, "cancelled">, number> = {
  pending: 0,
  confirmed: 1,
  preparing: 2,
  out_for_delivery: 3,
  delivered: 4,
};

export function OrderProgress({
  status,
  locale = "en",
}: {
  status: OrderStatus;
  locale?: Locale;
}) {
  const t = getMessages(locale);

  if (status === "cancelled") {
    return (
      <div className="order-progress-cancelled" role="status">
        <XCircle size={19} aria-hidden="true" />
        <div>
          <strong>{t.order.progress.cancelledTitle}</strong>
          <span>{t.order.progress.cancelledText}</span>
        </div>
      </div>
    );
  }

  const currentIndex = STEP_INDEX[status];

  return (
    <ol className="order-progress" aria-label={t.order.progress.aria}>
      {PROGRESS_KEYS.map((item) => {
        const step = t.order.progress.steps[item.index];
        const isDone = item.index < currentIndex;
        const isCurrent = item.index === currentIndex;
        return (
          <li
            key={item.key}
            className={`order-progress-step${isDone ? " is-done" : ""}${
              isCurrent ? " is-current" : ""
            }`}
            aria-current={isCurrent ? "step" : undefined}
          >
            <span className="order-progress-dot" aria-hidden="true">
              {isDone ? <Check size={13} strokeWidth={3} /> : item.index + 1}
            </span>
            <div className="order-progress-copy">
              <strong>{step.label}</strong>
              <span>{isDone ? t.order.progress.completed : step.hint}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
