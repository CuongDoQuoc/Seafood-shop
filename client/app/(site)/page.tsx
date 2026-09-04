"use client";

import Image from "next/image";
import Link from "next/link";
import { ShieldCheckIcon, SparklesIcon, TruckIcon } from "@heroicons/react/24/outline";
import { useCategoryTree } from "@/hooks/useCategories";
import { useProducts } from "@/hooks/useProducts";
import CategoryTree from "@/components/CategoryTree";
import ProductCard from "@/components/ProductCard";
import { SHOP_NAME, SHOP_SLOGAN } from "@/lib/utils";
import CategoryShowcase from "@/components/CategoryShowcase";

export default function HomePage() {
  const { data: categories, isLoading: loadingCategories } = useCategoryTree();
  const { data: onSaleProducts, isLoading: loadingOnSale } = useProducts({ onSale: true });
  const { data: allProducts, isLoading: loadingAll } = useProducts({});

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ocean-800 via-ocean-600 to-ocean-500 text-white">
        {/* Decorative background blobs */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-honey-400/20 blur-3xl" />
          <div className="absolute -right-20 top-1/4 h-96 w-96 rounded-full bg-coral-400/20 blur-3xl" />
          <span className="absolute -right-8 -top-8 text-[11rem] leading-none opacity-10 sm:text-[15rem]">
            🐻
          </span>
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-14 lg:py-24">
          {/* Text column */}
          <div className="flex flex-col items-start gap-5">
            <span className="flex items-center gap-1.5 rounded-2xl bg-honey-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow shadow-honey-900/30 sm:rounded-full">
              🐾 {SHOP_SLOGAN}
            </span>
            <h1 className="text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-[3.4rem]">
              Hải sản tươi sống,
              <br />
              <span className="text-honey-300">giao tận tay bạn</span>
            </h1>
            <p className="max-w-lg text-base text-ocean-50/90 sm:text-lg">
              Tôm, cua, cá, mực, ốc... đánh bắt và sơ chế trong ngày từ {SHOP_NAME}. Đặt hàng
              nhanh chóng, thanh toán khi nhận hàng.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="#san-pham"
                className="rounded-full bg-coral-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-coral-900/30 transition hover:-translate-y-0.5 hover:bg-coral-600"
              >
                Xem sản phẩm ngay
              </Link>
              <Link
                href="#danh-muc"
                className="rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20"
              >
                Khám phá danh mục
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-ocean-50/90">
              <div className="flex items-center gap-2">
                <TruckIcon className="h-5 w-5 text-honey-300" /> Giao trong 2 giờ
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheckIcon className="h-5 w-5 text-honey-300" /> 100% tươi sống
              </div>
              <div className="flex items-center gap-2">
                <SparklesIcon className="h-5 w-5 text-honey-300" /> Ưu đãi mỗi ngày
              </div>
            </div>
          </div>

          {/* Visual column */}
          <div className="relative hidden lg:block">
            <div className="relative mx-auto aspect-square max-w-md overflow-hidden rounded-[2.5rem] border-4 border-white/20 shadow-2xl">
              <Image
                src="https://loremflickr.com/800/800/seafood,market?lock=42"
                alt="Hải sản tươi sống tại Nhà Gấu"
                fill
                priority
                sizes="400px"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        {/* Wave divider into page background */}
        <svg
          aria-hidden
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          className="relative block h-10 w-full text-slate-50 sm:h-16"
        >
          <path
            fill="currentColor"
            d="M0,64L80,58.7C160,53,320,43,480,42.7C640,43,800,53,960,53.3C1120,53,1280,43,1360,37.3L1440,32L1440,100L1360,100C1280,100,1120,100,960,100C800,100,640,100,480,100C320,100,160,100,80,100L0,100Z"
          />
        </svg>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10">
        {/* Featured categories */}
        <section id="danh-muc" className="mb-12 scroll-mt-24">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-800 sm:text-2xl">
                Danh mục <span className="text-honey-600">nổi bật</span>
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Chọn loại hải sản bạn yêu thích, tươi ngon mỗi ngày
              </p>
            </div>
          </div>
          {loadingCategories ? (
            <p className="text-sm text-slate-400">Đang tải danh mục...</p>
          ) : (
            <CategoryShowcase categories={categories ?? []} />
          )}
        </section>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
          {/* Category sidebar */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 bg-gradient-to-r from-ocean-50 to-transparent px-4 py-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ocean-600 text-sm">
                  🦀
                </span>
                <h2 className="text-sm font-bold uppercase tracking-wide text-ocean-700">
                  Danh mục
                </h2>
              </div>
              <div className="p-3">
              {loadingCategories ? (
                <p className="text-sm text-slate-400">Đang tải danh mục...</p>
              ) : (
                <CategoryTree categories={categories ?? []} />
              )}
              </div>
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
