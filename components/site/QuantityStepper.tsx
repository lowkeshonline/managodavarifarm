"use client";

import { Minus, Plus } from "lucide-react";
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
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;

  return (
    <div
      className={cn("qty-stepper", disabled && "is-disabled", className)}
      role="group"
      aria-label={`${label} quantity`}
    >
      <button
        type="button"
        className="qty-btn"
        onClick={() => onChange(value - 1)}
        disabled={!canDecrease}
        aria-label={
          value === 1 && min === 0
            ? `Remove ${label} from cart`
            : `Decrease quantity of ${label}`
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
        aria-label={`Increase quantity of ${label}`}
      >
        <Plus size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
