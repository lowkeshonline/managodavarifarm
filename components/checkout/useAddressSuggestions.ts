"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { translateServerError } from "@/lib/i18n/dynamic";

export interface AddressSuggestion {
  lat: number;
  lng: number;
  label: string;
}

export interface AddressSearchOutcome {
  results: AddressSuggestion[];
  error: string | null;
}

export type AddressSearchFn = (query: string) => Promise<AddressSuggestion[]>;

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 400;

/**
 * Debounced address suggestions for both map providers. Results are cached per
 * query and stale/aborted responses are ignored so the dropdown matches what
 * the customer typed.
 */
export function useAddressSuggestions(search: AddressSearchFn) {
  const { locale, t } = useI18n();
  const [query, setQueryState] = useState("");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const searchRef = useRef(search);
  const requestSeqRef = useRef(0);
  const debounceRef = useRef<number | null>(null);
  const cacheRef = useRef(new Map<string, AddressSuggestion[]>());

  useEffect(() => {
    searchRef.current = search;
  }, [search]);

  const clearDebounce = useCallback(() => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      clearDebounce();
      requestSeqRef.current += 1;
    },
    [clearDebounce],
  );

  const runSearch = useCallback(async (raw: string): Promise<AddressSearchOutcome> => {
    const q = raw.trim();
    if (q.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      setError(null);
      return { results: [], error: null };
    }

    const cacheKey = q.toLowerCase();
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      const cachedError = cached.length > 0 ? null : t.map.noResults;
      setSuggestions(cached);
      setOpen(true);
      setLoading(false);
      setError(cachedError);
      setActiveIndex(-1);
      return { results: cached, error: cachedError };
    }

    requestSeqRef.current += 1;
    const seq = requestSeqRef.current;
    setLoading(true);
    setError(null);
    setOpen(true);

    try {
      const results = (await searchRef.current(q)).slice(0, 5);
      if (seq !== requestSeqRef.current) return { results: [], error: null };
      cacheRef.current.set(cacheKey, results);
      const searchError = results.length > 0 ? null : t.map.noResults;
      setSuggestions(results);
      setOpen(true);
      setActiveIndex(-1);
      setError(searchError);
      return { results, error: searchError };
    } catch (err) {
      if (seq !== requestSeqRef.current) return { results: [], error: null };
      const rawMessage =
        err instanceof Error && err.message.trim() ? err.message : t.map.searchUnavailable;
      const message = translateServerError(rawMessage, locale);
      setSuggestions([]);
      setOpen(true);
      setActiveIndex(-1);
      setError(message);
      return { results: [], error: message };
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  }, [locale, t]);

  const cancelPending = useCallback(() => {
    requestSeqRef.current += 1;
    setLoading(false);
  }, []);

  const setQuery = useCallback(
    (value: string) => {
      clearDebounce();
      cancelPending();
      setQueryState(value);
      setSuggestions([]);
      setOpen(false);
      setError(null);
      setActiveIndex(-1);
      if (value.trim().length < MIN_QUERY_LENGTH) return;
      debounceRef.current = window.setTimeout(() => {
        debounceRef.current = null;
        void runSearch(value);
      }, DEBOUNCE_MS);
    },
    [cancelPending, clearDebounce, runSearch],
  );

  const searchNow = useCallback(async (): Promise<AddressSearchOutcome> => {
    clearDebounce();
    cancelPending();
    return runSearch(query);
  }, [cancelPending, clearDebounce, query, runSearch]);

  const selectSuggestion = useCallback(
    (suggestion: AddressSuggestion) => {
      clearDebounce();
      cancelPending();
      setQueryState(suggestion.label);
      setSuggestions([]);
      setOpen(false);
      setError(null);
      setActiveIndex(-1);
    },
    [cancelPending, clearDebounce],
  );

  const close = useCallback(() => {
    clearDebounce();
    cancelPending();
    setOpen(false);
    setActiveIndex(-1);
  }, [cancelPending, clearDebounce]);

  const openSuggestions = useCallback(() => {
    if (suggestions.length > 0 || loading || error !== null) setOpen(true);
  }, [suggestions.length, loading, error]);

  return {
    query,
    setQuery,
    suggestions,
    open,
    loading,
    error,
    activeIndex,
    setActiveIndex,
    openSuggestions,
    searchNow,
    selectSuggestion,
    close,
  };
}
