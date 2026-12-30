"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useI18n } from "@/lib/i18n/client";
import { formatMessage } from "@/lib/i18n/config";
import {
  translateHubName,
  translateServerError,
} from "@/lib/i18n/dynamic";
import type { DeliveryZone } from "@/lib/types";
import { MapPickerFrame, type MapMessageTone } from "./MapPickerFrame";
import {
  useAddressSuggestions,
  type AddressSuggestion,
} from "./useAddressSuggestions";

export interface MapPickerProps {
  lat: number | null;
  lng: number | null;
  onPinChange: (lat: number, lng: number) => void;
  onAddressResolved: (address: string) => void;
  zones?: DeliveryZone[];
  showHubLine?: boolean;
}

/** Rajahmundry, East Godavari — fallback map centre when no hubs are passed. */
const DEFAULT_CENTER: [number, number] = [16.9891, 81.784];

function createHubStoreIcon(): L.DivIcon {
  return L.divIcon({
    className: "mgf-hub-store-marker",
    html: `<svg width="42" height="50" viewBox="0 0 44 52" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M22 2C11.5 2 3 10.5 3 21c0 13.6 19 29 19 29s19-15.4 19-29C41 10.5 32.5 2 22 2Z" fill="#1e4d2b" stroke="#fffdf6" stroke-width="3"/>
      <circle cx="22" cy="21" r="13" fill="#fffdf6"/>
      <path d="M12.5 18.5 15 12.5h14l2.5 6" fill="#c2410c"/>
      <path d="M12.5 18.5h19v2.2a3.1 3.1 0 0 1-6.2 0v-.4a3.1 3.1 0 0 1-6.2 0v.4a3.1 3.1 0 0 1-6.2 0v-2.2Z" fill="#ea7a3b"/>
      <path d="M15.5 22.5v7.5h13v-7.5h-4v5h-5v-5h-4Z" fill="#1e4d2b"/>
      <rect x="23" y="24.5" width="2.6" height="5" rx="1.3" fill="#fffdf6"/>
    </svg>`,
    iconSize: [42, 50],
    iconAnchor: [21, 48],
  });
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: "mgf-map-marker",
    html: `<svg width="38" height="46" viewBox="0 0 38 46" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M19 2C10.2 2 3 9.2 3 18c0 11.8 16 26 16 26s16-14.2 16-26c0-8.8-7.2-16-16-16Z" fill="#1e4d2b" stroke="#fffdf6" stroke-width="2.5"/>
      <circle cx="19" cy="18" r="6" fill="#f6efdd"/>
    </svg>`,
    iconSize: [38, 46],
    iconAnchor: [19, 44],
  });
}

interface SearchResponse {
  results?: Array<{ lat: number; lng: number; label: string }>;
  error?: string;
}

interface ReverseResponse {
  address?: string | null;
  error?: string;
}

/**
 * No-key fallback map (OpenStreetMap tiles + Nominatim via our /api/geo routes).
 * Used automatically when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not configured.
 */
