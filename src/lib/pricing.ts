import { Product } from './types'

// Unit price for a given quantity: uses quantity tiers (1x, 2x, 3x+) when the product has them.
export function unitPrice(product: Product, quantity: number): number {
  const tiers = product.tiers
  if (!tiers?.length) return product.price
  return tiers[Math.min(Math.max(quantity, 1), tiers.length) - 1]
}
