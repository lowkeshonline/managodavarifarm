"use client";

import dynamic from "next/dynamic";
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
  return (
    <div className="map-placeholder" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      Loading map…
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
