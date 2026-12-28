import { Heart, Leaf, MapPin, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/format";

const TRUST_ITEMS = [
  { label: "100% Natural", Icon: Leaf },
  { label: "Farm Fresh", Icon: ShieldCheck },
  { label: "Fresh Local Delivery", Icon: MapPin },
  { label: "Healthy Choice", Icon: Heart },
] as const;

export function TrustStrip({ className }: { className?: string }) {
  return (
    <ul className={cn("trust-strip", className)} aria-label="Why families trust Mana Godavari Farm">
      {TRUST_ITEMS.map(({ label, Icon }) => (
        <li key={label} className="trust-item">
          <span className="trust-icon" aria-hidden="true">
            <Icon size={21} strokeWidth={2.1} />
          </span>
          <span className="trust-label">{label}</span>
        </li>
      ))}
    </ul>
  );
}
