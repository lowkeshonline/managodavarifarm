"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Globe, X } from "lucide-react";
import { setLocaleCookie, type Locale } from "@/lib/i18n/config";

interface LanguagePromptProps {
  openInitially: boolean;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function LanguagePrompt({ openInitially }: LanguagePromptProps) {
  const router = useRouter();
  const [open, setOpen] = useState(openInitially);
  const [, startTransition] = useTransition();
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstOptionRef = useRef<HTMLButtonElement>(null);

  const finish = useCallback(
    (locale: Locale) => {
      setLocaleCookie(locale);
      setOpen(false);
      startTransition(() => {
        router.refresh();
      });
    },
    [router, startTransition],
  );

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTarget = firstOptionRef.current ?? dialogRef.current;
    focusTarget?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        finish("en");
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey) {
        if (document.activeElement === first || document.activeElement === dialogRef.current) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, finish]);

  if (!open) return null;

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      finish("en");
    }
  };

  return (
    <div className="lang-modal-backdrop" onMouseDown={handleBackdropClick} role="presentation">
      <div
        ref={dialogRef}
        className="lang-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lang-modal-title lang-modal-title-te"
        aria-describedby="lang-modal-subtitle"
        tabIndex={-1}
      >
        <button
          type="button"
          className="lang-modal-close"
          aria-label="Close language prompt"
          onClick={() => finish("en")}
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="lang-modal-icon" aria-hidden="true">
          <Globe size={22} />
        </div>
        <p className="lang-modal-brand">Mana Godavari Farm</p>

        <h2 id="lang-modal-title" className="lang-modal-title">
          Choose your language
        </h2>
        <p id="lang-modal-title-te" className="lang-modal-title-te" lang="te">
          మీ భాషను ఎంచుకోండి
        </p>

        <p id="lang-modal-subtitle" className="lang-modal-subtitle">
          Continue in the language you prefer.{" "}
          <span lang="te">మీకు నచ్చిన భాషలో కొనసాగండి.</span>
        </p>

        <div className="lang-modal-options">
          <button
            ref={firstOptionRef}
            type="button"
            className="lang-option"
            onClick={() => finish("en")}
          >
            <span className="lang-option-title" lang="en">
              English
            </span>
            <span className="lang-option-sub">Continue in English</span>
          </button>

          <button type="button" className="lang-option" onClick={() => finish("te")}>
            <span className="lang-option-title" lang="te">
              తెలుగు
            </span>
            <span className="lang-option-sub" lang="te">
              తెలుగులో కొనసాగండి
            </span>
          </button>
        </div>

        <p className="lang-modal-note">
          <span>You can change this anytime from the menu.</span>
          <span lang="te">మెనూ నుండి ఎప్పుడైనా మార్చుకోవచ్చు.</span>
        </p>
      </div>
    </div>
  );
}
