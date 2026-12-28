import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminSession } from "@/lib/admin-auth";
import "../admin.css";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) redirect("/admin");

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <Link href="/" className="admin-login-brand" aria-label="Mana Godavari Farm — home">
          <Image
            src="/images/mana-godavari-farm-logo.png"
            alt="Mana Godavari Farm"
            width={756}
            height={383}
            priority
            className="admin-login-logo"
          />
        </Link>

        <span className="admin-pill">
          <ShieldCheck size={14} aria-hidden="true" />
          Farm Admin Panel
        </span>
        <h1>Welcome back</h1>
        <p className="admin-login-lead">
          Sign in to manage orders, verify payments, update products and keep the storefront
          running smoothly.
        </p>

        <LoginForm />

        <Link href="/" className="admin-login-back">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to store
        </Link>
      </div>
    </main>
  );
}
