"use client";

import Image from "next/image";
import { Egg, Plus } from "lucide-react";
import { QuantityStepper } from "@/components/site/QuantityStepper";
import { addToCart, setCartQuantity, useCartLines } from "@/lib/cart-store";
import { cn, formatINR, packLabel } from "@/lib/format";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  acceptingOrders: boolean;
  className?: string;
}

export function ProductCard({ product, acceptingOrders, className }: ProductCardProps) {
  const lines = useCartLines();
  const quantity = lines.find((line) => line.productId === product.id)?.quantity ?? 0;
  const available = product.isActive && acceptingOrders;
  const displayName = `${product.name} (${packLabel(product.packSize)})`;

  return (
    <article className={cn("product-card", !available && "is-unavailable", className)}>
      <div className="product-media">
        <Image
          src={product.imageUrl}
          alt={`${product.name} — ${packLabel(product.packSize)} of farm fresh country eggs`}
          width={520}
          height={388}
          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 380px"
          className="product-img"
          unoptimized={product.imageUrl.startsWith("http")}
        />
        {product.badge ? <span className="product-badge">{product.badge}</span> : null}
        <span className="product-pack-tag">
          <Egg size={14} aria-hidden="true" />
          {packLabel(product.packSize)}
        </span>
      </div>

      <div className="product-body">
        <div className="product-heading">
          <h3 className="product-name">{product.name}</h3>
          <p className="product-meta">
            <span>{packLabel(product.packSize)}</span>
            <span aria-hidden="true">·</span>
            <span className={cn("stock-label", available ? "is-in-stock" : "is-out")}>
              <span className="stock-dot" aria-hidden="true" />
              {product.isActive ? (acceptingOrders ? "In stock" : "Ordering paused") : "Sold out"}
            </span>
          </p>
        </div>

        <p className="product-desc">{product.description}</p>

        <div className="product-footer">
          <div className="product-price">
            <span className="price">{formatINR(product.pricePaise)}</span>
            <span className="price-note">per pack</span>
          </div>

          {!product.isActive ? (
            <button type="button" className="btn btn-subtle btn-product" disabled>
              Sold Out
            </button>
          ) : !acceptingOrders ? (
            <button type="button" className="btn btn-subtle btn-product" disabled>
              Ordering Paused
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
              aria-label={`Add ${displayName} to cart`}
            >
              Add to Cart
              <Plus size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
