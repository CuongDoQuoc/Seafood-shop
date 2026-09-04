import Link from "next/link";
import { PhoneIcon, EnvelopeIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { SHOP_ADDRESS, SHOP_EMAIL, SHOP_NAME, SHOP_PHONE, SHOP_PHONE_HREF, SHOP_SLOGAN } from "@/lib/utils";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-ocean-100 bg-ocean-900 text-ocean-100">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <h3 className="mb-1 flex items-center gap-2 text-lg font-bold text-white">
            <span aria-hidden>🐻</span> {SHOP_NAME}
          </h3>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-honey-300">
            {SHOP_SLOGAN}
          </p>
          <p className="text-sm leading-relaxed text-ocean-200">
            Hải sản tươi sống mỗi ngày, đánh bắt và giao hàng nhanh chóng tận nơi. Cam kết chất
            lượng, giá cả hợp lý — khỏe re như Gấu!
          </p>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Liên hệ</h4>
          <ul className="space-y-2 text-sm text-ocean-200">
            <li className="flex items-center gap-2">
              <PhoneIcon className="h-4 w-4" />
              <a href={SHOP_PHONE_HREF} className="hover:text-white">
                {SHOP_PHONE}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <EnvelopeIcon className="h-4 w-4" />
              <a href={`mailto:${SHOP_EMAIL}`} className="hover:text-white">
                {SHOP_EMAIL}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPinIcon className="h-4 w-4" />
              {SHOP_ADDRESS}
            </li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Liên kết</h4>
          <ul className="space-y-2 text-sm text-ocean-200">
            <li>
              <Link href="/" className="hover:text-white">
                Trang chủ
              </Link>
            </li>
            <li>
              <Link href="/gio-hang" className="hover:text-white">
                Giỏ hàng
              </Link>
            </li>
            <li>
              <Link href="/tai-khoan" className="hover:text-white">
                Tài khoản của tôi
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white">
                Khu vực quản trị
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ocean-800 py-4 text-center text-xs text-ocean-300">
        © {new Date().getFullYear()} {SHOP_NAME}. Đã đăng ký bản quyền.
      </div>
    </footer>
  );
}
