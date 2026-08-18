import type { Metadata } from "next";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { Toaster } from "react-hot-toast";
import QueryProvider from "@/components/providers/QueryProvider";
import AntdConfigProvider from "@/components/providers/AntdConfigProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hải Sản Ba Chài - Hải sản tươi sống giao tận nơi",
  description:
    "Hải Sản Ba Chài - chuyên cung cấp hải sản tươi sống, giao hàng nhanh chóng, giá cả hợp lý.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="h-full">
      <body className="min-h-full flex flex-col antialiased bg-slate-50 text-slate-900">
        <AntdRegistry>
          <AntdConfigProvider>
            <QueryProvider>
              {children}
              <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
            </QueryProvider>
          </AntdConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
