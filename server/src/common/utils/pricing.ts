/**
 * Applies a product's own discountPercent to its base price to get the
 * unit price actually charged. Used both when listing products and when
 * snapshotting OrderItem.price at order-creation time.
 */
export function computeFinalPrice(price: number, discountPercent: number): number {
  const final = price - Math.round((price * discountPercent) / 100);
  return Math.max(0, final);
}
