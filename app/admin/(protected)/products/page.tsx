import { requireAdmin } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Image from "next/image";
import { ChevronDown, Egg } from "lucide-react";
import { AddProductButton } from "@/components/admin/AddProductButton";
import { ProductForm } from "@/components/admin/ProductForm";
import { formatINR, packLabel } from "@/lib/format";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Products" };

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await getStore().listProducts();
  const activeCount = products.filter((product) => product.isActive).length;

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <span className="admin-eyebrow">Catalog</span>
          <h1>Products</h1>
          <p>
            Manage egg packs, prices and availability. Changes go live on the storefront right
            away.
          </p>
        </div>
        <div className="admin-head-actions">
          <AddProductButton label="Add product" />
        </div>
      </header>

      <div className="admin-note-bar">
        <Egg size={17} aria-hidden="true" />
        <p>
          <strong>
            {activeCount} of {products.length}
          </strong>{" "}
          {products.length === 1 ? "pack is" : "packs are"} available to order. Prices are
          entered in Indian Rupees (₹) and stored in paise to avoid rounding errors.
        </p>
      </div>

      {products.length === 0 ? (
        <div className="admin-card">
          <div className="admin-empty">
            <span className="admin-empty-icon" aria-hidden="true">
              <Egg size={24} />
            </span>
            <strong>No products yet</strong>
            <p>Add your first egg pack below and it will appear on the storefront.</p>
            <AddProductButton label="Add your first product" />
          </div>
        </div>
      ) : (
        <div className="admin-products-grid">
          {products.map((product) => (
            <details key={product.id} className="admin-card admin-product-card">
              <summary className="admin-product-head admin-product-summary">
                <Image
                  src={product.imageUrl}
                  alt=""
                  width={104}
                  height={78}
                  className="admin-product-thumb"
                  unoptimized={product.imageUrl.startsWith("http")}
                />
                <span className="admin-product-meta">
                  <span className="admin-product-title" id={`product-${product.id}-title`}>
                    {product.name}{" "}
                    <span className="admin-product-pack">({packLabel(product.packSize)})</span>
                  </span>
                  <span className="admin-product-slug">/{product.slug}</span>
                  <span className="admin-product-tags">
                    {product.isActive ? (
                      <span className="admin-badge admin-badge-success">
                        <span className="admin-badge-dot" aria-hidden="true" />
                        Available
                      </span>
                    ) : (
                      <span className="admin-badge admin-badge-neutral">
                        <span className="admin-badge-dot" aria-hidden="true" />
                        Hidden
                      </span>
                    )}
                    <span className="admin-badge admin-badge-neutral">
                      {formatINR(product.pricePaise)}
                    </span>
                    {product.badges.map((badge) => (
                      <span key={badge} className="admin-badge admin-badge-info">
                        {badge}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="admin-product-toggle">
                  <span className="admin-product-toggle-label admin-product-toggle-open">
                    Close
                  </span>
                  <span className="admin-product-toggle-label admin-product-toggle-closed">
                    Edit
                  </span>
                  <ChevronDown size={16} aria-hidden="true" />
                </span>
              </summary>

              <div className="admin-product-form-wrap">
                <ProductForm product={product} />
              </div>
            </details>
          ))}
        </div>
      )}

      <details id="add-product" className="admin-card admin-product-card admin-add-product">
        <summary className="admin-product-head admin-product-summary">
          <span className="admin-product-meta">
            <span className="admin-product-title" id="add-product-title">
              Add a new product
            </span>
            <span className="admin-add-product-copy">
              Create another pack size or a new egg variety. It appears on the storefront as
              soon as you save it.
            </span>
          </span>
          <span className="admin-product-toggle">
            <span className="admin-product-toggle-label admin-product-toggle-open">Close</span>
            <span className="admin-product-toggle-label admin-product-toggle-closed">Add</span>
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </summary>
        <div className="admin-product-form-wrap">
          <ProductForm />
        </div>
      </details>
    </div>
  );
}
