import { getStore } from "@/lib/store";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { LanguagePrompt } from "@/components/site/LanguagePrompt";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

export const dynamic = "force-dynamic";

export default async function StoreLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const store = getStore();
  const [{ locale, t, hasCookie }, settings] = await Promise.all([
    getI18n(),
    store.getSettings(),
  ]);

  return (
    <I18nProvider locale={locale} messages={t}>
      <div className="site-shell">
        <a className="skip-link" href="#main-content">
          {t.common.skipToMain}
        </a>
        {settings.acceptingOrders ? (
          (
            <div className="announcement-bar" role="note">
              <span className="announcement-dot" aria-hidden="true" />
              <a href="https://www.lowkesh.me/" target="_blank" rel="noopener noreferrer">Want a website like this for your business? Contact the developer</a>
            </div>
          )
        ) : (
          <div className="announcement-bar announcement-bar-warning" role="note">
            {t.common.pausedBanner}
          </div>
        )}
        <SiteHeader
          acceptingOrders={settings.acceptingOrders}
          instagramUrl={settings.instagram}
        />
        <main id="main-content" className="site-main">
          {children}
        </main>
        <SiteFooter settings={settings} />
      </div>
      <LanguagePrompt openInitially={!hasCookie} />
    </I18nProvider>
  );
}
