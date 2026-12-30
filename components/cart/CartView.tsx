"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Egg, ShieldCheck, ShoppingBasket, Trash2, Truck } from "lucide-react";
import { QuantityStepper } from "@/components/site/QuantityStepper";
import {
  removeFromCart,
  setCartQuantity,
  useCartLines,
  useCartReady,
} from "@/lib/cart-store";
import {
  availableCartLines,
  cartItemCount,
  cartSubtotalPaise,
  resolveCartLines,
} from "@/lib/cart-pricing";
import { cn, formatINR } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import { formatMessage } from "@/lib/i18n/config";
import {
  translateDeliveryAreas,
  translateDeliveryEstimate,
  translateProductName,
} from "@/lib/i18n/dynamic";
import type { Product, StoreSettings } from "@/lib/types";

interface CartViewProps {
  products: Product[];
  settings: StoreSettings;
}

export function CartView({ products, settings }: CartViewProps) {
  const { locale, t } = useI18n();
  const ready = useCartReady();
  const lines = useCartLines();

  if (!ready) {
    return (
      <div className="page-shell cart-page">
        <div className="container">
          <div className="page-heading">
            <div>
              <span className="section-kicker">{t.cart.loadingKicker}</span>
              <h1>{t.cart.title}</h1>
              <p>{t.cart.lead}</p>
            </div>
          </div>
          <div className="cart-loading" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            {t.cart.loading}
          </div>
        </div>
      </div>
    );
  }

  const resolved = resolveCartLines(products, lines);
  const available = availableCartLines(resolved);
  const itemCount = cartItemCount(resolved);
  const subtotalPaise = cartSubtotalPaise(resolved);
  const deliveryFeePaise = available.length > 0 ? Math.max(0, settings.deliveryFeePaise) : 0;
  const totalPaise = subtotalPaise + deliveryFeePaise;
  const hasUnavailable = resolved.some((line) => line.unavailable);
  const canCheckout = available.length > 0 && settings.acceptingOrders;

  if (resolved.length === 0) {
    return (
      <div className="page-shell cart-page">
        <div className="container">
          <div className="empty-cart-card">
            <span className="empty-cart-icon" aria-hidden="true">
              <ShoppingBasket size={34} />
            </span>
            <span className="section-kicker">{t.cart.emptyKicker}</span>
            <h1>{t.cart.emptyTitle}</h1>
            <p>{t.cart.emptyText}</p>
            <Link href="/eggs" className="btn btn-primary btn-lg">
              {t.common.browseEggs}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell cart-page">
      <div className="container">
        <div className="page-heading">
          <div>
            <span className="section-kicker">{t.cart.loadingKicker}</span>
            <h1>{t.cart.title}</h1>
            <p>{t.cart.lead}</p>
          </div>
          <Link href="/eggs" className="text-link">
            {t.cart.addMore}
          </Link>
        </div>

        <div className="cart-layout">
          <div className="cart-main">
            <ul className="cart-list" aria-label={t.cart.itemsAria}>
              {resolved.map((line) => {
                const { product, quantity, unavailable } = line;
                const packText = product
                  ? formatMessage(t.common.packLabel, { count: product.packSize })
                  : "";
                const productName = product
                  ? translateProductName(product.name, product.slug, locale)
                  : t.cart.unavailableItem;
                const name = product ? `${productName} (${packText})` : t.cart.unavailableItem;
                return (
                  <li
                    key={line.productId}
                    className={cn("cart-item", unavailable && "is-unavailable")}
                  >
                    <div className="cart-item-media">
                      {product ? (
                        <Image
                          src={product.imageUrl}
                          alt={formatMessage(t.cart.imageAlt, {
                            name: productName,
                            pack: packText,
                          })}
                          width={120}
                          height={90}
                          sizes="120px"
                          className="cart-item-img"
                          unoptimized={product.imageUrl.startsWith("http")}
                        />
                      ) : (
                        <span className="cart-item-placeholder" aria-hidden="true">
                          <Egg size={26} />
                        </span>
                      )}
                    </div>

                    <div className="cart-item-info">
                      <h2 className="cart-item-name">{name}</h2>
                      {product ? (
                        <p className="cart-item-meta">
                          {formatMessage(t.cart.itemMeta, {
                            pack: packText,
                            price: formatINR(product.pricePaise),
                          })}
                        </p>
                      ) : (
                        <p className="cart-item-meta">{t.cart.noLongerInCatalog}</p>
                      )}
                      {!product ? null : unavailable ? (
                        <span className="badge badge-danger">{t.cart.noLongerAvailable}</span>
                      ) : (
                        <span className="badge badge-success">
                          <span className="badge-dot" aria-hidden="true" />
                          {t.cart.inStock}
                        </span>
                      )}
                    </div>

                    <div className="cart-item-controls">
                      <QuantityStepper
                        value={quantity}
                        min={1}
                        max={20}
                        onChange={(next) => setCartQuantity(line.productId, next)}
                        label={name}
                        disabled={Boolean(unavailable)}
                      />
                      <button
                        type="button"
                        className="icon-btn cart-remove-btn"
                        onClick={() => removeFromCart(line.productId)}
                        aria-label={formatMessage(t.cart.removeAria, { name })}
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="cart-item-total">
                      {unavailable ? "—" : formatINR(line.lineTotalPaise)}
                    </div>
                  </li>
                );
              })}
            </ul>

            {hasUnavailable ? (
              <div className="notice notice-warning" role="status">
                {t.cart.unavailableNotice}
              </div>
            ) : null}

            <div className="delivery-note">
              <span className="delivery-note-icon" aria-hidden="true">
                <Truck size={20} />
              </span>
              <div>
                <strong>{t.cart.deliveryTitle}</strong>
                <span>
                  {formatMessage(t.cart.deliveryMeta, {
                    areas: translateDeliveryAreas(settings.deliveryAreas, locale),
                    estimate: translateDeliveryEstimate(settings.deliveryEstimate, locale),
                  })}
                </span>
              </div>
            </div>
          </div>

          <aside className="summary-card" aria-label={t.cart.summaryAria}>
            <h2 className="summary-title">{t.cart.summaryTitle}</h2>
            <dl className="summary-rows">
              <div className="summary-row">
                <dt>
                  {formatMessage(t.common.itemsCount, {
                    count: itemCount,
                    unit: itemCount === 1 ? t.common.packSingular : t.common.packPlural,
                  })}
                </dt>
                <dd>{formatINR(subtotalPaise)}</dd>
              </div>
              <div className="summary-row">
                <dt>{t.common.delivery}</dt>
                <dd className={deliveryFeePaise === 0 ? "free-text" : undefined}>
                  {deliveryFeePaise === 0 ? t.common.free : formatINR(deliveryFeePaise)}
                </dd>
              </div>
            </dl>
            <div className="summary-total">
              <span>{t.common.total}</span>
              <strong>{formatINR(totalPaise)}</strong>
            </div>

            {!settings.acceptingOrders ? (
              <p className="summary-warning" role="status">
                {t.cart.pausedWarning}
              </p>
            ) : null}

            {canCheckout ? (
              <Link href="/checkout" className="btn btn-primary btn-block btn-lg">
                {t.cart.proceed}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            ) : (
              <button type="button" className="btn btn-primary btn-block btn-lg" disabled>
                {t.cart.proceed}
              </button>
            )}

            <p className="summary-note">
              <ShieldCheck size={15} aria-hidden="true" />
              {t.cart.summaryNote}
            </p>
            <Link href="/eggs" className="summary-continue">
              {t.cart.continueShopping}
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
