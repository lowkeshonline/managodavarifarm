"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { LoaderCircle, Plus, Save, ShieldAlert, Trash2 } from "lucide-react";
import { saveSettingsAction } from "@/app/admin/actions";
import type { AdminActionState } from "@/lib/admin-action-types";
import {
  createDeliveryZoneId,
  DEFAULT_DELIVERY_RADIUS_KM,
  MAX_DELIVERY_ZONES,
  MIN_DELIVERY_ZONES,
  resolveDeliveryZones,
} from "@/lib/delivery-zones";
import { cn, paiseToRupees } from "@/lib/format";
import type { StoreSettings } from "@/lib/types";

interface SettingsFormProps {
  settings: StoreSettings;
}

type ZoneDraft = {
  id: string;
  name: string;
  latitude: string;
  longitude: string;
  radiusKm: string;
  isActive: boolean;
};

function zonesToDrafts(zones: StoreSettings["deliveryZones"]): ZoneDraft[] {
  return resolveDeliveryZones(zones).map((zone) => ({
    id: zone.id,
    name: zone.name,
    latitude: String(zone.latitude),
    longitude: String(zone.longitude),
    radiusKm: String(zone.radiusKm),
    isActive: zone.isActive,
  }));
}

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  hint?: string;
  full?: boolean;
  children: React.ReactNode;
}

function Field({ id, label, error, optional, hint, full, children }: FieldProps) {
  return (
    <div className={cn("admin-field", full && "admin-field-full")}>
      <label htmlFor={id} className="admin-label">
        {label} {optional ? <span className="admin-optional">(optional)</span> : null}
      </label>
      {children}
      {error ? (
        <p className="admin-field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="admin-hint">{hint}</p>
      ) : null}
    </div>
  );
}

