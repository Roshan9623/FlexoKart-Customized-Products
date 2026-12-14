"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ProductForm from "@/components/admin/ProductForm";

export default function EditProductPage() {
  const { id } = useParams();
  const router = useRouter();
  const [product, setProduct] = useState(null);

  useEffect(() => {
    fetch(`/api/admin/products/${id}`).then(async (res) => {
      if (res.status === 401) return router.push("/admin/login");
      const data = await res.json();
      setProduct(data.product);
    });
  }, [id, router]);

  if (!product) return <AdminShell><p>Loading...</p></AdminShell>;

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-6">Edit Product</h1>
      <ProductForm initial={product} productId={id} />
    </AdminShell>
  );
}
