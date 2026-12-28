"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MapPickerFrame, type MapMessageTone } from "./MapPickerFrame";
import type { MapPickerProps } from "./LeafletMapPicker";
import {
  useAddressSuggestions,
  type AddressSuggestion,
} from "./useAddressSuggestions";

const DEFAULT_CENTER = { lat: 16.9891, lng: 81.784 };

const HUB_STORE_SVG = `<svg width="44" height="52" viewBox="0 0 44 52" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M22 2C11.5 2 3 10.5 3 21c0 13.6 19 29 19 29s19-15.4 19-29C41 10.5 32.5 2 22 2Z" fill="#1e4d2b" stroke="#fffdf6" stroke-width="3"/>
  <circle cx="22" cy="21" r="13" fill="#fffdf6"/>
  <path d="M12.5 18.5 15 12.5h14l2.5 6" fill="#c2410c"/>
  <path d="M12.5 18.5h19v2.2a3.1 3.1 0 0 1-6.2 0v-.4a3.1 3.1 0 0 1-6.2 0v.4a3.1 3.1 0 0 1-6.2 0v-2.2Z" fill="#ea7a3b"/>
  <path d="M15.5 22.5v7.5h13v-7.5h-4v5h-5v-5h-4Z" fill="#1e4d2b"/>
  <rect x="23" y="24.5" width="2.6" height="5" rx="1.3" fill="#fffdf6"/>
</svg>`;

function createHubStoreIcon(): google.maps.MarkerOptions["icon"] {
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(HUB_STORE_SVG)}`,
    scaledSize: new google.maps.Size(44, 52),
    anchor: new google.maps.Point(22, 50),
  };
}

declare global {
  interface Window {
    __mgfGoogleMapsInit?: () => void;
  }
}

let googleMapsPromise: Promise<void> | null = null;

function loadGoogleMaps(apiKey: string): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps can only load in the browser."));
  }
  if (window.google?.maps?.Map) return Promise.resolve();
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      "script[data-mgf-google-maps]",
    );
    window.__mgfGoogleMapsInit = () => resolve();

    if (existing) {
      // Script is already in flight from an earlier mount; the callback resolves it.
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&loading=async&callback=__mgfGoogleMapsInit`;
    script.async = true;
    script.defer = true;
    script.dataset.mgfGoogleMaps = "true";
    script.onerror = () => {
      googleMapsPromise = null;
      script.remove();
      reject(new Error("Failed to load Google Maps."));
    };
    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

interface GoogleMapPickerProps extends MapPickerProps {
  apiKey: string;
}

/**
 * Google Maps location picker. Loaded only when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
 * is configured. The key is restricted in Google Cloud Console by HTTP referrer.
 */
