"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";

export default function AdminFeedbackPage() {
  const [list, setList] = useState([]);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/admin/feedback").then(async (res) => {
      if (res.status === 401) return router.push("/admin/login");
      const data = await res.json();
      setList(data.feedback || []);
    });
  }, [router]);

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-6">Customer Feedback</h1>
      <div className="flex flex-col gap-3">
        {list.map((f) => (
          <div key={f._id} className="bg-white border border-[#DDE2D8] rounded-xl p-4">
            <div className="flex justify-between">
              <p className="font-medium">{f.name}</p>
              {f.rating && <p className="text-sm">{f.rating}★</p>}
            </div>
            <p className="text-sm text-gray-600 mt-1">{f.message}</p>
            <p className="text-xs text-gray-400 mt-2">{f.phone || f.email}</p>
          </div>
        ))}
        {list.length === 0 && <p className="text-center text-gray-400 py-10">Koi feedback nahi mila.</p>}
      </div>
    </AdminShell>
  );
}
