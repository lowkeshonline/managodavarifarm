import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { StoreSettings } from "@/lib/types";
import { InstagramIcon } from "@/components/site/InstagramIcon";

interface SiteFooterProps {
  settings: StoreSettings;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, "")}`;
  const instagramHandle = settings.instagram
    ? `@${settings.instagram.replace(/\/+$/, "").split("/").pop()}`
    : "";
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="footer-logo-chip" aria-label="Mana Godavari Farm — home">
              <Image
                src="/images/mana-godavari-farm-logo.png"
                alt="Mana Godavari Farm"
                width={756}
                height={383}
                className="footer-logo"
              />
            </Link>
            <p className="footer-about">
              A local farm from the Godavari delta, bringing you fresh, natural country eggs
              with honest care — from our hens to your home.
            </p>
            <p className="footer-tagline">{settings.tagline}</p>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">Explore</h3>
            <ul className="footer-list">
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="/eggs">Our Eggs</Link>
              </li>
              <li>
                <Link href="/#about">About Our Farm</Link>
              </li>
              <li>
                <Link href="/cart">Your Cart</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">Help</h3>
            <ul className="footer-list">
              <li>
                <Link href="/track">Track Your Order</Link>
              </li>
              <li>
                <Link href="/support">Contact &amp; Support</Link>
              </li>
              <li>
                <Link href="/support#faq">Delivery &amp; Payment FAQs</Link>
              </li>
              <li>
                <Link href="/support#support-form">Report a Payment Issue</Link>
              </li>
              <li>
                <a href={phoneHref}>{settings.phone}</a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">Visit &amp; Delivery</h3>
            <ul className="footer-contact">
              <li>
                <MapPin size={17} aria-hidden="true" />
                <span>{settings.address}</span>
              </li>
              <li>
                <Phone size={17} aria-hidden="true" />
                <span>
                  <a href={phoneHref}>{settings.phone}</a>
                </span>
              </li>
              <li>
                <Mail size={17} aria-hidden="true" />
                <span>
                  <a href={`mailto:${settings.email}`}>{settings.email}</a>
                </span>
              </li>
              {settings.instagram ? (
                <li>
                  <InstagramIcon />
                  <span>
                    <a href={settings.instagram} target="_blank" rel="noopener noreferrer">
                      {instagramHandle}
                    </a>
                  </span>
                </li>
              ) : null}
            </ul>
            <p className="footer-delivery-note">
              <strong>Delivering to:</strong> {settings.deliveryAreas}
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} {settings.brandName}. Made with care in Andhra Pradesh.
          </p>
          <div className="footer-bottom-links">
            <Link href="/admin/login">Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
