"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import { MinusIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useProduct, useRelatedProducts } from "@/hooks/useProducts";
import ProductCard from "@/components/ProductCard";
import { useCartStore } from "@/store/cartStore";
import { formatCurrency } from "@/lib/utils";

const FALLBACK_IMAGE = "https://loremflickr.com/640/480/seafood?lock=2";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const { data: product, isLoading, isError } = useProduct(id);
  const { data: related } = useRelatedProducts(id);
  const addItem = useCartStore((s) => s.addItem);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  if (isLoading) {
    return <div className="mx-auto max-w-7xl px-4 py-16 text-slate-400">Đang tải sản phẩm...</div>;
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-slate-500">
        Không tìm thấy sản phẩm.{" "}
        <Link href="/" className="text-ocean-600 underline">
          Về trang chủ
        </Link>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [FALLBACK_IMAGE];
  const hasDiscount = product.discountPercent > 0;

  function handleAddToCart() {
    if (!product) return;
    if (product.stock <= 0) {
      toast.error("Sản phẩm tạm hết hàng");
      return;
    }
    addItem(
      {
        productId: product.id,
        name: product.name,
        price: product.finalPrice,
        originalPrice: product.price,
        discountPercent: product.discountPercent,
        image: images[0],
        unit: product.unit,
        stock: product.stock,
      },
      quantity
    );
    toast.success(`Đã thêm ${quantity} "${product.name}" vào giỏ hàng`);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-6 text-sm text-slate-500">
        <Link href="/" className="hover:text-ocean-600">
          Trang chủ
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-slate-700">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Images */}
        <div>
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <Image
              src={images[activeImage]}
              alt={product.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              priority
            />
            {hasDiscount && (
              <span className="absolute left-3 top-3 rounded-full bg-coral-500 px-2.5 py-1 text-xs font-semibold text-white shadow">
                -{product.discountPercent}%
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {images.map((img, idx) => (
                <button
                  key={img + idx}
                  onClick={() => setActiveImage(idx)}
                  className={`relative h-16 w-16 overflow-hidden rounded-lg border ${
                    idx === activeImage ? "border-ocean-600" : "border-slate-200"
                  }`}
                >
                  <Image src={img} alt="" fill sizes="64px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{product.name}</h1>
          <p className="mt-1 text-sm text-slate-500">Đơn vị: {product.unit}</p>

          <div className="mt-4 flex items-end gap-3">
            <span className="text-3xl font-extrabold text-coral-600">
              {formatCurrency(product.finalPrice)}
            </span>
            {hasDiscount && (
              <span className="pb-1 text-lg text-slate-400 line-through">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          <div className="mt-3">
            {product.stock > 0 ? (
              product.lowStock ? (
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-600">
                  Sắp hết hàng - còn {product.stock} {product.unit}
                </span>
              ) : (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-600">
                  Còn hàng ({product.stock} {product.unit})
                </span>
              )
            ) : (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                Hết hàng
              </span>
            )}
          </div>

          {product.description && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          )}

          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center rounded-full border border-slate-300">
              <button
                className="flex h-10 w-10 items-center justify-center text-slate-600 hover:text-ocean-600 disabled:opacity-40"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
              >
                <MinusIcon className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
              <button
                className="flex h-10 w-10 items-center justify-center text-slate-600 hover:text-ocean-600 disabled:opacity-40"
                onClick={() => setQuantity((q) => Math.min(product.stock || 99, q + 1))}
                disabled={quantity >= (product.stock || 99)}
              >
                <PlusIcon className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
              className="flex-1 rounded-full bg-ocean-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-ocean-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:flex-none"
            >
              Thêm vào giỏ hàng
            </button>
          </div>
        </div>
      </div>

      {related && related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-xl font-bold text-slate-800">Sản phẩm liên quan</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
