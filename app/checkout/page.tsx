"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

type CartItem = {
  id: number; // ✅ cart row id
  user_id: number;
  product_id: number;
  quantity: number;
};

type Product = {
  id: number;
  name: string;
  price: number;
  stock: number; // ✅ needed to enforce + limit on UI
  image_url?: string | null;
};

const inr = (v: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    v
  );

export default function CheckoutPage() {
  const router = useRouter();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [productsMap, setProductsMap] = useState<Record<number, Product>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const role = useMemo(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("role");
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    // ✅ must be logged in
    if (!token) {
      router.push("/login");
      return;
    }

    // ✅ only customer should access cart
    if (role !== "customer") {
      setError("Only customers can access cart.");
      setLoading(false);
      return;
    }

    (async () => {
      try {
        setError(null);
        setLoading(true);

        // ✅ backend returns cart only for current user (depends on token)
        const cartItems = await apiFetch<CartItem[]>("/cart/");
        setCart(cartItems);

        // ✅ fetch all products once to map details
        const prods = await apiFetch<Product[]>("/products");
        const map: Record<number, Product> = {};
        for (const p of prods) map[p.id] = p;
        setProductsMap(map);
      } catch (e: any) {
        console.error(e);
        setError(e?.message || "Failed to load cart");
      } finally {
        setLoading(false);
      }
    })();
  }, [router, role]);

  async function increaseQty(item: CartItem) {
    try {
      const updated = await apiFetch<CartItem>(
        `/cart/${item.id}?quantity=${item.quantity + 1}`,
        { method: "PUT" }
      );
      setCart((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
    } catch (e: any) {
      console.error("Update qty failed:", e);
      alert(e?.message || "Failed to update quantity");
    }
  }

  async function decreaseQty(item: CartItem) {
    const nextQty = item.quantity - 1;

    if (nextQty <= 0) {
      await removeItem(item.id);
      return;
    }

    try {
      const updated = await apiFetch<CartItem>(
        `/cart/${item.id}?quantity=${nextQty}`,
        { method: "PUT" }
      );
      setCart((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
    } catch (e: any) {
      console.error("Update qty failed:", e);
      alert(e?.message || "Failed to update quantity");
    }
  }

  async function removeItem(cartId: number) {
    try {
      await apiFetch(`/cart/${cartId}`, { method: "DELETE" });
      setCart((prev) => prev.filter((x) => x.id !== cartId));
    } catch (e: any) {
      console.error("Remove failed:", e);
      alert(e?.message || "Failed to remove item");
    }
  }

  const total = cart.reduce((sum, item) => {
    const p = productsMap[item.product_id];
    return sum + (p?.price || 0) * item.quantity;
  }, 0);

  async function placeOrder() {
    try {
      await apiFetch("/orders", { method: "POST" }); // ✅ backend creates order from current user's cart
      alert("Order placed successfully");
      setCart([]);
      router.refresh();
    } catch (e: any) {
      console.error("Place order failed:", e);
      alert(e?.message || "Failed to place order");
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-6 text-2xl font-bold text-blue-900">Your Cart</h1>

        {error && (
          <div className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && <p className="text-sm text-gray-500">Loading…</p>}

        {!loading && cart.length === 0 && !error && (
          <p className="text-gray-600">Your cart is empty.</p>
        )}

        <div className="space-y-4">
          {cart.map((item) => {
            const p = productsMap[item.product_id];
            if (!p) return null;

            const maxed = item.quantity >= p.stock;

            return (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-2xl border bg-white p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={p.image_url || "/placeholder.png"}
                    alt={p.name}
                    className="h-14 w-14 rounded bg-gray-50 object-contain p-1"
                  />
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    <p className="text-sm text-gray-600">
                      {inr(p.price)} · Stock: {p.stock}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => decreaseQty(item)}
                    className="rounded border px-3 py-1"
                  >
                    -
                  </button>

                  <span className="min-w-6 text-center font-semibold">
                    {item.quantity}
                  </span>

                  <button
                    disabled={maxed}
                    onClick={() => increaseQty(item)}
                    className={`rounded border px-3 py-1 ${
                      maxed ? "cursor-not-allowed opacity-50" : ""
                    }`}
                    title={maxed ? "Reached stock limit" : "Increase"}
                  >
                    +
                  </button>

                  <button
                    onClick={() => removeItem(item.id)}
                    className="ml-2 text-red-600"
                    title="Remove"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {cart.length > 0 && (
          <div className="mt-6 rounded-2xl border bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-lg font-semibold">Total</p>
              <p className="text-lg font-bold text-blue-900">{inr(total)}</p>
            </div>

            <button
              onClick={placeOrder}
              className="mt-4 w-full rounded-xl bg-blue-700 py-2.5 font-semibold text-white hover:bg-blue-800"
            >
              Place Order
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
