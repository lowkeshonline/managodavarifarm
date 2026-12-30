import "server-only";

import { cookies } from "next/headers";

import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  isLocale,
  readLocaleFromCookieHeader,
  type Locale,
} from "./config";
import { en, type Messages } from "./en";
import { te } from "./te";

const DICTIONARIES: Record<Locale, Messages> = {
  en,
  te,
};

export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale];
}

export async function hasLocaleCookie(): Promise<boolean> {
  const cookieStore = await cookies();
  return isLocale(cookieStore.get(LOCALE_COOKIE)?.value);
}

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const value = cookieStore.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getI18n(): Promise<{
  locale: Locale;
  t: Messages;
  hasCookie: boolean;
}> {
  const cookieStore = await cookies();
  const value = cookieStore.get(LOCALE_COOKIE)?.value;
  const hasCookie = isLocale(value);
  const locale = hasCookie ? value : DEFAULT_LOCALE;
  return {
    locale,
    t: getMessages(locale),
    hasCookie,
  };
}

export function getRequestLocale(request: Request): Locale {
  return readLocaleFromCookieHeader(request.headers.get("cookie")) ?? DEFAULT_LOCALE;
}
