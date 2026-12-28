import { getStore } from "@/lib/store";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

export const dynamic = "force-dynamic";

export default async function StoreLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const store = getStore();
  const settings = await store.getSettings();

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      {settings.acceptingOrders ? (
        settings.announcement ? (
          <div className="announcement-bar" role="note">
            <span className="announcement-dot" aria-hidden="true" />
            {settings.announcement}
          </div>
        ) : null
      ) : (
        <div className="announcement-bar announcement-bar-warning" role="note">
          We&apos;re not accepting new orders right now. Please check back soon or reach out
          for help.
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
  );
}
