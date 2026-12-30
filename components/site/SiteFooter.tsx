import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { StoreSettings } from "@/lib/types";
import { formatMessage } from "@/lib/i18n/config";
import {
  translateAddress,
  translateDeliveryAreas,
  translateSettingTagline,
} from "@/lib/i18n/dynamic";
import { getI18n } from "@/lib/i18n/server";
import { InstagramIcon } from "@/components/site/InstagramIcon";

interface SiteFooterProps {
  settings: StoreSettings;
}

export async function SiteFooter({ settings }: SiteFooterProps) {
  const { locale, t } = await getI18n();
  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, "")}`;
  const instagramHandle = settings.instagram
    ? `@${settings.instagram.replace(/\/+$/, "").split("/").pop()}`
    : "";
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="footer-logo-chip" aria-label={t.nav.logoAria}>
              <Image
                src="/images/mana-godavari-farm-logo.png"
                alt={t.nav.logoAlt}
                width={756}
                height={383}
                className="footer-logo"
              />
            </Link>
            <p className="footer-about">{t.footer.about}</p>
            <p className="footer-tagline">
              {translateSettingTagline(settings.tagline, locale)}
            </p>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">{t.footer.explore}</h3>
            <ul className="footer-list">
              <li>
                <Link href="/">{t.footer.home}</Link>
              </li>
              <li>
                <Link href="/eggs">{t.footer.ourEggs}</Link>
              </li>
              <li>
                <Link href="/#about">{t.footer.aboutOurFarm}</Link>
              </li>
              <li>
                <Link href="/cart">{t.footer.yourCart}</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">{t.footer.help}</h3>
            <ul className="footer-list">
              <li>
                <Link href="/track">{t.footer.trackYourOrder}</Link>
              </li>
              <li>
                <Link href="/support">{t.footer.contactAndSupport}</Link>
              </li>
              <li>
                <Link href="/support#faq">{t.footer.faqs}</Link>
              </li>
              <li>
                <Link href="/support#support-form">{t.footer.reportPaymentIssue}</Link>
              </li>
              <li>
                <a href={phoneHref}>{settings.phone}</a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">{t.footer.visitAndDelivery}</h3>
            <ul className="footer-contact">
              <li>
                <MapPin size={17} aria-hidden="true" />
                <span>{translateAddress(settings.address, locale)}</span>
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
              <strong>{t.footer.deliveringTo}</strong>{" "}
              {translateDeliveryAreas(settings.deliveryAreas, locale)}
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            {formatMessage(t.footer.copyright, {
              year: new Date().getFullYear(),
              brandName: settings.brandName,
            })}
          </p>
          <div className="footer-bottom-links">
            <Link href="/admin/login">{t.common.admin}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
