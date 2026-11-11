'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Product } from '@/lib/types'
import { useCart } from '@/context/CartContext'
import ImageGallery from '@/components/ImageGallery'
import { getCompareAtPrice } from '@/lib/fakeMarketing'
import StarRating from '@/components/StarRating'
import CountdownTimer from '@/components/CountdownTimer'
import ProductReviews from '@/components/ProductReviews'
import { unitPrice } from "@/lib/pricing"

export default function ProductDetail({ product }: { product: Product }) {
  const { addItem } = useCart()
  const router = useRouter()
  const [qty, setQty] = useState(product.minOrder)
  const [added, setAdded] = useState(false)
  const [variantIndex, setVariantIndex] = useState(0)

  const variant = product.variants?.[variantIndex]
  const price = variant?.price ?? unitPrice(product, qty)
  const cartProduct = variant
    ? { ...product, id: `${product.id}::${variant.label}`, name: `${product.name} (${variant.label})`, price: variant.price }
    : product

  function handleAdd() {
    addItem(cartProduct, qty)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  function handleBuyNow() {
    addItem(cartProduct, qty)
    router.push('/checkout')
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 w-full overflow-x-hidden">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-400 mb-8 min-w-0">
        <Link href="/" className="hover:text-brand transition-colors">Начало</Link>
        <span>/</span>
        <span className="text-dark font-medium">{product.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-8 lg:gap-16 min-w-0">
        {/* Gallery */}
        <div className="min-w-0">
          <ImageGallery images={product.images} productName={product.name} />
          {product.badge && (
            <span className="inline-block mt-3 bg-brand text-white text-sm font-bold px-3 py-1.5 rounded-full">
              {product.badge}
            </span>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-semibold text-brand mb-2">{product.category}</span>
          <h1 className="text-2xl md:text-3xl font-black text-dark mb-4 leading-tight">{product.name}</h1>
          <p className="text-gray-500 leading-relaxed mb-4 break-words">{product.description}</p>

          <StarRating productId={product.id} className="mb-4" href="#reviews" />

          {product.variants && (
            <div className="flex flex-wrap gap-2 mb-4">
              {product.variants.map((v, i) => (
                <button
                  key={v.label}
                  type="button"
                  onClick={() => setVariantIndex(i)}
                  className={`border-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                    i === variantIndex
                      ? 'border-brand bg-brand-50 text-brand'
                      : 'border-border hover:border-gray-300 text-dark'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          )}

          {/* Price */}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mb-2">
            <span className="text-4xl font-black text-dark">{price.toFixed(2)}</span>
            <span className="text-xl text-gray-400">€</span>
            <span className="text-sm text-gray-400">/ {product.unit}</span>
            <span className="text-lg text-gray-400 line-through">{getCompareAtPrice(cartProduct.id, price).toFixed(2)} €</span>
          </div>

          <CountdownTimer />

          {product.inStock ? (
            <>
              {product.tiers && (
                <div className="mb-6">
                  <span className="block text-sm font-medium text-gray-600 mb-2">Количество:</span>
                  <div className="grid grid-cols-3 gap-2">
                    {product.tiers.map((t, i) => {
                      const n = i + 1
                      const off = Math.round((1 - t / product.tiers![0]) * 100)
                      const active = Math.min(qty, product.tiers!.length) === n
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setQty(n)}
                          className={`relative border-2 rounded-xl px-2 pt-4 pb-3 text-center transition-all ${
                            active ? "border-brand bg-brand-50" : "border-border hover:border-gray-300"
                          }`}
                        >
                          {off > 0 && (
                            <span className="absolute -top-2.5 right-2 bg-brand text-white text-xs font-bold px-2 py-0.5 rounded-full">-{off}%</span>
                          )}
                          <span className={`block text-sm font-bold ${active ? "text-brand" : "text-dark"}`}>{n}x</span>
                          <span className="block text-sm font-semibold text-dark">{t.toFixed(2)} € /бр.</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
              {/* Quantity */}
              <div className={`${product.tiers ? "hidden" : "flex"} items-center gap-3 mb-6`}>
                <span className="text-sm font-medium text-gray-600">Количество:</span>
                <div className="flex items-center border border-border rounded-xl overflow-hidden">
                  <button
                    onClick={() => setQty(Math.max(product.minOrder, qty - 1))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-surface text-lg font-medium transition-colors"
                  >−</button>
                  <span className="w-12 text-center font-bold text-sm">{qty}</span>
                  <button
                    onClick={() => setQty(qty + 1)}
                    className="w-10 h-10 flex items-center justify-center hover:bg-surface text-lg font-medium transition-colors"
                  >+</button>
                </div>
                {product.minOrder > 1 && (
                  <span className="text-xs text-gray-400">Мин. {product.minOrder}</span>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={handleAdd}
                  className="w-full bg-surface border-2 border-brand text-brand font-bold py-3.5 rounded-xl hover:bg-brand-50 transition-all active:scale-98"
                >
                  {added ? '✓ Добавено в количката' : 'Добави в количката'}
                </button>
                <button
                  onClick={handleBuyNow}
                  className="w-full bg-brand hover:bg-brand-dark text-white font-bold py-3.5 rounded-xl transition-all active:scale-98"
                >
                  Купи сега →
                </button>
              </div>
            </>
          ) : (
            <div className="bg-surface border border-border rounded-xl py-4 text-center text-gray-400 font-medium">
              Изчерпано — свържете се с нас
            </div>
          )}

          {/* Delivery info */}
          <div className="mt-6 bg-surface rounded-xl p-4 border border-border text-sm text-gray-500 space-y-1.5">
            <p>🚚 Доставка с <strong className="text-dark">Еконт</strong>, <strong className="text-dark">Спиди</strong> или <strong className="text-dark">Pigeon Express</strong></p>
            <p>💳 Плащане при получаване — наложен платеж</p>
            <p>📦 Безплатна доставка при поръчки над 100 €</p>
          </div>
        </div>
      </div>

      <ProductReviews productId={product.id} />
    </main>
  )
}
