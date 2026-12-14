"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import AdminShell from "@/components/admin/AdminShell";
import { Trash2 } from "lucide-react";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const router = useRouter();

  const load = async () => {
    const res = await fetch("/api/admin/reviews");
    if (res.status === 401) return router.push("/admin/login");
    const data = await res.json();
    setReviews(data.reviews || []);
  };

  useEffect(() => { load(); }, []);

  const toggleApprove = async (r) => {
    const res = await fetch(`/api/admin/reviews/${r._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved: !r.approved }),
    });
    if (!res.ok) {
      toast.error("Update nahi ho paya, dobara try karein.");
      return;
    }
    load();
  };

  const remove = async (id) => {
    if (!confirm("Review delete karna hai?")) return;
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Review delete nahi ho paya, dobara try karein.");
        return;
      }
      load();
    } catch {
      toast.error("Review delete nahi ho paya, dobara try karein.");
    }
  };

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-6">Reviews</h1>
      <div className="flex flex-col gap-3">
        {reviews.map((r) => (
          <div key={r._id} className="bg-white border border-[#DDE2D8] rounded-xl p-4 flex justify-between gap-3">
            <div>
              <p className="font-medium">{r.name} — {r.rating}★</p>
              <p className="text-sm text-gray-600">{r.comment}</p>
              <p className="text-xs text-gray-400 mt-1">{r.product?.title}</p>
            </div>
            <div className="flex flex-col gap-2 items-end shrink-0">
              <button onClick={() => toggleApprove(r)} className={`text-xs px-3 py-1 rounded-full ${r.approved ? "bg-[#1F8A5F]/15 text-[#1F8A5F]" : "bg-gray-100 text-gray-500"}`}>
                {r.approved ? "Visible" : "Hidden"}
              </button>
              <button onClick={() => remove(r._id)}><Trash2 size={16} className="text-[#E8583F]" /></button>
            </div>
          </div>
        ))}
        {reviews.length === 0 && <p className="text-center text-gray-400 py-10">Koi review nahi hai.</p>}
      </div>
    </AdminShell>
  );
}
