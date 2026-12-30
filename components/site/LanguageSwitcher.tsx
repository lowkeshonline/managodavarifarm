"use client";

import { useRouter } from "next/navigation";
import { cn } from "@/lib/format";
import { setLocaleCookie, type Locale } from "@/lib/i18n/config";

const OPTIONS: ReadonlyArray<{ value: Locale; label: string; ariaLabel: string }> = [
  { value: "en", label: "EN", ariaLabel: "English" },
  { value: "te", label: "తె", ariaLabel: "Telugu" },
];

interface LanguageSwitcherProps {
  locale: Locale;
  onChange?: (locale: Locale) => void;
  className?: string;
}

export function LanguageSwitcher({
  locale,
  onChange,
  className,
}: LanguageSwitcherProps) {
  const router = useRouter();

  const selectLocale = (next: Locale) => {
    if (next === locale) return;
    if (onChange) {
      onChange(next);
      return;
    }
    setLocaleCookie(next);
    router.refresh();
  };

  const buttons = OPTIONS.map((option) => {
    const active = option.value === locale;
    return (
      <button
        key={option.value}
        type="button"
        className={cn("lang-switcher-btn", active && "is-active")}
        aria-pressed={active}
        aria-label={option.ariaLabel}
        lang={option.value}
        onClick={() => selectLocale(option.value)}
      >
        {option.label}
      </button>
    );
  });

  return (
    <div
      className={cn("lang-switcher", className)}
      role="group"
      aria-label="Language / భాష"
    >
      {buttons}
    </div>
  );
}
