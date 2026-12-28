import type { CartLine } from "./cart-store";
import type { Product } from "./types";

export interface ResolvedCartLine {
  productId: string;
  /** Null when a persisted cart line points to a product that no longer exists. */
  product: Product | null;
  quantity: number;
  lineTotalPaise: number;
  /** True when the product is missing or has been deactivated in admin. */
  unavailable: boolean;
}

export function resolveCartLines(
  products: Product[],
  lines: CartLine[],
): ResolvedCartLine[] {
  const productsById = new Map(products.map((product) => [product.id, product]));
  return lines.map((line) => {
    const product = productsById.get(line.productId) ?? null;
    const unavailable = !product || !product.isActive;
    return {
      productId: line.productId,
      product,
      quantity: line.quantity,
      lineTotalPaise:
        product && !unavailable ? product.pricePaise * line.quantity : 0,
      unavailable,
    };
  });
}

export type AvailableCartLine = Omit<ResolvedCartLine, "product"> & { product: Product };

export function availableCartLines(resolved: ResolvedCartLine[]): AvailableCartLine[] {
  return resolved.filter(
    (line): line is AvailableCartLine => !line.unavailable && line.product !== null,
  );
}

export function cartItemCount(resolved: ResolvedCartLine[]): number {
  return availableCartLines(resolved).reduce((total, line) => total + line.quantity, 0);
}

export function cartSubtotalPaise(resolved: ResolvedCartLine[]): number {
  return availableCartLines(resolved).reduce(
    (total, line) => total + line.lineTotalPaise,
    0,
  );
}
