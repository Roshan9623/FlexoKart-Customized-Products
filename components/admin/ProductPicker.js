"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";

// Small "search & add products" box used in Admin > Settings > Payment Methods.
// selectedIds: array of product ids, onChange(newIds)
export default function ProductPicker({ selectedIds = [], onChange }) {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/admin/products")
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const byId = useMemo(() => {
    const m = {};
    products.forEach((p) => (m[String(p._id)] = p));
    return m;
  }, [products]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => !selectedIds.includes(String(p._id)) && p.title.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, products, selectedIds]);

  const add = (id) => {
    onChange([...selectedIds, String(id)]);
    setQuery("");
  };
  const remove = (id) => onChange(selectedIds.filter((x) => x !== id));

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={loaded ? "Product ka naam likh ke search karo..." : "Products load ho rahe hain..."}
          className="w-full border border-[#DDE2D8] rounded-lg px-3 py-2 text-sm"
        />
        {matches.length > 0 && (
          <div className="absolute z-10 left-0 right-0 mt-1 bg-white border border-[#DDE2D8] rounded-lg shadow-md max-h-60 overflow-auto">
            {matches.map((p) => (
              <button
                type="button"
                key={p._id}
                onClick={() => add(p._id)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-[#F5F6F1]"
              >
                {p.title} <span className="text-gray-400">· ₹{p.price}</span>
              </button>
            ))}
          </div>
        )}
        {query.trim() && loaded && matches.length === 0 && (
          <p className="text-xs text-gray-400 mt-1">Koi product nahi mila.</p>
        )}
      </div>

      {selectedIds.length === 0 ? (
        <p className="text-xs text-orange-600">Abhi koi product add nahi hai.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {selectedIds.map((id) => (
            <span key={id} className="flex items-center gap-1 bg-[#EEF3EC] text-[#0F3D3E] text-xs rounded-full pl-3 pr-1.5 py-1">
              {byId[id]?.title || "(delete ho chuka product)"}
              <button type="button" onClick={() => remove(id)} className="hover:text-red-500" title="Hatao">
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
