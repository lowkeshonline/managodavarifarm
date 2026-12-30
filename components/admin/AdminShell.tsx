"use client";

import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import {
  ClipboardList,
  CreditCard,
  Egg,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Store,
  X,
} from "lucide-react";
import { signOutAction } from "@/app/admin/actions";
import { cn } from "@/lib/format";

function NavLinkPending() {
  const { pending } = useLinkStatus();
  return (
    <span
      className={cn("admin-nav-pending", pending && "is-pending")}
      aria-hidden="true"
    />
  );
}

function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="admin-side-btn admin-side-btn-danger" disabled={pending}>
      <LogOut size={16} aria-hidden="true" />
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", Icon: ClipboardList, exact: false },
  { href: "/admin/payments", label: "Payments", Icon: CreditCard, exact: false },
  { href: "/admin/support", label: "Support", Icon: MessageSquare, exact: false },
  { href: "/admin/products", label: "Products", Icon: Egg, exact: false },
  { href: "/admin/settings", label: "Settings", Icon: Settings, exact: false },
] as const;

interface AdminShellProps {
  email: string;
  demoMode: boolean;
  children: ReactNode;
}

export function AdminShell({ email, demoMode, children }: AdminShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="admin-shell">
      <aside
        id="admin-sidebar"
        className={cn("admin-sidebar", menuOpen && "is-open")}
        aria-label="Admin navigation"
      >
        <div className="admin-sidebar-head">
          <Link href="/admin" className="admin-brand" onClick={() => setMenuOpen(false)}>
            <Image
              src="/images/mana-godavari-farm-logo.png"
              alt="Mana Godavari Farm"
              width={756}
              height={383}
              className="admin-brand-logo"
            />
          </Link>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <span className="admin-panel-tag">Farm Admin Panel</span>

        <nav className="admin-nav" aria-label="Admin sections">
          {NAV_ITEMS.map(({ href, label, Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                className={cn("admin-nav-link", active && "is-active")}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
                <NavLinkPending />
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-foot">
          {demoMode ? (
            <p className="admin-demo-note">
              <span className="admin-demo-dot" aria-hidden="true" />
              Demo mode · data saved locally
            </p>
          ) : null}

          <div className="admin-user">
            <span className="admin-user-avatar" aria-hidden="true">
              {email.slice(0, 1).toUpperCase()}
            </span>
            <span className="admin-user-email" title={email}>
              {email}
            </span>
          </div>

          <Link href="/" target="_blank" rel="noopener noreferrer" className="admin-side-btn">
            <Store size={16} aria-hidden="true" />
            View store
            <ExternalLink size={13} aria-hidden="true" />
          </Link>

          <form action={signOutAction}>
            <SignOutButton />
          </form>
        </div>
      </aside>

      {menuOpen ? (
        <button
          type="button"
          className="admin-sidebar-overlay"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="admin-main">
        <header className="admin-mobile-bar">
          <Link href="/admin" className="admin-mobile-brand" aria-label="Admin dashboard">
            <Image
              src="/images/mana-godavari-farm-logo.png"
              alt="Mana Godavari Farm"
              width={756}
              height={383}
              className="admin-brand-logo"
            />
          </Link>
          <button
            type="button"
            className="admin-mobile-menu"
            onClick={() => setMenuOpen(true)}
            aria-label="Open admin menu"
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
          >
            <Menu size={21} aria-hidden="true" />
          </button>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
