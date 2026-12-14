"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import AdminShell from "@/components/admin/AdminShell";
import { Plus, Search, Upload, Percent, Trash2, Pencil } from "lucide-react";

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState([]);
  const [discountPercent, setDiscountPercent] = useState(10);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  const load = async (q = "") => {
    const res = await fetch(`/api/admin/products?search=${encodeURIComponent(q)}`);
    if (res.status === 401) return router.push("/admin/login");
    const data = await res.json();
    setProducts(data.products || []);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleSelect = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const applyBulkDiscount = async (action) => {
    if (selected.length === 0) return toast.error("Products select karein.");
    const res = await fetch("/api/admin/products/bulk-discount", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productIds: selected, discountPercent, action }),
    });
    const data = await res.json();
    if (data.error) toast.error(data.error);
    else {
      toast.success(`${data.updated} products update ho gaye.`);
      setSelected([]);
      load(search);
    }
  };

  const deleteProduct = async (id) => {
    if (!confirm("Ye product delete karna hai?")) return;
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Product delete nahi ho paya, dobara try karein.");
        return;
      }
      load(search);
    } catch {
      toast.error("Product delete nahi ho paya, dobara try karein.");
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/admin/products/bulk-upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        toast.success(`${data.created} naye, ${data.updated} update, ${data.skipped} skip.`);
        load();
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="font-display text-2xl">Products</h1>
        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-2 border border-[#DDE2D8] bg-white px-4 py-2 rounded-full text-sm cursor-pointer">
            <Upload size={16} /> {uploading ? "Uploading..." : "Bulk Upload (CSV)"}
            <input type="file" accept=".csv" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
          <Link href="/admin/products/new" className="flex items-center gap-2 bg-[#0F3D3E] text-white px-4 py-2 rounded-full text-sm">
            <Plus size={16} /> Add Product
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center bg-white border border-[#DDE2D8] rounded-full px-3 py-2 flex-1 min-w-[200px]">
          <Search size={16} className="text-gray-400" />
          <input
            placeholder="Search products..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              load(e.target.value);
            }}
            className="flex-1 px-2 outline-none text-sm"
          />
        </div>
        {selected.length > 0 && (
          <div className="flex items-center gap-2 bg-white border border-[#DDE2D8] rounded-full px-3 py-2">
            <Percent size={14} />
            <input
              type="number"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(+e.target.value)}
              className="w-14 outline-none text-sm"
            />
            <button onClick={() => applyBulkDiscount("apply")} className="text-xs bg-[#F2A93B] text-[#0A2B2C] font-medium px-3 py-1 rounded-full">
              Apply to {selected.length}
            </button>
            <button onClick={() => applyBulkDiscount("clear")} className="text-xs text-gray-500 underline">
              Clear discount
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-[#DDE2D8] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F5F6F1] text-left text-gray-500">
            <tr>
              <th className="p-3 w-8"></th>
              <th className="p-3">Product</th>
              <th className="p-3">Category</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Status</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} className="border-t border-[#EEF0EA]">
                <td className="p-3">
                  <input type="checkbox" checked={selected.includes(p._id)} onChange={() => toggleSelect(p._id)} />
                </td>
                <td className="p-3 flex items-center gap-2">
                  {p.images?.[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.images[0]} alt="" className="w-10 h-10 rounded object-cover" />
                  )}
                  <span className="line-clamp-1 max-w-xs">{p.title}</span>
                </td>
                <td className="p-3">{p.category}</td>
                <td className="p-3">
                  ₹{p.price}
                  {p.compareAtPrice > p.price && (
                    <span className="text-gray-400 line-through ml-1 text-xs">₹{p.compareAtPrice}</span>
                  )}
                </td>
                <td className="p-3">
                  {p.productType === "digital" ? (
                    <span className="text-xs bg-[#F2A93B]/20 text-[#0A2B2C] px-2 py-1 rounded-full">Digital</span>
                  ) : (
                    p.stock
                  )}
                </td>
                <td className="p-3 capitalize">{p.status}</td>
                <td className="p-3 flex gap-2">
                  <Link href={`/admin/products/${p._id}`}><Pencil size={16} className="text-gray-500" /></Link>
                  <button onClick={() => deleteProduct(p._id)}><Trash2 size={16} className="text-[#E8583F]" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && <p className="text-center text-gray-400 py-10">Koi product nahi mila.</p>}
      </div>
    </AdminShell>
  );
}
