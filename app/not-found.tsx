import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Egg } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <main className="not-found">
      <div className="not-found-card">
        <Image
          src="/images/mana-godavari-farm-logo.png"
          alt={t.nav.logoAlt}
          width={756}
          height={383}
          className="not-found-logo"
        />
        <span className="icon-badge icon-badge-lg" aria-hidden="true">
          <Egg size={30} />
        </span>
        <p className="not-found-code">{t.notFound.code}</p>
        <h1 className="not-found-title">{t.notFound.title}</h1>
        <p className="not-found-text">{t.notFound.text}</p>
        <div className="not-found-actions">
          <Link href="/" className="btn btn-primary">
            <ArrowLeft size={16} aria-hidden="true" />
            {t.notFound.backHome}
          </Link>
          <Link href="/eggs" className="btn btn-outline">
            {t.notFound.browseEggs}
          </Link>
        </div>
      </div>
    </main>
  );
}
