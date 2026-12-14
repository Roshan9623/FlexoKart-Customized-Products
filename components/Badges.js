"use client";
import { Truck, ShieldCheck, RotateCcw, Wallet } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export default function Badges({ badges }) {
  const { t } = useLanguage();
  if (!badges) return null;
  const list = [
    badges.freeShipping && { icon: Truck, label: t("badge.free_shipping") },
    badges.cod && { icon: Wallet, label: t("badge.cod") },
    badges.securePayment && { icon: ShieldCheck, label: t("badge.secure_payment") },
    badges.returnPolicy && { icon: RotateCcw, label: `${badges.returnDays || 5} ${t("badge.return_policy")}` },
  ].filter(Boolean);

  if (!list.length) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-[var(--line)]">
      {list.map((b, i) => (
        <div key={i} className="flex items-center gap-2 text-sm text-gray-700">
          <b.icon size={18} className="text-[var(--pine)]" />
          {b.label}
        </div>
      ))}
    </div>
  );
}
