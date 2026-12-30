"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Menu, ShoppingBasket, X } from "lucide-react";
import { useCartCount, useCartReady } from "@/lib/cart-store";
import { formatMessage } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { LanguageSwitcher } from "@/components/site/LanguageSwitcher";
import { cn } from "@/lib/format";
import { InstagramIcon } from "@/components/site/InstagramIcon";

interface SiteHeaderProps {
  acceptingOrders: boolean;
  instagramUrl?: string;
}

export function SiteHeader({ acceptingOrders, instagramUrl }: SiteHeaderProps) {
  const pathname = usePathname();
  const { locale, t, setLocale } = useI18n();
  const cartCount = useCartCount();
  const cartReady = useCartReady();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/eggs", label: t.nav.ourEggs },
    { href: "/track", label: t.nav.trackOrder },
    { href: "/#about", label: t.nav.aboutUs },
    { href: "/support", label: t.nav.support },
  ] as const;

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/eggs") return pathname.startsWith("/eggs");
    if (href === "/track") return pathname.startsWith("/track");
    if (href === "/support") return pathname.startsWith("/support");
    return false;
  };

  const orderHref = acceptingOrders ? "/eggs" : "/support";
  const orderLabel = acceptingOrders ? t.common.orderNow : t.common.contactUs;
  const cartAria = cartReady
    ? cartCount === 0
      ? t.nav.cartAriaEmpty
      : formatMessage(t.nav.cartAriaWithCount, {
          count: cartCount,
          unit: cartCount === 1 ? t.common.itemSingular : t.common.itemPlural,
        })
    : t.nav.cartAriaEmpty;

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link
          href="/"
          className="brand"
          aria-label={t.nav.logoAria}
          onClick={() => setMenuOpen(false)}
        >
          <Image
            src="/images/mana-godavari-farm-logo.png"
            alt={t.nav.logoAlt}
            width={756}
            height={383}
            priority
            className="brand-logo"
          />
        </Link>

        <LanguageSwitcher
          locale={locale}
          onChange={setLocale}
          className="lang-switcher-center"
        />

        <nav className="desktop-nav" aria-label={t.nav.primaryAria}>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn("nav-link", isActive(link.href) && "is-active")}
              aria-current={isActive(link.href) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
          {instagramUrl ? (
            <a
              href={instagramUrl}
              className="nav-link nav-icon-link"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.nav.instagramAria}
              title={t.nav.instagram}
            >
              <InstagramIcon size={18} />
            </a>
          ) : null}
          <LanguageSwitcher locale={locale} onChange={setLocale} />
        </nav>

        <div className="header-actions">
          <Link
            href="/cart"
            className="cart-link"
            aria-label={cartAria}
            onClick={() => setMenuOpen(false)}
          >
            <ShoppingBasket size={21} aria-hidden="true" />
            <span className="cart-link-label">{t.nav.cart}</span>
            {cartReady && cartCount > 0 ? (
              <span className="cart-count" aria-hidden="true">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>

          <Link href={orderHref} className="btn btn-primary btn-sm header-order-btn">
            {orderLabel}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>

          <button
            type="button"
            className="menu-toggle"
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="mobile-nav" className={cn("mobile-nav", menuOpen && "is-open")}>
        <nav className="container mobile-nav-inner" aria-label={t.nav.mobileAria}>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn("mobile-nav-link", isActive(link.href) && "is-active")}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          {instagramUrl ? (
            <a
              href={instagramUrl}
              className="mobile-nav-link mobile-nav-instagram"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.nav.instagramAria}
              onClick={() => setMenuOpen(false)}
            >
              <InstagramIcon size={18} />
              {t.nav.instagram}
            </a>
          ) : null}
          <Link
            href={orderHref}
            className="btn btn-primary mobile-nav-cta"
            onClick={() => setMenuOpen(false)}
          >
            {orderLabel}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
