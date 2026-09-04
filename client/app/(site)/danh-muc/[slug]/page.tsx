"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCategoriesFlat } from "@/hooks/useCategories";
import { useProducts } from "@/hooks/useProducts";
import ProductCard from "@/components/ProductCard";

export default function CategoryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const { data: categories, isLoading: loadingCategories } = useCategoriesFlat();

  const current = categories?.find((c) => c.slug === slug);
  const parent = current?.parentId ? categories?.find((c) => c.id === current.parentId) : undefined;
  const children = categories?.filter((c) => c.parentId === current?.id) ?? [];

  const { data: products, isLoading: loadingProducts } = useProducts(
    current ? { categoryId: current.id } : {}
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-1.5 text-sm text-slate-500">
        <Link href="/" className="hover:text-ocean-600">
          Trang chủ
        </Link>
        <span>/</span>
        {parent && (
          <>
            <Link href={`/danh-muc/${parent.slug}`} className="hover:text-ocean-600">
              {parent.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="font-medium text-slate-700">{current?.name ?? slug}</span>
      </nav>

      {loadingCategories ? (
        <p className="text-sm text-slate-400">Đang tải danh mục...</p>
      ) : !current ? (
        <p className="text-sm text-slate-400">Không tìm thấy danh mục này.</p>
      ) : (
        <>
          {current.image ? (
            <div className="relative mb-5 h-36 w-full overflow-hidden rounded-2xl sm:h-52">
              <Image
                src={current.image}
                alt={current.name}
                fill
                sizes="100vw"
                priority
                className="object-cover"
              />
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 via-black/10 to-transparent p-4 sm:p-6">
                <h1 className="text-2xl font-extrabold text-white drop-shadow sm:text-3xl">
                  {current.name}
                </h1>
              </div>
            </div>
          ) : (
            <h1 className="mb-4 text-2xl font-bold text-slate-800">{current.name}</h1>
          )}

          {children.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-2">
              {children.map((child) => (
                <Link
                  key={child.id}
                  href={`/danh-muc/${child.slug}`}
                  className="rounded-full border border-ocean-200 bg-ocean-50 px-3.5 py-1.5 text-sm font-medium text-ocean-700 hover:bg-ocean-100"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          )}

          {loadingProducts ? (
            <p className="text-sm text-slate-400">Đang tải sản phẩm...</p>
          ) : products && products.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">Chưa có sản phẩm trong danh mục này.</p>
          )}
        </>
      )}
    </div>
  );
}
