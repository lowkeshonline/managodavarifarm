"use client";

import { useEffect, useRef } from "react";
import type { KeyboardEvent, RefObject } from "react";
import { LoaderCircle, LocateFixed, MapPin, Search } from "lucide-react";
import { cn } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import { formatMessage } from "@/lib/i18n/config";
import { translateServerError } from "@/lib/i18n/dynamic";
import type { AddressSuggestion } from "./useAddressSuggestions";

export type MapMessageTone = "info" | "error" | "success";

interface MapPickerFrameProps {
  mapRef: RefObject<HTMLDivElement | null>;
  providerLabel: string;
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: () => void;
  searching: boolean;
  suggestions: AddressSuggestion[];
  suggestionsOpen: boolean;
  activeIndex: number;
  searchError: string | null;
  onActiveIndexChange: (index: number) => void;
  onOpenSuggestions: () => void;
  onSelectSuggestion: (suggestion: AddressSuggestion) => void;
  onCloseSuggestions: () => void;
  locating: boolean;
  onLocate: () => void;
  hasPin: boolean;
  lat: number | null;
  lng: number | null;
  message: string | null;
  messageTone: MapMessageTone;
}

/** Shared search / locate / status chrome for both map providers. */
export function MapPickerFrame({
  mapRef,
  providerLabel,
  query,
  onQueryChange,
  onSearch,
  searching,
  suggestions,
  suggestionsOpen,
  activeIndex,
  searchError,
  onActiveIndexChange,
  onOpenSuggestions,
  onSelectSuggestion,
  onCloseSuggestions,
  locating,
  onLocate,
  hasPin,
  lat,
  lng,
  message,
  messageTone,
}: MapPickerFrameProps) {
  const { locale, t } = useI18n();
  const f = t.map.frame;
  const searchRef = useRef<HTMLDivElement>(null);
  const showDropdown =
    suggestionsOpen && (suggestions.length > 0 || searching || Boolean(searchError));

  useEffect(() => {
    if (!showDropdown) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) onCloseSuggestions();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [showDropdown, onCloseSuggestions]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      if (suggestions.length === 0) return;
      event.preventDefault();
      onOpenSuggestions();
      onActiveIndexChange(activeIndex < suggestions.length - 1 ? activeIndex + 1 : 0);
    } else if (event.key === "ArrowUp") {
      if (suggestions.length === 0) return;
      event.preventDefault();
      onOpenSuggestions();
      onActiveIndexChange(activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (showDropdown && activeIndex >= 0 && suggestions[activeIndex]) {
        onSelectSuggestion(suggestions[activeIndex]);
      } else {
        onSearch();
      }
    } else if (event.key === "Escape") {
      onCloseSuggestions();
    }
  };

  return (
    <div className="map-picker">
      <div className="map-search-wrap" ref={searchRef}>
        <div className="map-search" role="search">
          <label htmlFor="map-search-input" className="sr-only">
            {f.searchLabel}
          </label>
          <div className="map-search-field">
            <Search size={17} aria-hidden="true" />
            <input
              id="map-search-input"
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={f.searchPlaceholder}
              autoComplete="off"
              enterKeyHint="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showDropdown}
              aria-controls="map-search-results"
              aria-activedescendant={
                showDropdown && activeIndex >= 0
                  ? `map-search-option-${activeIndex}`
                  : undefined
              }
            />
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm map-search-btn"
            onClick={onSearch}
            disabled={searching || locating}
          >
            {searching ? f.searchingButton : f.searchButton}
          </button>
        </div>
        {showDropdown ? (
          <div
            id="map-search-results"
            className="map-suggestions"
            role="listbox"
            aria-label={f.suggestionsAria}
          >
            {suggestions.map((suggestion, index) => (
              <button
                key={`${suggestion.lat}-${suggestion.lng}-${index}`}
                id={`map-search-option-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                className={cn("map-suggestion", index === activeIndex && "is-active")}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => onActiveIndexChange(index)}
                onClick={() => onSelectSuggestion(suggestion)}
              >
                <MapPin size={15} aria-hidden="true" />
                <span>{suggestion.label}</span>
              </button>
            ))}
            {searching && suggestions.length === 0 ? (
              <div className="map-suggestion-status" role="status">
                <LoaderCircle size={15} className="spin" aria-hidden="true" />
                {f.searchingPlaces}
              </div>
            ) : null}
            {!searching && searchError ? (
              <div className="map-suggestion-status is-error" role="alert">
                {translateServerError(searchError, locale)}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="map-canvas-wrap">
        <div
          ref={mapRef}
          className="map-canvas"
          role="region"
          aria-label={f.mapAria}
        />
        <button
          type="button"
          className="map-locate-btn"
          onClick={onLocate}
          disabled={locating}
        >
          {locating ? (
            <LoaderCircle size={16} className="spin" aria-hidden="true" />
          ) : (
            <LocateFixed size={16} aria-hidden="true" />
          )}
          {locating ? f.locating : f.useMyLocation}
        </button>
        {!hasPin ? (
          <div className="map-hint" aria-hidden="true">
            {f.tapHint}
          </div>
        ) : null}
      </div>

      <div className="map-meta">
        <span className="map-coords">
          <MapPin size={15} aria-hidden="true" />
          {hasPin && lat !== null && lng !== null
            ? formatMessage(f.pinnedAt, {
                lat: lat.toFixed(5),
                lng: lng.toFixed(5),
              })
            : f.noPin}
        </span>
        <span className="map-provider">{providerLabel}</span>
      </div>

      <p
        className={cn(
          "map-message",
          messageTone === "error" && "is-error",
          messageTone === "success" && "is-success",
          messageTone === "info" && "is-info",
          !message && "is-empty",
        )}
        role={messageTone === "error" ? "alert" : "status"}
        aria-live="polite"
      >
        {message ?? "\u00A0"}
      </p>
    </div>
  );
}
