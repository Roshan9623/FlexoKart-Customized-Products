"use client";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export default function RequestCta() {
  const { t } = useLanguage();
  return (
    <section className="container-gs py-10">
      <div className="bg-[var(--marigold)]/15 border border-[var(--marigold)]/30 rounded-2xl p-8 text-center">
        <h3 className="font-display text-2xl mb-2">{t("home.no_product_title")}</h3>
        <p className="text-gray-600 mb-4">{t("home.no_product_subtitle")}</p>
        <Link
          href="/request-product"
          className="inline-block bg-[var(--pine)] text-white px-6 py-3 rounded-full font-medium hover:brightness-110"
        >
          {t("home.request_new_product")}
        </Link>
      </div>
    </section>
  );
}
