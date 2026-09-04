"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Category } from "@/lib/types";

/** Sidebar / nav style nested category list (used on the home page). */
export default function CategoryTree({ categories }: { categories: Category[] }) {
  const pathname = usePathname();

  if (!categories?.length) {
    return <p className="text-sm text-slate-400">Chưa có danh mục nào.</p>;
  }

  return (
    <ul className="space-y-1">
      {categories.map((cat) => {
        const active = pathname === `/danh-muc/${cat.slug}`;
        return (
          <li key={cat.id}>
            <Link
              href={`/danh-muc/${cat.slug}`}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-ocean-600 text-white shadow-sm shadow-ocean-900/20"
                  : "text-slate-700 hover:bg-ocean-50 hover:text-ocean-700"
              }`}
            >
              {cat.image ? (
                <span
                  className={`relative h-7 w-7 shrink-0 overflow-hidden rounded-full ring-2 ${
                    active ? "ring-white/60" : "ring-slate-200"
                  }`}
                >
                  <Image src={cat.image} alt="" fill sizes="28px" className="object-cover" />
                </span>
              ) : (
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-base leading-none ${
                    active ? "bg-white/20" : "bg-ocean-50"
                  }`}
                >
                  🦐
                </span>
              )}
              <span className="truncate">{cat.name}</span>
            </Link>
            {cat.children && cat.children.length > 0 && (
              <ul className="ml-6 mt-0.5 space-y-0.5 border-l-2 border-ocean-100 pl-3">
                {cat.children.map((child) => {
                  const childActive = pathname === `/danh-muc/${child.slug}`;
                  return (
                    <li key={child.id}>
                      <Link
                        href={`/danh-muc/${child.slug}`}
                        className={`block rounded-lg px-3 py-1.5 text-sm transition ${
                          childActive
                            ? "bg-honey-50 font-semibold text-honey-700"
                            : "text-slate-500 hover:bg-ocean-50 hover:text-ocean-700"
                        }`}
                      >
                        {child.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
