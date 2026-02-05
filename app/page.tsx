"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
  description?: string | null;
  image_url?: string | null;
};

const inr = (v: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    v
  );

export default function HomePage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [role, setRole] = useState<"admin" | "customer" | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);

  const topProducts = useMemo(() => products.slice(0, 10), [products]);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const r = localStorage.getItem("role") as "admin" | "customer" | null;
    setIsLoggedIn(!!token);
    setRole(r);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const data = await apiFetch<Product[]>("/products");
        setProducts(data);
      } catch (err) {
        console.error("API ERROR:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function addToCart() {
    if (!selectedProduct) return;

    const token = localStorage.getItem("access_token");
    const userId = localStorage.getItem("user_id");
    const r = localStorage.getItem("role");

    if (!token) {
      alert("Please login first.");
      router.push("/login");
      return;
    }
    if (r !== "customer") {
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

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* top strip */}
      <div className="w-full overflow-hidden bg-blue-900 py-2">
        <div className="whitespace-nowrap text-xs font-medium text-white animate-marquee">
          🚚 Free shipping over ₹999 · 🔁 7-day returns · 💳 COD available ·
        </div>
      </div>

      {/* admin banner */}
      {role === "admin" && (
        <div className="w-full border-b border-yellow-200 bg-yellow-50 px-4 py-2">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <span className="text-sm text-yellow-900">
              Logged in as <b>Admin</b>
            </span>
            <button
              onClick={() => router.push("/admin")}
              className="rounded bg-yellow-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-yellow-700"
            >
              Open Admin Dashboard
            </button>
          </div>
        </div>
      )}

      {/* hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-900 to-indigo-900">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 md:grid-cols-2 md:py-16">
          <div className="text-white">
            <h1 className="text-3xl font-bold leading-tight md:text-4xl">
              Shop smarter with eKart
            </h1>
            <p className="mt-3 text-white/80">
              Electronics, footwear, accessories — all in one place. Fast
              delivery, easy returns.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => router.push("/product")}
                className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-blue-900 hover:bg-white/90"
              >
                Browse Categories
              </button>

              {!isLoggedIn && (
                <button
                  onClick={() => router.push("/login")}
                  className="rounded-lg border border-white/30 bg-transparent px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  Login to Order
                </button>
              )}

              {isLoggedIn && role === "customer" && (
                <button
                  onClick={() => router.push("/checkout")}
                  className="rounded-lg border border-white/30 bg-transparent px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  Go to Cart
                </button>
              )}
            </div>

            <div className="mt-8 flex gap-6 text-xs text-white/80">
              <span>✅ Secure payments</span>
              <span>✅ Verified sellers</span>
              <span>✅ Easy returns</span>
            </div>
          </div>

          {/* hero card */}
          <div className="relative">
            <div className="rounded-2xl bg-white/10 p-6 backdrop-blur">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs text-white/70">Top picks</p>
                  <p className="mt-1 text-lg font-bold text-white">New arrivals</p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs text-white/70">Deals</p>
                  <p className="mt-1 text-lg font-bold text-white">Up to 30% off</p>
                </div>
                <div className="col-span-2 rounded-xl bg-white/10 p-4">
                  <p className="text-xs text-white/70">Today’s highlight</p>
                  <p className="mt-1 text-white">
                    Add products from Admin and they’ll instantly appear here.
                  </p>
                </div>
              </div>
            </div>
            <div className="pointer-events-none absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          </div>
        </div>
      </section>

      {/* products */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Featured products
            </h2>
            <p className="text-sm text-gray-600">
              Freshly loaded from your backend database
            </p>
          </div>

          <button
            onClick={() => router.push("/product")}
            className="text-sm font-semibold text-blue-700 hover:text-blue-900"
          >
            View all →
          </button>
        </div>

        {loading && <p className="text-sm text-gray-500">Loading products…</p>}

        {!loading && topProducts.length === 0 && (
          <div className="rounded-xl border bg-white p-6 text-sm text-gray-600">
            No products yet. Login as admin and add products from the Admin page.
          </div>
        )}

        {!loading && topProducts.length > 0 && (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {topProducts.map((p) => {
              const out = p.stock === 0;
              return (
                <li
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

                  <h3 className="mt-3 line-clamp-2 text-sm font-semibold text-gray-900">
                    {p.name}
                  </h3>

                  <p className="mt-1 text-sm font-bold text-blue-800">
                    {inr(p.price)}
                  </p>

                  {role === "customer" ? (
                    <button
                      disabled={out}
                      onClick={() => {
                        setSelectedProduct(p);
                        setQty(1);
                      }}
                      className={`mt-3 w-full rounded-xl py-2 text-sm font-semibold text-white ${
                        out
                          ? "cursor-not-allowed bg-gray-300"
                          : "bg-blue-700 hover:bg-blue-800"
                      }`}
                    >
                      {out ? "Unavailable" : "Order"}
                    </button>
                  ) : (
                    <button
                      onClick={() => router.push("/login")}
                      className="mt-3 w-full rounded-xl border py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
                    >
                      Login to Order
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900">
              {selectedProduct.name}
            </h3>
            <p className="mt-1 text-sm text-gray-600">
              {inr(selectedProduct.price)}
            </p>

            <div className="mt-5 flex items-center justify-between rounded-xl border p-3">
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
    </main>
  );
}
