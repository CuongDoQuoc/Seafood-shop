"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { ShoppingCartIcon, UserIcon, PhoneIcon, EnvelopeIcon, Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import { useCartStore } from "@/store/cartStore";
import { useCustomerAuthStore } from "@/store/customerAuthStore";
import { SHOP_EMAIL, SHOP_NAME, SHOP_PHONE, SHOP_PHONE_HREF, SHOP_SLOGAN } from "@/lib/utils";

export default function Header() {
  const totalItems = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const customer = useCustomerAuthStore((s) => s.customer);
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Trang chủ" },
    { href: "/gio-hang", label: "Giỏ hàng" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-ocean-100 bg-white/95 backdrop-blur">
      <div className="bg-ocean-800 text-ocean-50 text-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5">
          <div className="flex items-center gap-4">
            <a href={SHOP_PHONE_HREF} className="flex items-center gap-1 hover:text-white">
              <PhoneIcon className="h-3.5 w-3.5" />
              {SHOP_PHONE}
            </a>
            <a href={`mailto:${SHOP_EMAIL}`} className="hidden items-center gap-1 hover:text-white sm:flex">
              <EnvelopeIcon className="h-3.5 w-3.5" />
              {SHOP_EMAIL}
            </a>
          </div>
          <Link href="/admin" className="hover:text-white">
            Khu vực quản trị
          </Link>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-honey-400 to-honey-600 text-xl shadow-md shadow-honey-500/30 ring-2 ring-white">
            🐻
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-lg font-extrabold text-ocean-800">{SHOP_NAME}</span>
            <span className="hidden text-[11px] font-semibold uppercase tracking-wide text-honey-600 sm:block">
              {SHOP_SLOGAN.split("–").pop()?.trim()}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1 md:flex">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  active
                    ? "bg-ocean-600 text-white shadow-sm shadow-ocean-900/20"
                    : "text-slate-600 hover:bg-white hover:text-ocean-700"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/tai-khoan"
            className="hidden items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-ocean-600 sm:flex"
          >
            <UserIcon className="h-5 w-5" />
            {customer ? customer.name || customer.phone : "Đăng nhập"}
          </Link>
          <Link
            href="/gio-hang"
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-ocean-50 text-ocean-700 hover:bg-ocean-100"
          >
            <ShoppingCartIcon className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-coral-500 text-[11px] font-semibold text-white">
                {totalItems}
              </span>
            )}
          </Link>
          <button
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 md:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Mở menu"
          >
            {menuOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-3 text-sm font-medium text-slate-700">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                {link.label}
              </Link>
            ))}
            <Link href="/tai-khoan" onClick={() => setMenuOpen(false)}>
              {customer ? customer.name || customer.phone : "Đăng nhập"}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
