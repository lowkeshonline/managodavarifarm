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
import { cn, formatINR, packLabel } from "@/lib/format";
import type { Product, StoreSettings } from "@/lib/types";

interface CartViewProps {
  products: Product[];
  settings: StoreSettings;
}

export function CartView({ products, settings }: CartViewProps) {
  const ready = useCartReady();
  const lines = useCartLines();

  if (!ready) {
    return (
      <div className="page-shell cart-page">
        <div className="container">
          <div className="page-heading">
            <div>
              <span className="section-kicker">Almost there</span>
              <h1>Your Cart</h1>
              <p>Review your items before checkout.</p>
            </div>
          </div>
          <div className="cart-loading" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            Loading your cart…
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
            <span className="section-kicker">Your cart</span>
            <h1>Your cart is feeling light</h1>
            <p>
              Add a pack of fresh farm eggs and we&apos;ll bring them straight to your
              doorstep.
            </p>
            <Link href="/eggs" className="btn btn-primary btn-lg">
              Browse Our Eggs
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
            <span className="section-kicker">Almost there</span>
            <h1>Your Cart</h1>
            <p>Review your items before checkout.</p>
          </div>
          <Link href="/eggs" className="text-link">
            + Add more eggs
          </Link>
        </div>

        <div className="cart-layout">
          <div className="cart-main">
            <ul className="cart-list" aria-label="Cart items">
              {resolved.map((line) => {
                const { product, quantity, unavailable } = line;
                const name = product
                  ? `${product.name} (${packLabel(product.packSize)})`
                  : "Unavailable item";
                return (
                  <li
                    key={line.productId}
                    className={cn("cart-item", unavailable && "is-unavailable")}
                  >
                    <div className="cart-item-media">
                      {product ? (
                        <Image
                          src={product.imageUrl}
                          alt={`${product.name} — ${packLabel(product.packSize)}`}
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
                      <h2 className="cart-item-name">{product ? product.name : name}</h2>
                      {product ? (
                        <p className="cart-item-meta">
                          {packLabel(product.packSize)} · {formatINR(product.pricePaise)} per
                          pack
                        </p>
                      ) : (
                        <p className="cart-item-meta">This item is no longer in our catalog.</p>
                      )}
                      {!product ? null : unavailable ? (
                        <span className="badge badge-danger">No longer available</span>
                      ) : (
                        <span className="badge badge-success">
                          <span className="badge-dot" aria-hidden="true" />
                          In stock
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
                        aria-label={`Remove ${name} from cart`}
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
                Some items in your cart are no longer available and won&apos;t be included in
                your order. Remove them or continue with the available items.
              </div>
            ) : null}

            <div className="delivery-note">
              <span className="delivery-note-icon" aria-hidden="true">
                <Truck size={20} />
              </span>
              <div>
                <strong>Fresh local delivery</strong>
                <span>
                  {settings.deliveryAreas} · {settings.deliveryEstimate}
                </span>
              </div>
            </div>
          </div>

          <aside className="summary-card" aria-label="Order summary">
            <h2 className="summary-title">Order Summary</h2>
            <dl className="summary-rows">
              <div className="summary-row">
                <dt>
                  Items ({itemCount} {itemCount === 1 ? "pack" : "packs"})
                </dt>
                <dd>{formatINR(subtotalPaise)}</dd>
              </div>
              <div className="summary-row">
                <dt>Delivery</dt>
                <dd className={deliveryFeePaise === 0 ? "free-text" : undefined}>
                  {deliveryFeePaise === 0 ? "FREE" : formatINR(deliveryFeePaise)}
                </dd>
              </div>
            </dl>
            <div className="summary-total">
              <span>Total</span>
              <strong>{formatINR(totalPaise)}</strong>
            </div>

            {!settings.acceptingOrders ? (
              <p className="summary-warning" role="status">
                We&apos;re not accepting new orders right now. Please check back soon.
              </p>
            ) : null}

            {canCheckout ? (
              <Link href="/checkout" className="btn btn-primary btn-block btn-lg">
                Proceed to Checkout
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            ) : (
              <button type="button" className="btn btn-primary btn-block btn-lg" disabled>
                Proceed to Checkout
              </button>
            )}

            <p className="summary-note">
              <ShieldCheck size={15} aria-hidden="true" />
              No account needed. Pay via UPI on the next step.
            </p>
            <Link href="/eggs" className="summary-continue">
              Continue shopping
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
