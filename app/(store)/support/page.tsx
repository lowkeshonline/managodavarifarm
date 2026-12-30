import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageCircle, Phone, Plus } from "lucide-react";
import { SupportForm } from "@/components/support/SupportForm";
import { getOrderById } from "@/lib/orders";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Contact & Support",
  description:
    "Questions about your egg order, UPI payment or delivery? Contact Mana Godavari Farm by phone, WhatsApp, email, Instagram or the support form.",
};

interface SupportPageProps {
  searchParams: Promise<{ order?: string | string[] }>;
}

export default async function SupportPage({ searchParams }: SupportPageProps) {
  const store = getStore();
  const [settings, query] = await Promise.all([store.getSettings(), searchParams]);

  const orderId = typeof query.order === "string" ? query.order : "";
  const order = orderId ? await getOrderById(orderId).catch(() => null) : null;
  const defaultMessage = order
    ? `Hi, I need help with my order ${order.orderNumber}. `
    : undefined;

  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, "")}`;
  const instagramHandle = settings.instagram
    ? `@${settings.instagram.replace(/\/+$/, "").split("/").pop()}`
    : "";
  const faqs = [
    {
      question: "How do I pay for my order?",
      answer:
        "After checkout you'll land on a payment page with a QR code for the exact amount. Open PhonePe, Google Pay, Paytm, BHIM or any UPI app, tap Scan and point at the QR. On the same phone, tap Save QR code and scan it from your gallery, or copy the farm's UPI ID and pay it from inside your UPI app. Once paid, submit the UPI reference (UTR) number from your payment app so our team can verify it.",
    },
    {
      question: "Is my payment marked as paid automatically?",
      answer:
        "No. Returning to this website from PhonePe or any UPI app never marks an order as paid. Every payment is checked by our team against our farm's UPI account, and only then is your order confirmed. You can follow the status on your order page at any time.",
    },
    {
      question: "Do I need to create an account?",
      answer:
        "No account or password is needed. Just enter your name, mobile number and delivery location at checkout. Save your order link to check the status later.",
    },
    {
      question: "Where do you deliver and how long does it take?",
      answer: `We currently deliver to Rajahmundry, Kakinada and selected areas in Hyderabad. ${settings.deliveryEstimate}.`,
    },
    {
      question: "My money was debited but the payment shows pending or failed. What should I do?",
      answer:
        "If a payment fails and money is deducted from your account, don't worry — in most cases, the amount is automatically credited back to your account. If the payment succeeds but your order is rejected, please contact us through the support page, give us a call or message us on WhatsApp. We will refund your money within 24 hours.",
    },
    {
      question: "Can I change or cancel my order after placing it?",
      answer:
        "Yes, as long as your order hasn't been dispatched yet. Call or WhatsApp us as soon as possible with your order number. Once an order is out for delivery, changes may not be possible.",
    },
    {
      question: "Is cash on delivery available?",
      answer:
        "Not at the moment — we accept UPI payments only (PhonePe, Google Pay, Paytm, BHIM or any bank UPI app). This keeps our deliveries contactless and our prices honest.",
    },
    {
      question: "Do you take bulk, festival or regular weekly orders?",
      answer: `Absolutely. For family functions, festivals, bakeries or weekly subscriptions, call us at ${settings.phone} or send a message using the form with your requirement and delivery date.`,
    },
  ];

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero-inner">
          <span className="eyebrow-pill">
            <MessageCircle size={15} aria-hidden="true" />
            We&apos;re here to help
          </span>
          <h1 className="page-hero-title">Contact &amp; Support</h1>
          <p className="page-hero-lead">
            Questions about an order, payment or delivery?
          </p>
          <p className="page-hero-text">
            A real person from our farm team will get back to you. For anything urgent, a quick
            call or WhatsApp is the fastest way to reach us.
          </p>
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
                <h2>Call or WhatsApp</h2>
                <strong>{settings.phone}</strong>
                <p>Fastest for order updates and payment queries.</p>
              </div>
            </a>

            <a href={`mailto:${settings.email}`} className="support-contact-card">
              <span className="support-contact-icon support-contact-icon-sage" aria-hidden="true">
                <Mail size={22} />
              </span>
              <div>
                <h2>Email us</h2>
                <strong>{settings.email}</strong>
                <p>We usually reply within a day.</p>
              </div>
            </a>

          </div>

          <div className="support-layout">
            <div className="support-form-card" id="support-form">
              <span className="section-kicker">Send a message</span>
              <h2>How can we help?</h2>
              <p className="support-form-lead">
                Fill in the form and our team will get back to you on your mobile number or by
                email.
              </p>
              {order ? (
                <p className="support-order-note">
                  We&apos;ve added your order <strong>{order.orderNumber}</strong> to the
                  message below — just add your question.
                </p>
              ) : null}
              <SupportForm
                defaultSubject={order ? "Payment or UTR issue" : undefined}
                defaultMessage={defaultMessage}
              />
            </div>

            <div className="support-faq" id="faq">
              <span className="section-kicker">Quick answers</span>
              <h2>Frequently Asked Questions</h2>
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
                Can&apos;t find what you need? Call us at{" "}
                <a href={phoneHref} className="text-link">
                  {settings.phone}
                </a>{" "}
                or{" "}
                <Link href="/eggs" className="text-link">
                  browse our eggs
                </Link>
                .{" "}
                {settings.instagram ? (
                  <>
                    Follow us on{" "}
                    <a
                      href={settings.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link"
                    >
                      Instagram
                    </a>
                    {instagramHandle ? ` (${instagramHandle})` : ""}.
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
