import { requireAdmin } from "@/lib/admin-auth";
import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getStore().getSettings();

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <span className="admin-eyebrow">Store settings</span>
          <h1>Settings</h1>
          <p>
            Update your business information, delivery rules, ordering availability and UPI
            payment details.
          </p>
        </div>
      </header>

      <SettingsForm settings={settings} />
    </div>
  );
}
