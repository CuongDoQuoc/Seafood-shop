"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRightIcon } from "@heroicons/react/24/solid";
import type { Category } from "@/lib/types";

const FALLBACK_IMAGE = "https://loremflickr.com/640/480/seafood?lock=99";

/** Image-card grid of top-level categories, shown on the home page. */
export default function CategoryShowcase({ categories }: { categories: Category[] }) {
  if (!categories?.length) {
    return <p className="text-sm text-slate-400">Chưa có danh mục nào.</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/danh-muc/${cat.slug}`}
          className="group relative flex aspect-square flex-col justify-end overflow-hidden rounded-3xl shadow-sm ring-1 ring-slate-200 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:ring-honey-300"
        >
          <Image
            src={cat.image || FALLBACK_IMAGE}
            alt={cat.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
            className="object-cover transition duration-500 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent transition group-hover:from-black/85" />
          <span className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/10" />
          <div className="relative flex flex-col gap-0.5 p-3.5">
            <span className="line-clamp-2 text-sm font-bold text-white drop-shadow sm:text-base">
              {cat.name}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-medium text-honey-200 opacity-0 transition group-hover:opacity-100">
              {cat.children && cat.children.length > 0
                ? `${cat.children.length} danh mục con`
                : "Xem ngay"}
              <ChevronRightIcon className="h-3 w-3 translate-x-0 transition group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