export function SettingsForm({ settings }: SettingsFormProps) {
  const [state, formAction, pending] = useActionState<AdminActionState | null, FormData>(
    saveSettingsAction,
    null,
  );
  const errors = state?.fieldErrors ?? {};
  const v = state?.values;
  const get = (key: string, fallback: string) => v?.[key] ?? fallback;
  const [zoneRows, setZoneRows] = useState<ZoneDraft[]>(() =>
    zonesToDrafts(settings.deliveryZones),
  );
  const formRef = useRef<HTMLFormElement>(null);

  // React resets action forms after submission; re-apply the controlled hub
  // toggles so the checkboxes don't snap back to their initial defaults.
  useEffect(() => {
    if (!state) return;
    const form = formRef.current;
    if (!form) return;
    zoneRows.forEach((zone, index) => {
      const input = form.querySelector<HTMLInputElement>(`#zone-${index}-isActive`);
      if (input && input.checked !== zone.isActive) input.checked = zone.isActive;
    });
  }, [state, zoneRows]);

  function updateZoneRow(
    id: string,
    field: "name" | "latitude" | "longitude" | "radiusKm",
    value: string,
  ) {
    setZoneRows((rows) =>
      rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
    );
  }

  function setZoneActive(id: string, isActive: boolean) {
    setZoneRows((rows) =>
      rows.map((row) => (row.id === id ? { ...row, isActive } : row)),
    );
  }

  function addZoneRow() {
    setZoneRows((rows) => {
      if (rows.length >= MAX_DELIVERY_ZONES) return rows;
      return [
        ...rows,
        {
          id: createDeliveryZoneId(),
          name: "",
          latitude: "",
          longitude: "",
          radiusKm: String(DEFAULT_DELIVERY_RADIUS_KM),
          isActive: true,
        },
      ];
    });
  }

  function removeZoneRow(id: string) {
    setZoneRows((rows) =>
      rows.length <= MIN_DELIVERY_ZONES ? rows : rows.filter((row) => row.id !== id),
    );
  }

  return (
    <form ref={formRef} action={formAction} className="admin-settings-form" noValidate>
      {state?.message ? (
        <div
          className={cn("admin-alert", state.ok ? "admin-alert-success" : "admin-alert-error")}
          role="status"
        >
          {state.message}
        </div>
      ) : null}

      <section className="admin-card" aria-labelledby="settings-business-title">
        <div className="admin-card-head">
          <div>
            <h2 id="settings-business-title">Business details</h2>
            <p>Name, tagline and the announcement bar shown across the storefront.</p>
          </div>
        </div>
        <div className="admin-form-grid">
          <Field id="settings-brandName" label="Farm / brand name" error={errors.brandName}>
            <input
              id="settings-brandName"
              name="brandName"
              type="text"
              className={cn("admin-input", errors.brandName && "has-error")}
              defaultValue={get("brandName", settings.brandName)}
              maxLength={60}
              required
              disabled={pending}
            />
          </Field>

          <Field id="settings-tagline" label="Tagline" error={errors.tagline}>
            <input
              id="settings-tagline"
              name="tagline"
              type="text"
              className={cn("admin-input", errors.tagline && "has-error")}
              defaultValue={get("tagline", settings.tagline)}
              maxLength={100}
              required
              disabled={pending}
            />
          </Field>

          <Field
            id="settings-announcement"
            label="Announcement bar"
            optional
            full
            error={errors.announcement}
            hint="Shown at the top of every storefront page. Leave empty to hide the bar."
          >
            <input
              id="settings-announcement"
              name="announcement"
              type="text"
              className={cn("admin-input", errors.announcement && "has-error")}
              defaultValue={get("announcement", settings.announcement)}
              maxLength={160}
              placeholder="e.g. Free local delivery in Rajahmundry & Kakinada this week"
              disabled={pending}
            />
          </Field>
        </div>
      </section>

      <section className="admin-card" aria-labelledby="settings-contact-title">
        <div className="admin-card-head">
          <div>
            <h2 id="settings-contact-title">Contact &amp; location</h2>
            <p>Shown in the footer, the contact page and support replies.</p>
          </div>
        </div>
        <div className="admin-form-grid">
          <Field id="settings-phone" label="Contact phone number" error={errors.phone}>
            <input
              id="settings-phone"
              name="phone"
              type="tel"
              className={cn("admin-input", errors.phone && "has-error")}
              defaultValue={get("phone", settings.phone)}
              maxLength={20}
              required
              disabled={pending}
            />
          </Field>

          <Field id="settings-email" label="Contact email" error={errors.email}>
            <input
              id="settings-email"
              name="email"
              type="email"
              className={cn("admin-input", errors.email && "has-error")}
              defaultValue={get("email", settings.email)}
              maxLength={120}
              required
              disabled={pending}
            />
          </Field>

          <Field
            id="settings-address"
            label="Farm address"
            full
            error={errors.address}
          >
            <input
              id="settings-address"
              name="address"
              type="text"
              className={cn("admin-input", errors.address && "has-error")}
              defaultValue={get("address", settings.address)}
              maxLength={200}
              required
              disabled={pending}
            />
          </Field>

          <Field
            id="settings-instagram"
            label="Instagram page"
            optional
            full
            error={errors.instagram}
            hint="Shown as a link in the footer and on the contact page. Leave empty to hide it."
          >
            <input
              id="settings-instagram"
              name="instagram"
              type="url"
              className={cn("admin-input", errors.instagram && "has-error")}
              defaultValue={get("instagram", settings.instagram)}
              maxLength={200}
              placeholder="https://www.instagram.com/yourfarm/"
              autoCapitalize="none"
              spellCheck={false}
              disabled={pending}
            />
          </Field>
        </div>
      </section>

      <section className="admin-card" aria-labelledby="settings-delivery-title">
        <div className="admin-card-head">
          <div>
            <h2 id="settings-delivery-title">Delivery &amp; ordering</h2>
            <p>Where you deliver, how orders are fulfilled and whether checkout is open.</p>
          </div>
        </div>
        <div className="admin-form-grid">
          <Field
            id="settings-deliveryAreas"
            label="Delivery areas (storefront text)"
            error={errors.deliveryAreas}
            hint="Shown in the footer, cart and support answers. The hubs below decide which pins can actually check out."
          >
            <input
              id="settings-deliveryAreas"
              name="deliveryAreas"
              type="text"
              className={cn("admin-input", errors.deliveryAreas && "has-error")}
              defaultValue={get("deliveryAreas", settings.deliveryAreas)}
              maxLength={200}
              required
              disabled={pending}
            />
          </Field>

          <Field
            id="settings-deliveryEstimate"
            label="Delivery note"
            error={errors.deliveryEstimate}
          >
            <input
              id="settings-deliveryEstimate"
              name="deliveryEstimate"
              type="text"
              className={cn("admin-input", errors.deliveryEstimate && "has-error")}
              defaultValue={get("deliveryEstimate", settings.deliveryEstimate)}
              maxLength={120}
              required
              disabled={pending}
            />
          </Field>

          <Field
            id="settings-deliveryFeeRupees"
            label="Delivery fee (₹)"
            error={errors.deliveryFeeRupees}
            hint="Enter 0 for free delivery. Added to each new order at checkout."
          >
            <input
              id="settings-deliveryFeeRupees"
              name="deliveryFeeRupees"
              type="number"
              inputMode="decimal"
              min={0}
              max={500}
              step="0.01"
              className={cn("admin-input", errors.deliveryFeeRupees && "has-error")}
              defaultValue={get(
                "deliveryFeeRupees",
                String(paiseToRupees(settings.deliveryFeePaise)),
              )}
              required
              disabled={pending}
            />
          </Field>

          <div className="admin-field admin-field-check">
            <label className="admin-check" htmlFor="settings-acceptingOrders">
              <input
                id="settings-acceptingOrders"
                name="acceptingOrders"
                type="checkbox"
                defaultChecked={
                  v ? v.acceptingOrders === "on" : settings.acceptingOrders
                }
                disabled={pending}
              />
              <span>
                <strong>Accepting new orders</strong>
                <span className="admin-hint">
                  Uncheck to pause ordering. Customers can still browse, but checkout and new
                  orders are disabled until you turn it back on.
                </span>
              </span>
            </label>
          </div>
        </div>
      </section>

      <section className="admin-card" aria-labelledby="settings-zones-title">
        <div className="admin-card-head">
          <div>
            <h2 id="settings-zones-title">Delivery hubs &amp; zones</h2>
            <p>
              Add any number of delivery hubs from {MIN_DELIVERY_ZONES} to {MAX_DELIVERY_ZONES},
              each with its own service radius (10 km by default). Confirmed pins are checked
              against all active hubs by road distance; delivery is available when the shortest
              road distance is within any active hub&apos;s radius.
            </p>
          </div>
        </div>

        {errors.deliveryZones ? (
          <p className="admin-field-error" role="alert">
            {errors.deliveryZones}
          </p>
        ) : null}

        <input type="hidden" name="zoneCount" value={zoneRows.length} />

        <div className="admin-zones">
          {zoneRows.map((zone, index) => {
            const prefix = `zone-${index}`;
            const errorKey = (field: string) => errors[`deliveryZones-${index}-${field}`];
            return (
              <div
                className="admin-zone-card"
                role="group"
                aria-labelledby={`${prefix}-title`}
                key={zone.id}
              >
                <div className="admin-zone-head">
                  <span className="admin-zone-title" id={`${prefix}-title`}>
                    <span className="admin-zone-number" aria-hidden="true">
                      {index + 1}
                    </span>
                    Delivery hub {index + 1}
                  </span>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline-danger admin-btn-sm"
                    onClick={() => removeZoneRow(zone.id)}
                    disabled={pending || zoneRows.length <= MIN_DELIVERY_ZONES}
                    aria-label={`Remove delivery hub ${index + 1}`}
                    title={
                      zoneRows.length <= MIN_DELIVERY_ZONES
                        ? "Keep at least one delivery hub."
                        : undefined
                    }
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Remove
                  </button>
                </div>
                <input type="hidden" name={`${prefix}-id`} value={zone.id} />
                <div className="admin-zone-grid">
                  <Field id={`${prefix}-name`} label="Hub name" error={errorKey("name")}>
                    <input
                      id={`${prefix}-name`}
                      name={`${prefix}-name`}
                      type="text"
                      className={cn("admin-input", errorKey("name") && "has-error")}
                      value={zone.name}
                      onChange={(event) => updateZoneRow(zone.id, "name", event.target.value)}
                      maxLength={60}
                      placeholder="e.g. Rajahmundry"
                      required
                      disabled={pending}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-latitude`}
                    label="Latitude (°N)"
                    error={errorKey("latitude")}
                  >
                    <input
                      id={`${prefix}-latitude`}
                      name={`${prefix}-latitude`}
                      type="number"
                      inputMode="decimal"
                      min={6}
                      max={38}
                      step="0.0001"
                      className={cn("admin-input", errorKey("latitude") && "has-error")}
                      value={zone.latitude}
                      onChange={(event) =>
                        updateZoneRow(zone.id, "latitude", event.target.value)
                      }
                      required
                      disabled={pending}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-longitude`}
                    label="Longitude (°E)"
                    error={errorKey("longitude")}
                  >
                    <input
                      id={`${prefix}-longitude`}
                      name={`${prefix}-longitude`}
                      type="number"
                      inputMode="decimal"
                      min={68}
                      max={98}
                      step="0.0001"
                      className={cn("admin-input", errorKey("longitude") && "has-error")}
                      value={zone.longitude}
                      onChange={(event) =>
                        updateZoneRow(zone.id, "longitude", event.target.value)
                      }
                      required
                      disabled={pending}
                    />
                  </Field>

                  <Field
                    id={`${prefix}-radiusKm`}
                    label="Radius (km)"
                    error={errorKey("radiusKm")}
                  >
                    <input
                      id={`${prefix}-radiusKm`}
                      name={`${prefix}-radiusKm`}
                      type="number"
                      inputMode="decimal"
                      min={1}
                      max={100}
                      step="0.1"
                      className={cn("admin-input", errorKey("radiusKm") && "has-error")}
                      value={zone.radiusKm}
                      onChange={(event) =>
                        updateZoneRow(zone.id, "radiusKm", event.target.value)
                      }
                      required
                      disabled={pending}
                    />
                  </Field>
                </div>
                <div className="admin-zone-active">
                  <label className="admin-check" htmlFor={`${prefix}-isActive`}>
                    <input
                      id={`${prefix}-isActive`}
                      name={`${prefix}-isActive`}
                      type="checkbox"
                      checked={zone.isActive}
                      onChange={(event) => setZoneActive(zone.id, event.target.checked)}
                      disabled={pending}
                    />
                    <span>
                      <strong>Active for delivery checks</strong>
                      <span className="admin-hint">
                        Inactive hubs stay saved, but their radius is ignored by checkout and
                        backend order validation.
                      </span>
                    </span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        <div className="admin-zones-footer">
          <button
            type="button"
            className="admin-btn admin-btn-outline admin-btn-sm"
            onClick={addZoneRow}
            disabled={pending || zoneRows.length >= MAX_DELIVERY_ZONES}
          >
            <Plus size={15} aria-hidden="true" />
            Add delivery hub
          </button>
          <p className="admin-hint">
            {zoneRows.length >= MAX_DELIVERY_ZONES
              ? `Maximum of ${MAX_DELIVERY_ZONES} hubs reached.`
              : `${zoneRows.length} of ${MAX_DELIVERY_ZONES} hubs configured.`}
          </p>
        </div>
      </section>

      <section className="admin-card" aria-labelledby="settings-upi-title">
        <div className="admin-card-head">
          <div>
            <h2 id="settings-upi-title">UPI payment details</h2>
            <p>Used to build the payment QR code and PhonePe / UPI links on the payment page.</p>
          </div>
        </div>
        <div className="admin-note-bar admin-note-bar-warning">
          <ShieldAlert size={17} aria-hidden="true" />
          <p>
            Double-check these before sharing the store link. Payments go directly to this UPI
            ID, and every payment must be verified manually from the Payments page.
          </p>
        </div>
        <div className="admin-form-grid">
          <Field
            id="settings-upiId"
            label="UPI ID"
            error={errors.upiId}
            hint="For example managodavarifarm@upi."
          >
            <input
              id="settings-upiId"
              name="upiId"
              type="text"
              className={cn("admin-input", errors.upiId && "has-error")}
              defaultValue={get("upiId", settings.upiId)}
              maxLength={100}
              autoCapitalize="none"
              spellCheck={false}
              required
              disabled={pending}
            />
          </Field>

          <Field
            id="settings-upiPayeeName"
            label="UPI payee name"
            error={errors.upiPayeeName}
            hint="Shown in the customer's UPI app — keep it close to your account name."
          >
            <input
              id="settings-upiPayeeName"
              name="upiPayeeName"
              type="text"
              className={cn("admin-input", errors.upiPayeeName && "has-error")}
              defaultValue={get("upiPayeeName", settings.upiPayeeName)}
              maxLength={60}
              required
              disabled={pending}
            />
          </Field>
        </div>
      </section>

      <div className="admin-settings-actions">
        <button type="submit" className="admin-btn admin-btn-primary admin-btn-lg" disabled={pending}>
          {pending ? (
            <LoaderCircle size={17} className="spin" aria-hidden="true" />
          ) : (
            <Save size={17} aria-hidden="true" />
          )}
          {pending ? "Saving…" : "Save settings"}
        </button>
        <p className="admin-hint">Changes apply to the storefront immediately.</p>
      </div>
    </form>
  );
}
