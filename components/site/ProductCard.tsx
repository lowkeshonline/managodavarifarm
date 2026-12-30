"use client";

import Image from "next/image";
import { Plus, Tag } from "lucide-react";
import { QuantityStepper } from "@/components/site/QuantityStepper";
import { addToCart, setCartQuantity, useCartLines } from "@/lib/cart-store";
import { formatMessage } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import {
  translateProductBadge,
  translateProductDescription,
  translateProductName,
} from "@/lib/i18n/dynamic";
import { cn, formatINR } from "@/lib/format";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  acceptingOrders: boolean;
  className?: string;
}

export function ProductCard({ product, acceptingOrders, className }: ProductCardProps) {
  const { locale, t } = useI18n();
  const lines = useCartLines();
  const quantity = lines.find((line) => line.productId === product.id)?.quantity ?? 0;
  const available = product.isActive && acceptingOrders;
  const productName = translateProductName(product.name, product.slug, locale);
  const productDescription = translateProductDescription(
    product.description,
    product.slug,
    locale,
  );
  const pack = formatMessage(t.common.packLabel, { count: product.packSize });
  const displayName = `${productName} (${pack})`;
  const pricePerEggPaise = Math.round(product.pricePaise / product.packSize);
  const badges = product.badges ?? [];

  return (
    <article className={cn("product-card", !available && "is-unavailable", className)}>
      <div className="product-media">
        <Image
          src={product.imageUrl}
          alt={formatMessage(t.product.imageAlt, { name: productName, pack })}
          width={520}
          height={388}
          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 380px"
          className="product-img"
          unoptimized={product.imageUrl.startsWith("http")}
        />
        <span className="product-price-egg">
          <Tag size={13} aria-hidden="true" />
          <span>
            <span className="product-price-egg-label">{t.product.pricePerEgg}</span>
            <strong>{formatINR(pricePerEggPaise)}</strong>
          </span>
        </span>
      </div>

      <div className="product-body">
        <div className="product-heading">
          <h3 className="product-name">{productName}</h3>
          <p className="product-meta">
            <span>{pack}</span>
            <span aria-hidden="true">·</span>
            <span className={cn("stock-label", available ? "is-in-stock" : "is-out")}>
              <span className="stock-dot" aria-hidden="true" />
              {product.isActive
                ? acceptingOrders
                  ? t.product.inStock
                  : t.product.orderingPaused
                : t.product.soldOut}
            </span>
          </p>
        </div>

        {badges.length > 0 ? (
          <ul className="product-labels" aria-label={t.product.labelsAria}>
            {badges.map((badge) => (
              <li key={badge} className="product-label">
                {translateProductBadge(badge, locale)}
              </li>
            ))}
          </ul>
        ) : null}

        <p className="product-desc">{productDescription}</p>

        <div className="product-footer">
          <div className="product-price">
            <span className="price">{formatINR(product.pricePaise)}</span>
            <span className="price-note">{t.product.perPack}</span>
          </div>

          {!product.isActive ? (
            <button type="button" className="btn btn-subtle btn-product" disabled>
              {t.product.soldOutButton}
            </button>
          ) : !acceptingOrders ? (
            <button type="button" className="btn btn-subtle btn-product" disabled>
              {t.product.orderingPausedButton}
            </button>
          ) : quantity > 0 ? (
            <QuantityStepper
              value={quantity}
              min={0}
              max={20}
              onChange={(next) => setCartQuantity(product.id, next)}
              label={displayName}
              className="product-stepper"
            />
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-product"
              onClick={() => addToCart(product.id)}
              aria-label={formatMessage(t.product.addToCartAria, { name: displayName })}
            >
              {t.product.addToCart}
              <Plus size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
