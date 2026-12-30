"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  CheckCircle2,
  Egg,
  LoaderCircle,
  MapPin,
  MapPinOff,
  MapPinned,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  Truck,
} from "lucide-react";
import {
  availableCartLines,
  cartItemCount,
  cartSubtotalPaise,
  resolveCartLines,
} from "@/lib/cart-pricing";
import {
  prepareCartClear,
  useCartLines,
  useCartReady,
} from "@/lib/cart-store";
import {
  activeDeliveryZones,
  DELIVERY_CHECK_UNAVAILABLE_MESSAGE,
  formatDistanceKm,
  resolveDeliveryZones,
  type DeliveryCheckResult,
} from "@/lib/delivery-zones";
import { cn, formatINR, normalizePhone } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import { formatMessage } from "@/lib/i18n/config";
import {
  translateDeliveryEstimate,
  translateHubName,
  translateProductName,
  translateServerError,
} from "@/lib/i18n/dynamic";
import type { Messages } from "@/lib/i18n/en";
import type { Locale } from "@/lib/i18n/config";
import type { DeliveryZone, Product, StoreSettings } from "@/lib/types";
import {
  createOrderSchema,
  fieldErrors,
} from "@/lib/validation";

function MapLoadingPlaceholder() {
  const { t } = useI18n();
  return (
    <div className="map-placeholder" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {t.common.loadingMap}
    </div>
  );
}

const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <MapLoadingPlaceholder />,
});

interface CheckoutViewProps {
  products: Product[];
  settings: StoreSettings;
  googleMapsApiKey: string;
}

function removeKey(
  errors: Record<string, string>,
  key: string,
): Record<string, string> {
  if (!(key in errors)) return errors;
  const next = { ...errors };
  delete next[key];
  return next;
}

type DeliveryStatus = "idle" | "pending" | "checking" | "available" | "unavailable" | "error";

function isValidDeliveryResponse(value: unknown): value is DeliveryCheckResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<DeliveryCheckResult>;
  if (typeof result.deliverable !== "boolean" || !Array.isArray(result.evaluations)) {
    return false;
  }
  if (result.deliverable && (!result.matchedZone || typeof result.matchedZone.id !== "string")) {
    return false;
  }
  return true;
}

function gateNoteFor(
  status: DeliveryStatus,
  error: string | null,
  hubConfirmed: boolean,
  t: Messages,
  locale: Locale,
): string {
  if (status === "idle") {
    return hubConfirmed ? t.checkout.gate.hubConfirmed : t.checkout.gate.idle;
  }
  if (status === "pending") {
    return t.checkout.gate.pending;
  }
  if (status === "checking") return t.checkout.gate.checking;
  if (status === "error") {
    return translateServerError(
      error ?? DELIVERY_CHECK_UNAVAILABLE_MESSAGE,
      locale,
    );
  }
  if (status === "unavailable") {
    return t.checkout.gate.unavailable;
  }
  return "";
}