export default function GoogleMapPicker({
  apiKey,
  lat,
  lng,
  onPinChange,
  onAddressResolved,
  zones,
  showHubLine = false,
}: GoogleMapPickerProps) {
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const hubMarkerRef = useRef<google.maps.Marker | null>(null);
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const syncHubLineRef = useRef<(pinLat: number | null, pinLng: number | null) => void>(() => undefined);
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);
  const reverseSeqRef = useRef(0);
  const initialRef = useRef({ lat, lng });
  const initialZonesRef = useRef(zones);
  const callbacksRef = useRef({ onPinChange, onAddressResolved });
  const updatePinRef = useRef<
    (nextLat: number, nextLng: number, options?: { pan?: boolean; knownAddress?: string }) => void
  >(() => undefined);

  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<string | null>("Loading Google Maps…");
  const [messageTone, setMessageTone] = useState<MapMessageTone>("info");

  useEffect(() => {
    callbacksRef.current = { onPinChange, onAddressResolved };
  }, [onPinChange, onAddressResolved]);

  const syncHubLine = useCallback((pinLat: number | null, pinLng: number | null) => {
    const map = mapRef.current;
    const hub = zones?.[0] ?? null;
    if (!map || !hub || !showHubLine || pinLat === null || pinLng === null) {
      polylineRef.current?.setMap(null);
      return;
    }
    const path = [
      { lat: hub.latitude, lng: hub.longitude },
      { lat: pinLat, lng: pinLng },
    ];
    if (!polylineRef.current) {
      polylineRef.current = new google.maps.Polyline({
        map,
        path,
        strokeColor: "#1e4d2b",
        strokeOpacity: 0,
        strokeWeight: 3,
        icons: [
          {
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: "#1e4d2b",
              fillOpacity: 1,
              strokeOpacity: 0,
              scale: 3.2,
            },
            offset: "0",
            repeat: "16px",
          },
        ],
        zIndex: 4,
        clickable: false,
      });
    } else {
      polylineRef.current.setPath(path);
      polylineRef.current.setMap(map);
    }
  }, [showHubLine, zones]);

  useEffect(() => {
    syncHubLineRef.current = syncHubLine;
  }, [syncHubLine]);

  const searchPlaces = useCallback(
    (query: string) =>
      new Promise<AddressSuggestion[]>((resolve, reject) => {
        const geocoder = geocoderRef.current;
        if (!geocoder) {
          reject(new Error("The map is still loading. Please try again in a moment."));
          return;
        }
        geocoder.geocode(
          {
            address: query,
            componentRestrictions: { country: "IN" },
            region: "IN",
            language: "en",
          },
          (results, status) => {
            if (status === "OK" && results) {
              resolve(
                results
                  .map((result) => {
                    const location = result.geometry?.location;
                    return location
                      ? {
                          lat: location.lat(),
                          lng: location.lng(),
                          label: result.formatted_address,
                        }
                      : null;
                  })
                  .filter((item): item is AddressSuggestion => item !== null)
                  .slice(0, 5),
              );
            } else if (status === "ZERO_RESULTS") {
              resolve([]);
            } else {
              reject(
                new Error(
                  "Search failed right now. Please try again or tap the map to drop your pin.",
                ),
              );
            }
          },
        );
      }),
    [],
  );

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

  const reverseGeocode = useCallback((nextLat: number, nextLng: number) => {
    const geocoder = geocoderRef.current;
    if (!geocoder) return;
    const seq = ++reverseSeqRef.current;
    setMessage("Finding the address for this pin…");
    setMessageTone("info");
    geocoder.geocode(
      { location: { lat: nextLat, lng: nextLng }, language: "en", region: "IN" },
      (results, status) => {
        if (seq !== reverseSeqRef.current) return;
        const address = results?.[0]?.formatted_address;
        if (status === "OK" && address) {
          callbacksRef.current.onAddressResolved(address);
          setMessage("Address filled below. Add your house number and landmark.");
          setMessageTone("success");
        } else {
          setMessage(
            "Couldn't fetch the address automatically. Please type your area, village and pincode below.",
          );
          setMessageTone("error");
        }
      },
    );
  }, []);

  const updatePin = useCallback(
    (
      nextLat: number,
      nextLng: number,
      options: { pan?: boolean; knownAddress?: string } = {},
    ) => {
      const map = mapRef.current;
      if (!map) {
        setMessage("The map is still loading. Please try again in a moment.");
        setMessageTone("error");
        return;
      }

      let marker = markerRef.current;
      if (!marker) {
        marker = new google.maps.Marker({
          map,
          position: { lat: nextLat, lng: nextLng },
          draggable: true,
          title: "Drag to adjust your delivery pin",
        });
        marker.addListener("dragend", () => {
          const position = markerRef.current?.getPosition();
          if (position) updatePinRef.current(position.lat(), position.lng(), { pan: false });
        });
        markerRef.current = marker;
      } else {
        marker.setPosition({ lat: nextLat, lng: nextLng });
      }

      syncHubLine(nextLat, nextLng);

      if (options.pan !== false) {
        map.panTo({ lat: nextLat, lng: nextLng });
        if ((map.getZoom() ?? 12) < 16) map.setZoom(16);
      }

      callbacksRef.current.onPinChange(nextLat, nextLng);

      if (typeof options.knownAddress === "string" && options.knownAddress.trim()) {
        reverseSeqRef.current += 1;
        callbacksRef.current.onAddressResolved(options.knownAddress.trim());
        setMessage("Location found. Check the address below and add your house number.");
        setMessageTone("success");
      } else {
        reverseGeocode(nextLat, nextLng);
      }
    },
    [reverseGeocode, syncHubLine],
  );

  useEffect(() => {
    updatePinRef.current = updatePin;
  }, [updatePin]);

  useEffect(() => {
    syncHubLine(lat, lng);
  }, [showHubLine, lat, lng, syncHubLine]);

  useEffect(() => {
    let cancelled = false;
    const element = mapElRef.current;
    if (!element) return;

    loadGoogleMaps(apiKey)
      .then(() => {
        if (cancelled || !element || mapRef.current) return;
        const initialZones = initialZonesRef.current ?? [];
        const firstZone = initialZones[0];
        const map = new google.maps.Map(element, {
          center: firstZone
            ? { lat: firstZone.latitude, lng: firstZone.longitude }
            : DEFAULT_CENTER,
          zoom: firstZone ? 11 : 12,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
          gestureHandling: "greedy",
          zoomControl: true,
        });
        mapRef.current = map;
        geocoderRef.current = new google.maps.Geocoder();

        if (firstZone) {
          hubMarkerRef.current = new google.maps.Marker({
            map,
            position: { lat: firstZone.latitude, lng: firstZone.longitude },
            icon: createHubStoreIcon(),
            title: `${firstZone.name} delivery hub`,
            zIndex: 5,
            clickable: false,
          });
        }

        setMessage(null);

        map.addListener("click", (event: google.maps.MapMouseEvent) => {
          if (!event.latLng) return;
          updatePinRef.current(event.latLng.lat(), event.latLng.lng(), { pan: false });
        });

        const initial = initialRef.current;
        if (initial.lat !== null && initial.lng !== null) {
          const marker = new google.maps.Marker({
            map,
            position: { lat: initial.lat, lng: initial.lng },
            draggable: true,
            title: "Drag to adjust your delivery pin",
          });
          marker.addListener("dragend", () => {
            const position = markerRef.current?.getPosition();
            if (position) updatePinRef.current(position.lat(), position.lng(), { pan: false });
          });
          markerRef.current = marker;
          map.panTo({ lat: initial.lat, lng: initial.lng });
          map.setZoom(16);
        }
        syncHubLineRef.current(initial.lat, initial.lng);

        window.setTimeout(() => {
          if (!cancelled) google.maps.event.trigger(map, "resize");
        }, 200);
      })
      .catch(() => {
        if (cancelled) return;
        setMessage(
          "Google Maps couldn't load. Check the API key and internet connection, then reload the page.",
        );
        setMessageTone("error");
      });

    return () => {
      cancelled = true;
      reverseSeqRef.current += 1;
      const map = mapRef.current;
      if (map) google.maps.event.clearInstanceListeners(map);
      const marker = markerRef.current;
      if (marker) {
        google.maps.event.clearInstanceListeners(marker);
        marker.setMap(null);
      }
      const hubMarker = hubMarkerRef.current;
      if (hubMarker) {
        hubMarker.setMap(null);
        hubMarkerRef.current = null;
      }
      polylineRef.current?.setMap(null);
      polylineRef.current = null;
      mapRef.current = null;
      markerRef.current = null;
      geocoderRef.current = null;
    };
  }, [apiKey]);

  const handleLocate = () => {
    if (!("geolocation" in navigator)) {
      setMessage(
        "Location detection isn't supported on this browser. Search for your area or tap the map to drop a pin.",
      );
      setMessageTone("error");
      return;
    }
    setLocating(true);
    setMessage("Detecting your current location…");
    setMessageTone("info");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        updatePin(position.coords.latitude, position.coords.longitude, { pan: true });
      },
      (error) => {
        setLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setMessage(
            "Location permission was blocked. Allow location access in your browser, or search / tap the map to pin your address.",
          );
        } else if (error.code === error.TIMEOUT) {
          setMessage(
            "Location detection timed out. Please try again, or search / tap the map to pin your address.",
          );
        } else {
          setMessage(
            "Couldn't detect your location. Please try again, or search / tap the map to pin your address.",
          );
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
      setMessage("Type a village, area or pincode to search.");
      setMessageTone("error");
      return;
    }
    if (suggestions.length > 0) {
      chooseSuggestion(suggestions[activeIndex >= 0 ? activeIndex : 0]);
      return;
    }
    setMessage("Searching for this place…");
    setMessageTone("info");
    const outcome = await searchNow();
    if (outcome.results.length > 0) {
      chooseSuggestion(outcome.results[0]);
    } else if (outcome.error) {
      setMessage(outcome.error);
      setMessageTone("error");
    }
  };

  return (
    <MapPickerFrame
      mapRef={mapElRef}
      providerLabel="Google Maps"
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
