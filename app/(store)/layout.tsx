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
        (
          <div className="announcement-bar" role="note">
            <span className="announcement-dot" aria-hidden="true" />
            <a href="https://www.lowkesh.me/" target="_blank" rel="noopener noreferrer">Want a website like this for your business? Contact the developer</a>
          </div>
        )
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
