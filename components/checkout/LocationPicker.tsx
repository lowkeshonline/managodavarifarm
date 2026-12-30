"use client";

import dynamic from "next/dynamic";
import { useI18n } from "@/lib/i18n/client";
import type { MapPickerProps } from "./LeafletMapPicker";

const GoogleMapPicker = dynamic(() => import("./GoogleMapPicker"), {
  ssr: false,
  loading: () => <MapPlaceholder />,
});

const LeafletMapPicker = dynamic(() => import("./LeafletMapPicker"), {
  ssr: false,
  loading: () => <MapPlaceholder />,
});

function MapPlaceholder() {
  const { t } = useI18n();
  return (
    <div className="map-placeholder" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {t.common.loadingMap}
    </div>
  );
}

interface LocationPickerProps extends MapPickerProps {
  googleMapsApiKey?: string;
}

/**
 * Uses Google Maps when an API key is configured; otherwise falls back to the
 * keyless OpenStreetMap picker so checkout always works out of the box.
 */
export default function LocationPicker({
  googleMapsApiKey,
  ...props
}: LocationPickerProps) {
  if (googleMapsApiKey) {
    return <GoogleMapPicker apiKey={googleMapsApiKey} {...props} />;
  }
  return <LeafletMapPicker {...props} />;
}
