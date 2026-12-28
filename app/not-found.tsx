import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Egg } from "lucide-react";

export default function NotFound() {
  return (
    <main className="not-found">
      <div className="not-found-card">
        <Image
          src="/images/mana-godavari-farm-logo.png"
          alt="Mana Godavari Farm"
          width={756}
          height={383}
          className="not-found-logo"
        />
        <span className="icon-badge icon-badge-lg" aria-hidden="true">
          <Egg size={30} />
        </span>
        <p className="not-found-code">404</p>
        <h1 className="not-found-title">This page has rolled away.</h1>
        <p className="not-found-text">
          The page you&apos;re looking for doesn&apos;t exist or may have moved. Let&apos;s get
          you back to the fresh stuff.
        </p>
        <div className="not-found-actions">
          <Link href="/" className="btn btn-primary">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Home
          </Link>
          <Link href="/eggs" className="btn btn-outline">
            Browse Our Eggs
          </Link>
        </div>
      </div>
    </main>
  );
}
