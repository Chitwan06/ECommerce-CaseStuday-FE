"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

type Product = {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  category_id: number;
  image_url?: string | null;
};

type Category = {
  id: number;
  name: string;
  description?: string | null;
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default function CategoryProductsPage() {
  const params = useParams();
  const router = useRouter();

  // Next.js dynamic route param is always string in runtime
  const rawCategoryId = String((params as any)?.categoryId ?? "").trim();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Order modal
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);

  // Resolved category id
  const [resolvedCategoryId, setResolvedCategoryId] = useState<number | null>(
    null
  );

  const isNumeric = useMemo(() => /^\d+$/.test(rawCategoryId), [rawCategoryId]);

  // ✅ Resolve slug -> id (or numeric -> id)
  useEffect(() => {
    (async () => {
      try {
        setError(null);

        if (!rawCategoryId) {
          setResolvedCategoryId(null);
          return;
        }

        if (isNumeric) {
          setResolvedCategoryId(Number(rawCategoryId));
          return;
        }

        // slug case: /product/footwear
        const categories = await apiFetch<Category[]>("/categories");
        const matched = categories.find(
          (c) => slugify(c.name) === rawCategoryId.toLowerCase()
        );

        if (!matched) throw new Error("Category not found");
        setResolvedCategoryId(matched.id);
      } catch (e: any) {
        setResolvedCategoryId(null);
        setError(e?.message || "Failed to resolve category");
      }
    })();
  }, [rawCategoryId, isNumeric]);

  // ✅ Fetch products once category resolved
  useEffect(() => {
    if (!resolvedCategoryId) return;

    (async () => {
      try {
        setError(null);
        setLoading(true);

        const data = await apiFetch<Product[]>(
          `/products?category_id=${resolvedCategoryId}`
        );

        setProducts(data);
      } catch (e: any) {
        setError(e?.message || "Failed to load products");
      } finally {
        setLoading(false);
      }
    })();
  }, [resolvedCategoryId]);

  // ✅ Add to cart (backend)
  async function addToCart() {
    if (!selectedProduct) return;

    const token = localStorage.getItem("access_token");
    const userId = localStorage.getItem("user_id");
    const role = localStorage.getItem("role");

    if (!token) {
      alert("Please login first.");
      router.push("/login");
      return;
    }
    if (role !== "customer") {
      alert("Only customers can add items to cart.");
      return;
    }
    if (!userId) {
      alert("User id not found. Please login again.");
      router.push("/login");
      return;
    }

    try {
      await apiFetch("/cart/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: Number(userId),
          product_id: selectedProduct.id,
          quantity: qty,
        }),
      });

      setSelectedProduct(null);
      setQty(1);
      router.push("/checkout");
    } catch (err) {
      console.error("Add to cart failed:", err);
      alert("Failed to add to cart");
    }
  }

  // ✅ Only allow opening modal if customer logged in
  function handleOrderClick(p: Product) {
    const token = localStorage.getItem("access_token");
    const role = localStorage.getItem("role");

    if (!token) {
      alert("Please login first.");
      router.push("/login");
      return;
    }
    if (role !== "customer") {
      alert("Only customers can place orders.");
      return;
    }

    setSelectedProduct(p);
    setQty(1);
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => router.back()}
          className="mb-4 rounded-lg border bg-white px-3 py-2 text-sm hover:bg-gray-50"
        >
          ← Back
        </button>

        <h1 className="mb-2 text-2xl font-bold text-blue-900">Products</h1>
        <p className="mb-6 text-sm text-gray-600">
          Category: <span className="font-semibold">{rawCategoryId}</span>
        </p>

        {error && (
          <p className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading && <p className="text-sm text-gray-500">Loading…</p>}

        {!loading && products.length === 0 && !error && (
          <p className="text-sm text-gray-500">No products found.</p>
        )}

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {products.map((p) => {
            const out = p.stock === 0;

            return (
              <div
                key={p.id}
                className="group rounded-2xl border bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative overflow-hidden rounded-xl bg-gray-50">
                  <img
                    src={p.image_url || "/placeholder.png"}
                    alt={p.name}
                    className="aspect-square w-full object-contain p-2 transition group-hover:scale-[1.03]"
                  />

                  <span
                    className={`absolute left-2 top-2 rounded-full px-2 py-1 text-[10px] font-semibold ${
                      out
                        ? "bg-gray-200 text-gray-700"
                        : "bg-green-100 text-green-800"
                    }`}
                  >
                    {out ? "Out of stock" : `In stock: ${p.stock}`}
                  </span>
                </div>

                <h2 className="mt-3 line-clamp-2 text-sm font-semibold text-gray-900">
                  {p.name}
                </h2>

                <p className="mt-1 text-xs text-gray-500 line-clamp-2">
                  {p.description || ""}
                </p>

                <p className="mt-2 text-sm font-bold text-blue-800">
                  ₹{p.price}
                </p>

                <button
                  disabled={out}
                  onClick={() => handleOrderClick(p)}
                  className={`mt-3 w-full rounded-xl py-2 text-sm font-semibold text-white ${
                    out
                      ? "cursor-not-allowed bg-gray-300"
                      : "bg-blue-700 hover:bg-blue-800"
                  }`}
                >
                  {out ? "Unavailable" : "Order"}
                </button>
              </div>
            );
          })}
        </div>

        {/* ✅ ORDER MODAL */}
        {selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-lg">
              <h3 className="text-lg font-semibold text-gray-900">
                {selectedProduct.name}
              </h3>

              <p className="mt-1 text-sm text-gray-600">
                {selectedProduct.description || ""}
              </p>

              <div className="mt-4 flex items-center justify-between rounded-xl border p-3">
                <button
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  className="h-9 w-10 rounded-lg border text-lg"
                >
                  -
                </button>

                <span className="text-sm font-semibold">{qty}</span>

                <button
                  onClick={() => setQty(qty + 1)}
                  className="h-9 w-10 rounded-lg border text-lg"
                >
                  +
                </button>
              </div>

              <button
                onClick={addToCart}
                className="mt-4 w-full rounded-xl bg-green-600 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
              >
                Add to Cart
              </button>

              <button
                onClick={() => {
                  setSelectedProduct(null);
                  setQty(1);
                }}
                className="mt-2 w-full rounded-xl border py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