function DeliveryStatusCard({
  status,
  check,
  error,
  hub,
  whatsappHref,
  onConfirm,
}: {
  status: DeliveryStatus;
  check: DeliveryCheckResult | null;
  error: string | null;
  hub: DeliveryZone;
  whatsappHref: string;
  onConfirm: () => void;
}) {
  const { locale, t } = useI18n();
  const ds = t.checkout.deliveryStatus;
  const hubName = translateHubName(hub.name, locale);

  if (status === "idle") {
    return (
      <div className="delivery-status is-idle" role="status">
        <span className="delivery-status-icon" aria-hidden="true">
          <MapPinned size={18} />
        </span>
        <div className="delivery-status-body">
          <strong>{ds.idleTitle}</strong>
          <p>{ds.idleText}</p>
        </div>
      </div>
    );
  }

  if (status === "checking") {
    return (
      <div className="delivery-status is-checking" role="status" aria-live="polite">
        <span className="delivery-status-icon" aria-hidden="true">
          <LoaderCircle size={19} className="spin" />
        </span>
        <div className="delivery-status-body">
          <div className="delivery-status-head">
            <strong>{ds.checkingTitle}</strong>
            <span className="delivery-status-meta">{ds.checkingMeta}</span>
          </div>
          <p>{formatMessage(ds.checkingText, { hub: hubName })}</p>
          <div className="delivery-status-actions">
            <button type="button" className="btn btn-primary btn-sm" disabled>
              <LoaderCircle size={14} className="spin" aria-hidden="true" />
              {ds.checkingButton}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="delivery-status is-error" role="alert">
        <span className="delivery-status-icon" aria-hidden="true">
          <TriangleAlert size={19} />
        </span>
        <div className="delivery-status-body">
          <div className="delivery-status-head">
            <strong>{ds.errorTitle}</strong>
            <span className="delivery-status-meta">{ds.errorMeta}</span>
          </div>
          <p>
            {translateServerError(
              error ?? DELIVERY_CHECK_UNAVAILABLE_MESSAGE,
              locale,
            )}
          </p>
          <div className="delivery-status-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={onConfirm}>
              <RefreshCw size={14} aria-hidden="true" />
              {ds.errorButton}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === "pending") {
    return (
      <div className="delivery-status is-pending" role="status">
        <span className="delivery-status-icon" aria-hidden="true">
          <MapPinned size={19} />
        </span>
        <div className="delivery-status-body">
          <div className="delivery-status-head">
            <strong>{ds.pendingTitle}</strong>
            <span className="delivery-status-meta">{ds.pendingMeta}</span>
          </div>
          <p>{formatMessage(ds.pendingText, { hub: hubName })}</p>
          <div className="delivery-status-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={onConfirm}>
              <MapPinned size={14} aria-hidden="true" />
              {ds.pendingButton}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === "available" && check?.deliverable && check.matchedZone) {
    const zone = check.matchedZone;
    const zoneName = translateHubName(zone.name, locale);
    return (
      <div className="delivery-status is-available" role="status" aria-live="polite">
        <span className="delivery-status-icon" aria-hidden="true">
          <CheckCircle2 size={19} />
        </span>
        <div className="delivery-status-body">
          <div className="delivery-status-head">
            <strong>{ds.availableTitle}</strong>
            <span className="delivery-status-meta">
              {formatMessage(ds.availableMeta, { hub: zoneName })}
            </span>
          </div>
          <p>
            {formatMessage(ds.availableText, {
              hub: zoneName,
              distance: formatDistanceKm(check.matchedDistanceKm ?? 0),
              radius: formatDistanceKm(zone.radiusKm),
            })}
          </p>
        </div>
      </div>
    );
  }

  const nearest = check?.nearestZone ?? hub;
  const nearestName = translateHubName(nearest.name, locale);
  const roadDistance = check?.nearestDistanceKm ?? check?.matchedDistanceKm ?? null;
  return (
    <div className="delivery-status is-unavailable" role="alert">
      <span className="delivery-status-icon" aria-hidden="true">
        <MapPinOff size={19} />
      </span>
      <div className="delivery-status-body">
        <div className="delivery-status-head">
          <strong>{ds.unavailableTitle}</strong>
          <span className="delivery-status-meta">
            {formatMessage(ds.unavailableMeta, { hub: nearestName })}
          </span>
        </div>
        <p>
          {roadDistance !== null
            ? formatMessage(ds.unavailableTextWithDistance, {
                distance: formatDistanceKm(roadDistance),
                hub: nearestName,
                radius: formatDistanceKm(nearest.radiusKm),
              })
            : ds.unavailableTextFallback}
        </p>
        <div className="delivery-bulk-cta">
          <div>
            <strong>{ds.bulkTitle}</strong>
            <p>{ds.bulkText}</p>
          </div>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-sm"
          >
            <MessageCircle size={15} aria-hidden="true" />
            {ds.whatsappButton}
          </a>
        </div>
      </div>
    </div>
  );
}

export function CheckoutView({
  products,
  settings,
  googleMapsApiKey,
}: CheckoutViewProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const ready = useCartReady();
  const lines = useCartLines();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [houseNo, setHouseNo] = useState("");
  const [areaAddress, setAreaAddress] = useState("");
  const [detectedAddress, setDetectedAddress] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<"idle" | "submitting" | "opening-payment">("idle");
  const submitting = submitState !== "idle";

  const [selectedHubId, setSelectedHubId] = useState<string | null>(null);
  const [hubConfirmed, setHubConfirmed] = useState(false);
  const [deliveryCheck, setDeliveryCheck] = useState<DeliveryCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const checkAbortRef = useRef<AbortController | null>(null);

  const deliveryZones = useMemo(
    () => activeDeliveryZones(resolveDeliveryZones(settings.deliveryZones)),
    [settings.deliveryZones],
  );
  const selectedHub = useMemo(
    () => deliveryZones.find((zone) => zone.id === selectedHubId) ?? null,
    [deliveryZones, selectedHubId],
  );
  const whatsappHref = useMemo(() => {
    const digits = normalizePhone(settings.phone);
    const number = digits.length === 10 ? `91${digits}` : settings.phone.replace(/\D/g, "");
    const message = encodeURIComponent(t.checkout.deliveryStatus.whatsappMessage);
    return `https://wa.me/${number}?text=${message}`;
  }, [settings.phone, t]);

  const handleSelectHub = useCallback((hubId: string) => {
    setSelectedHubId(hubId);
    setErrors((previous) => removeKey(previous, "hub"));
  }, []);

  const handleConfirmHub = useCallback(() => {
    if (!selectedHubId || !deliveryZones.some((zone) => zone.id === selectedHubId)) return;
    setHubConfirmed(true);
    setErrors((previous) => removeKey(previous, "hub"));
  }, [selectedHubId, deliveryZones]);

  const handleChangeHub = useCallback(() => {
    checkAbortRef.current?.abort();
    checkAbortRef.current = null;
    setChecking(false);
    setDeliveryCheck(null);
    setCheckError(null);
    setPin(null);
    setDetectedAddress("");
    setAreaAddress("");
    setHubConfirmed(false);
    setErrors((previous) => removeKey(removeKey(previous, "location"), "hub"));
  }, []);

  const handlePinChange = useCallback((nextLat: number, nextLng: number) => {
    // Moving the pin never calls Google Routes — it only clears the old check
    // and waits for the customer to explicitly confirm the new pin.
    checkAbortRef.current?.abort();
    checkAbortRef.current = null;
    setChecking(false);
    setDeliveryCheck(null);
    setCheckError(null);
    setPin({ lat: nextLat, lng: nextLng });
    setDetectedAddress("");
    setErrors((previous) => removeKey(previous, "location"));
  }, []);

  const handleAddressResolved = useCallback((resolvedAddress: string) => {
    setDetectedAddress(resolvedAddress);
    setAreaAddress(resolvedAddress);
    setErrors((previous) => removeKey(previous, "areaAddress"));
  }, []);

  const handleConfirmLocation = useCallback(async () => {
    if (!pin || checking || !selectedHub || !hubConfirmed) return;
    const target = pin;
    const hubId = selectedHub.id;
    checkAbortRef.current?.abort();
    const controller = new AbortController();
    checkAbortRef.current = controller;
    setChecking(true);
    setCheckError(null);
    setDeliveryCheck(null);
    setErrors((previous) => removeKey(previous, "location"));

    try {
      const response = await fetch("/api/delivery/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hubId, latitude: target.lat, longitude: target.lng }),
        signal: controller.signal,
      });
      let data: unknown = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      if (controller.signal.aborted) return;
      if (!response.ok) {
        const message =
          data &&
          typeof data === "object" &&
          typeof (data as { error?: unknown }).error === "string" &&
          (data as { error: string }).error.trim()
            ? (data as { error: string }).error
            : DELIVERY_CHECK_UNAVAILABLE_MESSAGE;
        setCheckError(message);
        return;
      }
      if (!isValidDeliveryResponse(data)) {
        setCheckError(DELIVERY_CHECK_UNAVAILABLE_MESSAGE);
        return;
      }
      setDeliveryCheck(data);
    } catch {
      if (controller.signal.aborted) return;
      setCheckError(DELIVERY_CHECK_UNAVAILABLE_MESSAGE);
    } finally {
      if (checkAbortRef.current === controller) {
        checkAbortRef.current = null;
        setChecking(false);
      }
    }
  }, [pin, checking, selectedHub, hubConfirmed]);

  useEffect(
    () => () => {
      checkAbortRef.current?.abort();
    },
    [],
  );

  const deliveryStatus: DeliveryStatus = !hubConfirmed || !pin
    ? "idle"
    : checking
      ? "checking"
      : checkError
        ? "error"
        : deliveryCheck
          ? deliveryCheck.deliverable && deliveryCheck.matchedZone
            ? "available"
            : "unavailable"
          : "pending";
  const deliveryAvailable = deliveryStatus === "available";
  const gateNote = gateNoteFor(deliveryStatus, checkError, hubConfirmed, t, locale);

  if (!ready) {
    return (
      <div className="page-shell checkout-page">
        <div className="container">
          <div className="page-heading">
            <div>
              <span className="section-kicker">{t.checkout.loading.kicker}</span>
              <h1>{t.checkout.loading.title}</h1>
              <p>{t.checkout.loading.lead}</p>
            </div>
          </div>
          <div className="cart-loading" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            {t.checkout.loading.loading}
          </div>
        </div>
      </div>
    );
  }

  const resolved = resolveCartLines(products, lines);
  const available = availableCartLines(resolved);
  const itemCount = cartItemCount(resolved);
  const subtotalPaise = cartSubtotalPaise(resolved);
  const deliveryFeePaise = available.length > 0 ? Math.max(0, settings.deliveryFeePaise) : 0;
  const totalPaise = subtotalPaise + deliveryFeePaise;

  if (available.length === 0) {
    return (
      <div className="page-shell checkout-page">
        <div className="container">
          <div className="empty-cart-card">
            <span className="empty-cart-icon" aria-hidden="true">
              <Egg size={34} />
            </span>
            <span className="section-kicker">{t.checkout.empty.kicker}</span>
            <h1>{t.checkout.empty.title}</h1>
            <p>{t.checkout.empty.text}</p>
            <Link href="/eggs" className="btn btn-primary btn-lg">
              {t.common.browseEggs}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    const houseTrimmed = houseNo.trim();
    const areaTrimmed = areaAddress.trim();

    if (!hubConfirmed || !selectedHub) {
      nextErrors.hub = t.checkout.validation.hub;
    } else if (!pin) {
      nextErrors.location = t.checkout.validation.locationMissing;
    } else if (checking) {
      nextErrors.location = t.checkout.validation.locationChecking;
    } else if (deliveryStatus === "error") {
      nextErrors.location = translateServerError(
        checkError ?? DELIVERY_CHECK_UNAVAILABLE_MESSAGE,
        locale,
      );
    } else if (deliveryStatus === "pending") {
      nextErrors.location = t.checkout.validation.locationPending;
    } else if (!deliveryAvailable) {
      nextErrors.location = t.checkout.validation.locationUnavailable;
    }
    if (houseTrimmed.length < 3) {
      nextErrors.houseNo = t.checkout.validation.house;
    }
    if (areaTrimmed.length < 4) {
      nextErrors.areaAddress = t.checkout.validation.area;
    }

    const combinedAddress = [houseTrimmed, areaTrimmed].filter(Boolean).join(", ");
    const parsed = createOrderSchema.safeParse({
      customerName: fullName,
      customerPhone: phone,
      deliveryAddress: combinedAddress,
      latitude: pin ? pin.lat : Number.NaN,
      longitude: pin ? pin.lng : Number.NaN,
      hubId: selectedHub?.id ?? "",
      items: available.map((line) => ({
        productId: line.productId,
        quantity: line.quantity,
      })),
      notes: notes.trim() || undefined,
    });

    if (!parsed.success) {
      const zodErrors = fieldErrors(parsed.error);
      delete zodErrors.latitude;
      delete zodErrors.longitude;
      delete zodErrors.hubId;
      delete zodErrors.items;
      if (zodErrors.deliveryAddress) {
        if (!nextErrors.houseNo) nextErrors.houseNo = zodErrors.deliveryAddress;
        else if (!nextErrors.areaAddress) nextErrors.areaAddress = zodErrors.deliveryAddress;
        delete zodErrors.deliveryAddress;
      }
      for (const [key, message] of Object.entries(zodErrors)) {
        if (!nextErrors[key]) nextErrors[key] = translateServerError(message, locale);
      }
    }

    if (Object.keys(nextErrors).length > 0 || !parsed.success) {
      setErrors(nextErrors);
      setFormError(t.checkout.validation.form);
      requestAnimationFrame(() => {
        const firstKey = Object.keys(nextErrors)[0];
        const field = firstKey
          ? document.querySelector<HTMLElement>(`[data-field="${firstKey}"]`)
          : null;
        field?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }

    setSubmitState("submitting");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: parsed.data.customerName,
          customerPhone: parsed.data.customerPhone,
          deliveryAddress: parsed.data.deliveryAddress,
          latitude: parsed.data.latitude,
          longitude: parsed.data.longitude,
          hubId: parsed.data.hubId,
          items: parsed.data.items,
          notes: parsed.data.notes,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        error?: string;
      };
      if (!response.ok || !data.id) {
        setFormError(
          translateServerError(
            data.error ?? t.checkout.validation.placeOrder,
            locale,
          ),
        );
        setSubmitState("idle");
        return;
      }
      prepareCartClear(data.id, lines);
      setSubmitState("opening-payment");
      router.push(`/order/${data.id}/pay`);
    } catch {
      setFormError(t.checkout.validation.network);
      setSubmitState("idle");
    }
  }

  return (
    <div className="page-shell checkout-page">
      <div className="container">
        <div className="page-heading">
          <div>
            <span className="section-kicker">{t.checkout.loading.kicker}</span>
            <h1>{t.checkout.loading.title}</h1>
            <p>{t.checkout.loading.lead}</p>
          </div>
          <Link href="/cart" className="text-link">
            {t.checkout.backToCart}
          </Link>
        </div>

        <form id="checkout-form" className="checkout-layout" onSubmit={handleSubmit} noValidate>
          <div className="checkout-main">
            {formError ? (
              <div className="notice notice-error" role="alert" id="checkout-error">
                {formError}
              </div>
            ) : null}

            {!settings.acceptingOrders ? (
              <div className="notice notice-warning" role="status">
                {t.checkout.pausedNotice}
              </div>
            ) : null}

            <section className="form-card" aria-labelledby="customer-details-heading">
              <div className="form-card-head">
                <span className="form-step" aria-hidden="true">
                  1
                </span>
                <div>
                  <h2 id="customer-details-heading">{t.checkout.customer.title}</h2>
                  <p>{t.checkout.customer.lead}</p>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-field" data-field="customerName">
                  <label htmlFor="fullName" className="form-label">
                    {t.checkout.customer.nameLabel} <span className="req">*</span>
                  </label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    className={cn("input", errors.customerName && "has-error")}
                    placeholder={t.checkout.customer.namePlaceholder}
                    autoComplete="name"
                    maxLength={80}
                    value={fullName}
                    onChange={(event) => {
                      setFullName(event.target.value);
                      setErrors((previous) => removeKey(previous, "customerName"));
                    }}
                    aria-invalid={Boolean(errors.customerName)}
                    aria-describedby={errors.customerName ? "fullName-error" : undefined}
                    required
                  />
                  {errors.customerName ? (
                    <p className="field-error" id="fullName-error" role="alert">
                      {errors.customerName}
                    </p>
                  ) : null}
                </div>

                <div className="form-field" data-field="customerPhone">
                  <label htmlFor="phone" className="form-label">
                    {t.checkout.customer.mobileLabel} <span className="req">*</span>
                  </label>
                  <div className={cn("phone-input", errors.customerPhone && "has-error")}>
                    <span className="phone-prefix" aria-hidden="true">
                      +91
                    </span>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      placeholder={t.checkout.customer.mobilePlaceholder}
                      autoComplete="tel-national"
                      maxLength={10}
                      value={phone}
                      onChange={(event) => {
                        setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
                        setErrors((previous) => removeKey(previous, "customerPhone"));
                      }}
                      aria-label={t.checkout.customer.mobileAria}
                      aria-invalid={Boolean(errors.customerPhone)}
                      aria-describedby={errors.customerPhone ? "phone-error" : "phone-help"}
                      required
                    />
                  </div>
                  {errors.customerPhone ? (
                    <p className="field-error" id="phone-error" role="alert">
                      {errors.customerPhone}
                    </p>
                  ) : (
                    <p className="field-help" id="phone-help">
                      {t.checkout.customer.mobileHelp}
                    </p>
                  )}
                </div>

                <div className="form-field form-field-full" data-field="notes">
                  <label htmlFor="notes" className="form-label">
                    {t.checkout.customer.noteLabel}{" "}
                    <span className="optional">{t.common.optional}</span>
                  </label>
                  <input
                    id="notes"
                    name="notes"
                    type="text"
                    className={cn("input", errors.notes && "has-error")}
                    placeholder={t.checkout.customer.notePlaceholder}
                    maxLength={300}
                    value={notes}
                    onChange={(event) => {
                      setNotes(event.target.value);
                      setErrors((previous) => removeKey(previous, "notes"));
                    }}
                    aria-invalid={Boolean(errors.notes)}
                    aria-describedby={errors.notes ? "notes-error" : undefined}
                  />
                  {errors.notes ? (
                    <p className="field-error" id="notes-error" role="alert">
                      {errors.notes}
                    </p>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="form-card" aria-labelledby="delivery-heading">
              <div className="form-card-head">
                <span className="form-step" aria-hidden="true">
                  2
                </span>
                <div>
                  <h2 id="delivery-heading">{t.checkout.address.title}</h2>
                  <p>{t.checkout.address.lead}</p>
                </div>
              </div>

              <div className="hub-picker" data-field="hub" role="radiogroup" aria-labelledby="hub-picker-label">
                <div className="field-label-row">
                  <span id="hub-picker-label" className="form-label">
                    {t.checkout.address.hubLabel} <span className="req">*</span>
                  </span>
                  <span className="field-hint">{t.checkout.address.hubStep}</span>
                </div>
                <p className="hub-picker-help">{t.checkout.address.hubHelp}</p>
                <div className="hub-select-wrap">
                  <MapPin size={18} className="hub-select-icon" aria-hidden="true" />
                  <select
                    id="deliveryHub"
                    name="deliveryHub"
                    className={cn("select hub-select", errors.hub && "has-error")}
                    value={selectedHubId ?? ""}
                    onChange={(event) => handleSelectHub(event.target.value)}
                    disabled={hubConfirmed}
                    aria-labelledby="hub-picker-label"
                    aria-invalid={Boolean(errors.hub)}
                    aria-describedby={errors.hub ? "hub-error" : undefined}
                  >
                    <option value="" disabled>
                      {t.checkout.address.hubPlaceholder}
                    </option>
                    {deliveryZones.map((hub) => (
                      <option key={hub.id} value={hub.id}>
                        {translateHubName(hub.name, locale)}
                      </option>
                    ))}
                  </select>
                </div>
                {!hubConfirmed ? (
                  <div className="hub-picker-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleConfirmHub}
                      disabled={!selectedHubId}
                    >
                      {t.checkout.address.hubContinue}
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                ) : selectedHub ? (
                  <div className="selected-hub-bar">
                    <span>
                      <strong>{t.checkout.address.hubSelected}</strong>{" "}
                      {translateHubName(selectedHub.name, locale)}
                    </span>
                    <button type="button" className="text-link" onClick={handleChangeHub}>
                      {t.checkout.address.hubChange}
                    </button>
                  </div>
                ) : null}
                {errors.hub ? (
                  <p className="field-error" id="hub-error" role="alert">
                    {errors.hub}
                  </p>
                ) : null}
              </div>

              {hubConfirmed && selectedHub ? (
              <div className="form-grid">
                <div
                  className="form-field form-field-full"
                  data-field="location"
                  role="group"
                  aria-labelledby="location-label"
                  aria-describedby={errors.location ? "location-error" : undefined}
                >
                  <div className="field-label-row">
                    <span id="location-label" className="form-label">
                      {t.checkout.address.locationLabel} <span className="req">*</span>
                    </span>
                    <span className="field-hint">
                      {formatMessage(t.checkout.address.locationHint, {
                        provider: googleMapsApiKey
                          ? t.map.providerGoogle
                          : t.map.providerOsm,
                        hub: translateHubName(selectedHub.name, locale),
                      })}
                    </span>
                  </div>
                  <LocationPicker
                    googleMapsApiKey={googleMapsApiKey}
                    zones={[selectedHub]}
                    lat={pin?.lat ?? null}
                    lng={pin?.lng ?? null}
                    onPinChange={handlePinChange}
                    onAddressResolved={handleAddressResolved}
                    showHubLine={
                      hubConfirmed &&
                      Boolean(pin) &&
                      (deliveryStatus === "checking" ||
                        deliveryStatus === "available" ||
                        deliveryStatus === "unavailable")
                    }
                  />
                  <DeliveryStatusCard
                    status={deliveryStatus}
                    check={deliveryCheck}
                    error={checkError}
                    hub={selectedHub}
                    whatsappHref={whatsappHref}
                    onConfirm={handleConfirmLocation}
                  />
                  {detectedAddress ? (
                    <div className="detected-address" aria-live="polite">
                      <span className="detected-address-icon" aria-hidden="true">
                        <MapPin size={16} />
                      </span>
                      <div>
                        <span className="detected-address-label">
                          {t.checkout.address.detectedAddress}
                        </span>
                        <p>{detectedAddress}</p>
                      </div>
                    </div>
                  ) : null}
                  {errors.location ? (
                    <p className="field-error" id="location-error" role="alert">
                      {errors.location}
                    </p>
                  ) : (
                    <p className="field-help">{t.checkout.address.locationHelp}</p>
                  )}
                </div>

                <div className="form-field form-field-full" data-field="houseNo">
                  <label htmlFor="houseNo" className="form-label">
                    {t.checkout.address.houseLabel} <span className="req">*</span>
                  </label>
                  <input
                    id="houseNo"
                    name="houseNo"
                    type="text"
                    className={cn("input", errors.houseNo && "has-error")}
                    placeholder={t.checkout.address.housePlaceholder}
                    autoComplete="address-line1"
                    maxLength={160}
                    value={houseNo}
                    onChange={(event) => {
                      setHouseNo(event.target.value);
                      setErrors((previous) => removeKey(previous, "houseNo"));
                    }}
                    aria-invalid={Boolean(errors.houseNo)}
                    aria-describedby={errors.houseNo ? "houseNo-error" : "houseNo-help"}
                    required
                  />
                  {errors.houseNo ? (
                    <p className="field-error" id="houseNo-error" role="alert">
                      {errors.houseNo}
                    </p>
                  ) : (
                    <p className="field-help" id="houseNo-help">
                      {t.checkout.address.houseHelp}
                    </p>
                  )}
                </div>

                <div className="form-field form-field-full" data-field="areaAddress">
                  <label htmlFor="areaAddress" className="form-label">
                    {t.checkout.address.areaLabel} <span className="req">*</span>
                  </label>
                  <textarea
                    id="areaAddress"
                    name="areaAddress"
                    className={cn("input textarea", errors.areaAddress && "has-error")}
                    rows={2}
                    placeholder={t.checkout.address.areaPlaceholder}
                    autoComplete="address-line2"
                    maxLength={240}
                    value={areaAddress}
                    onChange={(event) => {
                      setAreaAddress(event.target.value);
                      setErrors((previous) => removeKey(previous, "areaAddress"));
                    }}
                    aria-invalid={Boolean(errors.areaAddress)}
                    aria-describedby={
                      errors.areaAddress ? "areaAddress-error" : "areaAddress-help"
                    }
                    required
                  />
                  {errors.areaAddress ? (
                    <p className="field-error" id="areaAddress-error" role="alert">
                      {errors.areaAddress}
                    </p>
                  ) : (
                    <p className="field-help" id="areaAddress-help">
                      {t.checkout.address.areaHelp}
                    </p>
                  )}
                </div>
              </div>
              ) : null}
            </section>
          </div>

          <aside className="checkout-aside" aria-label={t.checkout.summary.aria}>
            <div className="summary-card checkout-summary">
              <h2 className="summary-title">{t.checkout.summary.title}</h2>

              <ul className="checkout-items" aria-label={t.checkout.summary.itemsAria}>
                {available.map((line) => {
                  const product = line.product;
                  const productName = translateProductName(
                    product.name,
                    product.slug,
                    locale,
                  );
                  const packText = formatMessage(t.common.packLabel, {
                    count: product.packSize,
                  });
                  return (
                    <li key={line.productId} className="checkout-item">
                      <Image
                        src={product.imageUrl}
                        alt={formatMessage(t.checkout.summary.itemImageAlt, {
                          name: productName,
                          pack: packText,
                        })}
                        width={64}
                        height={48}
                        sizes="64px"
                        className="checkout-item-img"
                        unoptimized={product.imageUrl.startsWith("http")}
                      />
                      <div className="checkout-item-info">
                        <strong>{productName}</strong>
                        <span>
                          {packText} × {line.quantity}
                        </span>
                      </div>
                      <span className="checkout-item-total">
                        {formatINR(line.lineTotalPaise)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <dl className="summary-rows">
                <div className="summary-row">
                  <dt>
                    {formatMessage(t.common.itemsCount, {
                      count: itemCount,
                      unit:
                        itemCount === 1 ? t.common.packSingular : t.common.packPlural,
                    })}
                  </dt>
                  <dd>{formatINR(subtotalPaise)}</dd>
                </div>
                <div className="summary-row">
                  <dt>{t.common.delivery}</dt>
                  <dd className={deliveryFeePaise === 0 ? "free-text" : undefined}>
                    {deliveryFeePaise === 0 ? t.common.free : formatINR(deliveryFeePaise)}
                  </dd>
                </div>
              </dl>
              <div className="summary-total">
                <span>{t.common.total}</span>
                <strong>{formatINR(totalPaise)}</strong>
              </div>

              <div className="pay-method-box">
                <span className="pay-method-icon" aria-hidden="true">
                  <Smartphone size={19} />
                </span>
                <div>
                  <strong>{t.checkout.summary.payTitle}</strong>
                  <span>{t.checkout.summary.payText}</span>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block btn-lg"
                disabled={submitting || !settings.acceptingOrders || !deliveryAvailable}
                aria-describedby={!deliveryAvailable ? "checkout-gate-note" : undefined}
              >
                {submitting ? (
                  <>
                    <span className="spinner spinner-light" aria-hidden="true" />
                    {submitState === "opening-payment"
                      ? t.checkout.summary.openingPayment
                      : t.checkout.summary.preparingPayment}
                  </>
                ) : (
                  <>
                    {t.checkout.summary.placeOrder}
                    <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </button>

              {!deliveryAvailable ? (
                <p
                  className="checkout-gate-note"
                  id="checkout-gate-note"
                  role={deliveryStatus === "error" ? "alert" : "status"}
                >
                  {deliveryStatus === "error" ? (
                    <TriangleAlert size={15} aria-hidden="true" />
                  ) : deliveryStatus === "checking" ? (
                    <LoaderCircle size={15} className="spin" aria-hidden="true" />
                  ) : (
                    <MapPin size={15} aria-hidden="true" />
                  )}
                  {gateNote}
                </p>
              ) : null}

              {!settings.acceptingOrders ? (
                <p className="summary-warning" role="status">
                  {t.checkout.summary.pausedWarning}
                </p>
              ) : null}

              <p className="summary-note">
                <ShieldCheck size={15} aria-hidden="true" />
                {t.checkout.summary.note}
              </p>
              <p className="summary-delivery-note">
                <Truck size={15} aria-hidden="true" />
                {translateDeliveryEstimate(settings.deliveryEstimate, locale)}
              </p>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
