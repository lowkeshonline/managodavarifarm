import { Heart, Leaf, MapPin, ShieldCheck } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { cn } from "@/lib/format";

const TRUST_ICONS = [Leaf, ShieldCheck, MapPin, Heart] as const;

export async function TrustStrip({ className }: { className?: string }) {
  const { t } = await getI18n();
  return (
    <ul className={cn("trust-strip", className)} aria-label={t.home.trust.aria}>
      {t.home.trust.items.map((label, index) => {
        const Icon = TRUST_ICONS[index] ?? Leaf;
        return (
          <li key={label} className="trust-item">
            <span className="trust-icon" aria-hidden="true">
              <Icon size={21} strokeWidth={2.1} />
            </span>
            <span className="trust-label">{label}</span>
          </li>
        );
      })}
    </ul>
  );
}
