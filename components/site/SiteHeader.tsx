"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Menu, ShoppingBasket, X } from "lucide-react";
import { useCartCount, useCartReady } from "@/lib/cart-store";
import { cn } from "@/lib/format";
import { InstagramIcon } from "@/components/site/InstagramIcon";

interface SiteHeaderProps {
  acceptingOrders: boolean;
  instagramUrl?: string;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/eggs", label: "Our Eggs" },
  { href: "/track", label: "Track Order" },
  { href: "/#about", label: "About Us" },
  { href: "/support", label: "Support" },
] as const;

export function SiteHeader({ acceptingOrders, instagramUrl }: SiteHeaderProps) {
  const pathname = usePathname();
  const cartCount = useCartCount();
  const cartReady = useCartReady();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/eggs") return pathname.startsWith("/eggs");
    if (href === "/track") return pathname.startsWith("/track");
    if (href === "/support") return pathname.startsWith("/support");
    return false;
  };

  const orderHref = acceptingOrders ? "/eggs" : "/support";
  const orderLabel = acceptingOrders ? "Order Now" : "Contact Us";

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link
          href="/"
          className="brand"
          aria-label="Mana Godavari Farm — home"
          onClick={() => setMenuOpen(false)}
        >
          <Image
            src="/images/mana-godavari-farm-logo.png"
            alt="Mana Godavari Farm"
            width={756}
            height={383}
            priority
            className="brand-logo"
          />
        </Link>

        <nav className="desktop-nav" aria-label="Primary">
          {NAV_LINKS.map((link) => (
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
              aria-label="Mana Godavari Farm on Instagram (opens in a new tab)"
              title="Instagram"
            >
              <InstagramIcon size={18} />
            </a>
          ) : null}
        </nav>

        <div className="header-actions">
          <Link
            href="/cart"
            className="cart-link"
            aria-label={
              cartReady
                ? `Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`
                : "Cart"
            }
            onClick={() => setMenuOpen(false)}
          >
            <ShoppingBasket size={21} aria-hidden="true" />
            <span className="cart-link-label">Cart</span>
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
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="mobile-nav" className={cn("mobile-nav", menuOpen && "is-open")}>
        <nav className="container mobile-nav-inner" aria-label="Mobile">
          {NAV_LINKS.map((link) => (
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
              aria-label="Mana Godavari Farm on Instagram (opens in a new tab)"
              onClick={() => setMenuOpen(false)}
            >
              <InstagramIcon size={18} />
              Instagram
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
