import { formatMessage, type Locale } from "./config";
import { en } from "./en";
import { te } from "./te";

const PRODUCT_NAMES_TE: Record<string, string> = {
  "Regular Eggs": "రెగ్యులర్ గుడ్లు",
  "Farm Pack": "ఫార్మ్ ప్యాక్",
};

const PRODUCT_SLUG_NAMES_TE: Record<string, string> = {
  "regular-eggs-6": "రెగ్యులర్ గుడ్లు",
  "regular-eggs-12": "రెగ్యులర్ గుడ్లు",
  "farm-pack-30": "ఫార్మ్ ప్యాక్",
};

const PRODUCT_DESCRIPTIONS_TE: Record<string, string> = {
  "Six farm-fresh country eggs, collected every morning — just right for a small family breakfast.":
    "ప్రతి ఉదయం సేకరించిన ఆరు ఫార్మ్-ఫ్రెష్ నాటుకోడి గుడ్లు — చిన్న కుటుంబ ఉదయం టిఫిన్‌కు సరిగ్గా సరిపోతాయి.",
  "A dozen wholesome, protein-rich country eggs from our farm — our most-loved family pack.":
    "మా ఫార్మ్ నుండి పన్నెండు ఆరోగ్యకరమైన, ప్రోటీన్ నిండిన నాటుకోడి గుడ్లు — మా అందరికీ ఇష్టమైన ఫ్యామిలీ ప్యాక్.",
  "Thirty fresh eggs in a sturdy farm pack — great for big families, weekend baking and sharing.":
    "గట్టి ఫార్మ్ ప్యాక్‌లో ముప్పై తాజా గుడ్లు — పెద్ద కుటుంబాలకు, వారాంతపు బేకింగ్‌కు మరియు పంచుకోవడానికి చాలా మంచివి.",
};

const PRODUCT_BADGES_TE: Record<string, string> = {
  "Everyday essential": "రోజువారీ అవసరం",
  "Most popular": "అత్యధికంగా ఇష్టపడేది",
  "Best value": "ఉత్తమ విలువ",
};

const HUB_NAMES_TE: Record<string, string> = {
  Rajahmundry: "రాజమండ్రి",
  Kakinada: "కాకినాడ",
  "Hyderabad (KPHB)": "హైదరాబాద్ (KPHB)",
  Hyderabad: "హైదరాబాద్",
};

const TAGLINES_TE: Record<string, string> = {
  "Fresh & Healthy Country Eggs": "తాజా & ఆరోగ్యకరమైన నాటుకోడి గుడ్లు",
};

const DELIVERY_AREAS_TE: Record<string, string> = {
  "Rajahmundry, Kakinada and selected areas in Hyderabad":
    "రాజమండ్రి, కాకినాడ మరియు హైదరాబాద్‌లోని కొన్ని ప్రాంతాలు",
};

const DELIVERY_ESTIMATES_TE: Record<string, string> = {
  "We collect all orders first, then source fresh stock and deliver as it arrives.":
    "మేము ముందుగా అన్ని ఆర్డర్లు తీసుకుంటాము, ఆ తర్వాత తాజా స్టాక్ సేకరించి అది అందిన వెంటనే డెలివరీ చేస్తాము.",
};

const ADDRESSES_TE: Record<string, string> = {
  Kakinada: "కాకినాడ",
  Rajahmundry: "రాజమండ్రి",
  Hyderabad: "హైదరాబాద్",
};

export function translateProductName(name: string, slug: string, locale: Locale): string {
  if (locale !== "te") return name;
  if (PRODUCT_NAMES_TE[name]) return PRODUCT_NAMES_TE[name];
  if (!name && PRODUCT_SLUG_NAMES_TE[slug]) return PRODUCT_SLUG_NAMES_TE[slug];
  return name;
}

export function translateProductDescription(
  description: string,
  slug: string,
  locale: Locale,
): string {
  if (locale !== "te") return description;
  void slug;
  return PRODUCT_DESCRIPTIONS_TE[description] ?? description;
}

export function translateProductBadge(badge: string, locale: Locale): string {
  if (locale !== "te") return badge;
  return PRODUCT_BADGES_TE[badge] ?? badge;
}

export function translateHubName(name: string, locale: Locale): string {
  if (locale !== "te") return name;
  return HUB_NAMES_TE[name] ?? name;
}

export function translateSettingTagline(tagline: string, locale: Locale): string {
  if (locale !== "te") return tagline;
  return TAGLINES_TE[tagline] ?? tagline;
}

export function translateDeliveryAreas(deliveryAreas: string, locale: Locale): string {
  if (locale !== "te") return deliveryAreas;
  return DELIVERY_AREAS_TE[deliveryAreas] ?? deliveryAreas;
}

export function translateDeliveryEstimate(deliveryEstimate: string, locale: Locale): string {
  if (locale !== "te") return deliveryEstimate;
  return DELIVERY_ESTIMATES_TE[deliveryEstimate] ?? deliveryEstimate;
}

export function translateAddress(address: string, locale: Locale): string {
  if (locale !== "te") return address;
  return ADDRESSES_TE[address] ?? address;
}

function buildErrorMap(): Map<string, string> {
  const map = new Map<string, string>();

  function visit(enValue: unknown, teValue: unknown): void {
    if (typeof enValue === "string" && typeof teValue === "string") {
      if (enValue && enValue !== teValue) {
        map.set(enValue, teValue);
      }
      return;
    }
    if (Array.isArray(enValue) && Array.isArray(teValue)) {
      const length = Math.min(enValue.length, teValue.length);
      for (let index = 0; index < length; index += 1) {
        visit(enValue[index], teValue[index]);
      }
      return;
    }
    if (
      enValue &&
      teValue &&
      typeof enValue === "object" &&
      typeof teValue === "object"
    ) {
      for (const key of Object.keys(enValue)) {
        visit(
          (enValue as Record<string, unknown>)[key],
          (teValue as Record<string, unknown>)[key],
        );
      }
    }
  }

  visit(en.errors, te.errors);
  return map;
}

const ERROR_MAP = buildErrorMap();

const MAX_PACKS_PATTERN =
  /^You can order up to 20 packs of (.+?) \((\d+) pcs\) at a time\. Please reduce the quantity or place a second order\.$/;

export function translateServerError(message: string, locale: Locale): string {
  if (locale !== "te" || !message) return message;

  const exact = ERROR_MAP.get(message);
  if (exact) return exact;

  const maxPacksMatch = MAX_PACKS_PATTERN.exec(message);
  if (maxPacksMatch) {
    const productName = translateProductName(maxPacksMatch[1], "", locale);
    return formatMessage(te.errors.maxPacksPerProduct, {
      product: productName,
      packSize: maxPacksMatch[2],
    });
  }

  return message;
}

export function translateKnownError(message: string, locale: Locale): string {
  return translateServerError(message, locale);
}
