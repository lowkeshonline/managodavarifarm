import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageCircle, Phone, Plus } from "lucide-react";
import { SupportForm } from "@/components/support/SupportForm";
import { formatMessage } from "@/lib/i18n/config";
import {
  translateDeliveryAreas,
  translateDeliveryEstimate,
} from "@/lib/i18n/dynamic";
import { getI18n } from "@/lib/i18n/server";
import { getOrderById } from "@/lib/orders";
import { getStore } from "@/lib/store";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.meta.support.title,
    description: t.meta.support.description,
  };
}

interface SupportPageProps {
  searchParams: Promise<{ order?: string | string[] }>;
}

export default async function SupportPage({ searchParams }: SupportPageProps) {
  const [{ t, locale }, store, query] = await Promise.all([
    getI18n(),
    Promise.resolve(getStore()),
    searchParams,
  ]);
  const settings = await store.getSettings();

  const orderId = typeof query.order === "string" ? query.order : "";
  const order = orderId ? await getOrderById(orderId).catch(() => null) : null;
  const defaultMessage = order
    ? formatMessage(t.support.defaultMessage, { orderNumber: order.orderNumber })
    : undefined;

  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, "")}`;
  const instagramHandle = settings.instagram
    ? `@${settings.instagram.replace(/\/+$/, "").split("/").pop()}`
    : "";
  const faqVars = {
    deliveryAreas: translateDeliveryAreas(
      "Rajahmundry, Kakinada and selected areas in Hyderabad",
      locale,
    ),
    deliveryEstimate: translateDeliveryEstimate(settings.deliveryEstimate, locale),
    phone: settings.phone,
  };
  const faqs = t.support.faqs.map((faq) => ({
    question: formatMessage(faq.question, faqVars),
    answer: formatMessage(faq.answer, faqVars),
  }));

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero-inner">
          <span className="eyebrow-pill">
            <MessageCircle size={15} aria-hidden="true" />
            {t.support.eyebrow}
          </span>
          <h1 className="page-hero-title">{t.support.title}</h1>
          <p className="page-hero-lead">{t.support.lead}</p>
          <p className="page-hero-text">{t.support.text}</p>
        </div>
      </section>

      <section className="section support-section">
        <div className="container">
          <div className="support-contact-grid">
            <a href={phoneHref} className="support-contact-card">
              <span className="support-contact-icon support-contact-icon-peach" aria-hidden="true">
                <Phone size={22} />
              </span>
              <div>
                <h2>{t.support.callTitle}</h2>
                <strong>{settings.phone}</strong>
                <p>{t.support.callText}</p>
              </div>
            </a>

            <a href={`mailto:${settings.email}`} className="support-contact-card">
              <span className="support-contact-icon support-contact-icon-sage" aria-hidden="true">
                <Mail size={22} />
              </span>
              <div>
                <h2>{t.support.emailTitle}</h2>
                <strong>{settings.email}</strong>
                <p>{t.support.emailText}</p>
              </div>
            </a>

          </div>

          <div className="support-layout">
            <div className="support-form-card" id="support-form">
              <span className="section-kicker">{t.support.formKicker}</span>
              <h2>{t.support.formTitle}</h2>
              <p className="support-form-lead">{t.support.formLead}</p>
              {order ? (
                <p className="support-order-note">
                  {t.support.orderNoteBefore}
                  <strong>{order.orderNumber}</strong>
                  {t.support.orderNoteAfter}
                </p>
              ) : null}
              <SupportForm
                defaultSubject={order ? "Payment or UTR issue" : undefined}
                defaultMessage={defaultMessage}
              />
            </div>

            <div className="support-faq" id="faq">
              <span className="section-kicker">{t.support.faqKicker}</span>
              <h2>{t.support.faqTitle}</h2>
              <div className="faq-list">
                {faqs.map((faq) => (
                  <details key={faq.question} name="support-faq" className="faq-item">
                    <summary>
                      <span>{faq.question}</span>
                      <Plus size={18} aria-hidden="true" className="faq-icon" />
                    </summary>
                    <p>{faq.answer}</p>
                  </details>
                ))}
              </div>
              <p className="support-faq-foot">
                {t.support.faqFootBefore}
                <a href={phoneHref} className="text-link">
                  {settings.phone}
                </a>
                {t.support.faqFootOr}
                <Link href="/eggs" className="text-link">
                  {t.support.faqFootBrowse}
                </Link>
                {t.support.faqFootAfter}
                {settings.instagram ? (
                  <>
                    {t.support.faqFollowBefore}
                    <a
                      href={settings.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link"
                    >
                      Instagram
                    </a>
                    {instagramHandle ? ` (${instagramHandle})` : ""}
                    {t.support.faqFollowAfter}
                  </>
                ) : null}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