export default function LeafletMapPicker({
  lat,
  lng,
  onPinChange,
  onAddressResolved,
  zones,
  showHubLine = false,
}: MapPickerProps) {
  const { locale, t } = useI18n();
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const syncHubLineRef = useRef<(pinLat: number | null, pinLng: number | null) => void>(() => undefined);
  const reverseSeqRef = useRef(0);
  const initialRef = useRef({ lat, lng });
  const initialZonesRef = useRef(zones);
  const callbacksRef = useRef({ onPinChange, onAddressResolved });
  const updatePinRef = useRef<
    (nextLat: number, nextLng: number, options?: { pan?: boolean; knownAddress?: string }) => void
  >(() => undefined);

  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<MapMessageTone>("info");

  useEffect(() => {
    callbacksRef.current = { onPinChange, onAddressResolved };
  }, [onPinChange, onAddressResolved]);

  const syncHubLine = useCallback((pinLat: number | null, pinLng: number | null) => {
    const map = mapRef.current;
    const hub = zones?.[0] ?? null;
    if (!map || !hub || !showHubLine || pinLat === null || pinLng === null) {
      polylineRef.current?.remove();
      polylineRef.current = null;
      return;
    }
    const path: L.LatLngExpression[] = [
      [hub.latitude, hub.longitude],
      [pinLat, pinLng],
    ];
    if (!polylineRef.current) {
      polylineRef.current = L.polyline(path, {
        color: "#1e4d2b",
        weight: 3,
        opacity: 0.95,
        dashArray: "1 10",
        lineCap: "round",
        interactive: false,
      }).addTo(map);
    } else {
      polylineRef.current.setLatLngs(path);
      polylineRef.current.addTo(map);
    }
  }, [showHubLine, zones]);

  useEffect(() => {
    syncHubLineRef.current = syncHubLine;
  }, [syncHubLine]);

  const searchPlaces = useCallback(async (query: string) => {
    const response = await fetch(`/api/geo/search?q=${encodeURIComponent(query)}`, {
      headers: { Accept: "application/json" },
    });
    const data = (await response.json().catch(() => ({}))) as SearchResponse;
    if (!response.ok) {
      throw new Error(data.error || t.map.searchUnavailable);
    }
    return Array.isArray(data.results) ? data.results.slice(0, 5) : [];
  }, [t]);

  const {
    query,
    setQuery,
    suggestions,
    open: suggestionsOpen,
    loading: searching,
    error: searchError,
    activeIndex,
    setActiveIndex,
    openSuggestions,
    searchNow,
    selectSuggestion,
    close: closeSuggestions,
  } = useAddressSuggestions(searchPlaces);

  const reverseGeocode = useCallback(async (nextLat: number, nextLng: number) => {
    const seq = ++reverseSeqRef.current;
    setMessage(t.map.findingAddress);
    setMessageTone("info");
    try {
      const response = await fetch(
        `/api/geo/reverse?lat=${encodeURIComponent(nextLat)}&lng=${encodeURIComponent(nextLng)}`,
      );
      const data = (await response.json().catch(() => ({}))) as ReverseResponse;
      if (seq !== reverseSeqRef.current) return;
      if (response.ok && typeof data.address === "string" && data.address.trim()) {
        callbacksRef.current.onAddressResolved(data.address.trim());
        setMessage(t.map.addressFilled);
        setMessageTone("success");
      } else {
        setMessage(
          !response.ok && typeof data.error === "string" && data.error.trim()
            ? translateServerError(data.error.trim(), locale)
            : t.map.addressFailed,
        );
        setMessageTone("error");
      }
    } catch {
      if (seq !== reverseSeqRef.current) return;
      setMessage(t.map.addressFailed);
      setMessageTone("error");
    }
  }, [locale, t]);

  const updatePin = useCallback(
    (
      nextLat: number,
      nextLng: number,
      options: { pan?: boolean; knownAddress?: string } = {},
    ) => {
      const map = mapRef.current;
      if (!map) return;

      let marker = markerRef.current;
      if (!marker) {
        marker = L.marker([nextLat, nextLng], {
          icon: createPinIcon(),
          draggable: true,
          keyboard: false,
          title: t.map.dragPin,
        }).addTo(map);
        marker.on("dragend", () => {
          const position = markerRef.current?.getLatLng();
          if (position) {
            updatePinRef.current(position.lat, position.lng, { pan: false });
          }
        });
        markerRef.current = marker;
      } else {
        marker.setLatLng([nextLat, nextLng]);
      }

      syncHubLine(nextLat, nextLng);

      if (options.pan !== false) {
        map.setView([nextLat, nextLng], Math.max(map.getZoom(), 16), { animate: true });
      }

      callbacksRef.current.onPinChange(nextLat, nextLng);

      if (typeof options.knownAddress === "string" && options.knownAddress.trim()) {
        reverseSeqRef.current += 1;
        callbacksRef.current.onAddressResolved(options.knownAddress.trim());
        setMessage(t.map.locationFound);
        setMessageTone("success");
      } else {
        void reverseGeocode(nextLat, nextLng);
      }
    },
    [reverseGeocode, syncHubLine, t],
  );

  useEffect(() => {
    updatePinRef.current = updatePin;
  }, [updatePin]);

  useEffect(() => {
    syncHubLine(lat, lng);
  }, [showHubLine, lat, lng, syncHubLine]);

  useEffect(() => {
    const element = mapElRef.current;
    if (!element || mapRef.current) return;

    const initialZones = initialZonesRef.current ?? [];
    const firstZone = initialZones[0];
    const map = L.map(element, {
      center: firstZone
        ? [firstZone.latitude, firstZone.longitude]
        : DEFAULT_CENTER,
      zoom: firstZone ? 11 : 12,
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: true,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);
    mapRef.current = map;

    if (firstZone) {
      L.marker([firstZone.latitude, firstZone.longitude], {
        icon: createHubStoreIcon(),
        interactive: false,
        keyboard: false,
        zIndexOffset: -100,
      })
        .addTo(map)
        .bindTooltip(
          formatMessage(t.map.hubTitle, {
            hub: translateHubName(firstZone.name, locale),
          }),
          {
            direction: "top",
            offset: [0, -44],
            className: "mgf-hub-tooltip",
          },
        );
    }

    map.on("click", (event: L.LeafletMouseEvent) => {
      updatePinRef.current(event.latlng.lat, event.latlng.lng, { pan: false });
    });

    // Restore an existing pin without re-triggering geocoding (e.g. remount).
    const initial = initialRef.current;
    if (initial.lat !== null && initial.lng !== null) {
      const marker = L.marker([initial.lat, initial.lng], {
        icon: createPinIcon(),
        draggable: true,
        keyboard: false,
        title: t.map.dragPin,
      }).addTo(map);
      marker.on("dragend", () => {
        const position = markerRef.current?.getLatLng();
        if (position) updatePinRef.current(position.lat, position.lng, { pan: false });
      });
      markerRef.current = marker;
      map.setView([initial.lat, initial.lng], 16);
    }
    syncHubLineRef.current(initial.lat, initial.lng);

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 200);

    return () => {
      window.clearTimeout(resizeTimer);
      reverseSeqRef.current += 1;
      map.remove();
      polylineRef.current = null;
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [locale, t]);

  const handleLocate = () => {
    if (!("geolocation" in navigator)) {
      setMessage(t.map.geoUnsupported);
      setMessageTone("error");
      return;
    }
    setLocating(true);
    setMessage(t.map.detectingLocation);
    setMessageTone("info");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const { latitude, longitude } = position.coords;
        updatePin(latitude, longitude, { pan: true });
      },
      (error) => {
        setLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setMessage(t.map.permissionBlocked);
        } else if (error.code === error.TIMEOUT) {
          setMessage(t.map.geoTimeout);
        } else {
          setMessage(t.map.locateFailed);
        }
        setMessageTone("error");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  const chooseSuggestion = useCallback(
    (suggestion: AddressSuggestion) => {
      selectSuggestion(suggestion);
      updatePin(suggestion.lat, suggestion.lng, {
        pan: true,
        knownAddress: suggestion.label,
      });
    },
    [selectSuggestion, updatePin],
  );

  const handleSearch = async () => {
    const q = query.trim();
    if (q.length < 2) {
      setMessage(t.map.queryTooShort);
      setMessageTone("error");
      return;
    }
    if (suggestions.length > 0) {
      chooseSuggestion(suggestions[activeIndex >= 0 ? activeIndex : 0]);
      return;
    }
    setMessage(t.map.searchingPlace);
    setMessageTone("info");
    const outcome = await searchNow();
    if (outcome.results.length > 0) {
      chooseSuggestion(outcome.results[0]);
    } else if (outcome.error) {
      setMessage(translateServerError(outcome.error, locale));
      setMessageTone("error");
    }
  };

  return (
    <MapPickerFrame
      mapRef={mapElRef}
      providerLabel={t.map.providerOsm}
      query={query}
      onQueryChange={setQuery}
      onSearch={() => void handleSearch()}
      searching={searching}
      suggestions={suggestions}
      suggestionsOpen={suggestionsOpen}
      activeIndex={activeIndex}
      searchError={searchError}
      onActiveIndexChange={setActiveIndex}
      onOpenSuggestions={openSuggestions}
      onSelectSuggestion={chooseSuggestion}
      onCloseSuggestions={closeSuggestions}
      locating={locating}
      onLocate={handleLocate}
      hasPin={lat !== null && lng !== null}
      lat={lat}
      lng={lng}
      message={message}
      messageTone={messageTone}
    />
  );
}
