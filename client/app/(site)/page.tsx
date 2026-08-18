"use client";

import Link from "next/link";
import { useCategoryTree } from "@/hooks/useCategories";
import { useProducts } from "@/hooks/useProducts";
import CategoryTree from "@/components/CategoryTree";
import ProductCard from "@/components/ProductCard";
import { SHOP_NAME } from "@/lib/utils";

export default function HomePage() {
  const { data: categories, isLoading: loadingCategories } = useCategoryTree();
  const { data: onSaleProducts, isLoading: loadingOnSale } = useProducts({ onSale: true });
  const { data: allProducts, isLoading: loadingAll } = useProducts({});

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-ocean-700 via-ocean-600 to-ocean-500 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-4 px-4 py-14 sm:py-20">
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium tracking-wide">
            Tươi mỗi ngày · Giao hàng nhanh
          </span>
          <h1 className="max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">
            {SHOP_NAME} — Hải sản tươi sống tận tay bạn
          </h1>
          <p className="max-w-xl text-ocean-50/90">
            Tôm, cua, cá, mực, ốc... đánh bắt và sơ chế trong ngày. Đặt hàng nhanh chóng, thanh
            toán khi nhận hàng.
          </p>
          <Link
            href="#san-pham"
            className="mt-2 rounded-full bg-coral-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-coral-600"
          >
            Xem sản phẩm ngay
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
          {/* Category sidebar */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ocean-700">
                Danh mục
              </h2>
              {loadingCategories ? (
                <p className="text-sm text-slate-400">Đang tải danh mục...</p>
              ) : (
                <CategoryTree categories={categories ?? []} />
              )}
            </div>
          </aside>

          <div id="san-pham" className="flex flex-col gap-10">
            {/* On sale */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-800">
                  Đang <span className="text-coral-600">giảm giá</span>
                </h2>
              </div>
              {loadingOnSale ? (
                <p className="text-sm text-slate-400">Đang tải...</p>
              ) : onSaleProducts && onSaleProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {onSaleProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">Hiện chưa có sản phẩm giảm giá.</p>
              )}
            </section>

            {/* All products */}
            <section>
              <h2 className="mb-4 text-xl font-bold text-slate-800">Tất cả sản phẩm</h2>
              {loadingAll ? (
                <p className="text-sm text-slate-400">Đang tải...</p>
              ) : allProducts && allProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {allProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">Chưa có sản phẩm nào.</p>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
