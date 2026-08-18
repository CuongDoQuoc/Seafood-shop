"use client";

import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import { ShoppingCartIcon } from "@heroicons/react/24/outline";
import type { Product } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { useCartStore } from "@/store/cartStore";

const FALLBACK_IMAGE = "https://loremflickr.com/640/480/seafood?lock=1";

export default function ProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((s) => s.addItem);

  const image = product.images?.[0] || FALLBACK_IMAGE;
  const hasDiscount = product.discountPercent > 0;

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0) {
      toast.error("Sản phẩm tạm hết hàng");
      return;
    }
    addItem({
      productId: product.id,
      name: product.name,
      price: product.finalPrice,
      originalPrice: product.price,
      discountPercent: product.discountPercent,
      image,
      unit: product.unit,
      stock: product.stock,
    });
    toast.success(`Đã thêm "${product.name}" vào giỏ hàng`);
  }

  return (
    <Link
      href={`/san-pham/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
        <Image
          src={image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover transition duration-300 group-hover:scale-105"
        />
        {hasDiscount && (
          <span className="absolute left-2 top-2 rounded-full bg-coral-500 px-2 py-0.5 text-xs font-semibold text-white shadow">
            -{product.discountPercent}%
          </span>
        )}
        {product.lowStock && product.stock > 0 && (
          <span className="absolute right-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white shadow">
            Sắp hết
          </span>
        )}
        {product.stock <= 0 && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-sm font-semibold text-white">
            Hết hàng
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium text-slate-800 group-hover:text-ocean-700">
          {product.name}
        </h3>
        <p className="text-xs text-slate-400">{product.unit}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div>
            <div className="text-base font-bold text-coral-600">
              {formatCurrency(product.finalPrice)}
            </div>
            {hasDiscount && (
              <div className="text-xs text-slate-400 line-through">
                {formatCurrency(product.price)}
              </div>
            )}
          </div>
          <button
            onClick={handleAddToCart}
            disabled={product.stock <= 0}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ocean-600 text-white transition hover:bg-ocean-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            aria-label="Thêm vào giỏ hàng"
          >
            <ShoppingCartIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Link>
  );
}
