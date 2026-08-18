"use client";

import Link from "next/link";
import type { Category } from "@/lib/types";

/** Sidebar / nav style nested category list (used on the home page). */
export default function CategoryTree({ categories }: { categories: Category[] }) {
  if (!categories?.length) {
    return <p className="text-sm text-slate-400">Chưa có danh mục nào.</p>;
  }

  return (
    <ul className="space-y-1">
      {categories.map((cat) => (
        <li key={cat.id}>
          <Link
            href={`/danh-muc/${cat.slug}`}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-ocean-50 hover:text-ocean-700"
          >
            {cat.name}
          </Link>
          {cat.children && cat.children.length > 0 && (
            <ul className="ml-3 space-y-0.5 border-l border-slate-100 pl-3">
              {cat.children.map((child) => (
                <li key={child.id}>
                  <Link
                    href={`/danh-muc/${child.slug}`}
                    className="block rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-ocean-50 hover:text-ocean-700"
                  >
                    {child.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
