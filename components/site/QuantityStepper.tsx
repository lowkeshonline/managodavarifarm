"use client";

import { Minus, Plus } from "lucide-react";
import { formatMessage } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/format";

interface QuantityStepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  label: string;
  disabled?: boolean;
  className?: string;
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 20,
  label,
  disabled = false,
  className,
}: QuantityStepperProps) {
  const { t } = useI18n();
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;

  return (
    <div
      className={cn("qty-stepper", disabled && "is-disabled", className)}
      role="group"
      aria-label={formatMessage(t.product.quantityAria, { label })}
    >
      <button
        type="button"
        className="qty-btn"
        onClick={() => onChange(value - 1)}
        disabled={!canDecrease}
        aria-label={
          value === 1 && min === 0
            ? formatMessage(t.product.removeFromCartAria, { label })
            : formatMessage(t.product.decreaseAria, { label })
        }
      >
        <Minus size={15} aria-hidden="true" />
      </button>
      <span className="qty-value" aria-live="polite" aria-atomic="true">
        {value}
      </span>
      <button
        type="button"
        className="qty-btn"
        onClick={() => onChange(value + 1)}
        disabled={!canIncrease}
        aria-label={formatMessage(t.product.increaseAria, { label })}
      >
        <Plus size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
