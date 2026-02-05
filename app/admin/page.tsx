"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
};

type Order = {
  id: number;
  user_id: number;
  order_status: "pending" | "completed" | "cancelled";
  payment_status: "pending" | "paid" | "failed";
  created_at: string;
};

type User = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  created_at?: string;
};

export default function AdminPage() {
  const router = useRouter();

  const [role, setRole] = useState<string | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // form
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [categoryId, setCategoryId] = useState<number | "">("");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // ✅ always read the latest token (no useMemo, so it updates after login)
  const token =
    typeof window === "undefined" ? null : localStorage.getItem("access_token");

  useEffect(() => {
    const r = localStorage.getItem("role");
    setRole(r);

    if (r === "admin") {
      refreshAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshAll() {
    try {
      setLoading(true);
      setError(null);

      const [cats, prods, ords, usrs] = await Promise.all([
        apiFetch<Category[]>("/categories"),
        apiFetch<Product[]>("/products"),
        apiFetch<Order[]>("/orders"),
        apiFetch<User[]>("/users"),
      ]);

      setCategories(cats);
      setProducts(prods);
      setOrders(ords);
      setUsers(usrs);

      if (cats.length && categoryId === "") {
        setCategoryId(cats[0].id);
      }
    } catch (e: any) {
      setError(e.message || "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }

  // ✅ prevent flicker: wait until role is loaded
  if (role === null) {
    return <p className="p-6 text-center">Checking access…</p>;
  }

  if (role !== "admin") {
    return (
      <p className="p-6 text-center text-red-600 font-semibold">
        Access denied
      </p>
    );
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="rounded-xl bg-white p-6 shadow">
          <p className="mb-4 text-sm text-gray-700">Please login as admin</p>
          <button
            onClick={() => router.push("/login")}
            className="w-full rounded bg-blue-700 py-2 text-white"
          >
            Login
          </button>
        </div>
      </main>
    );
  }

  async function addProduct() {
    if (!name || !price || !stock || categoryId === "") {
      setError("Please fill all required fields");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await apiFetch("/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          price: Number(price),
          stock: Number(stock),
          category_id: Number(categoryId),
          image_url: imageUrl,
        }),
      });

      setName("");
      setDescription("");
      setImageUrl("");
      setPrice("");
      setStock("");

      await refreshAll();
    } catch (e: any) {
      setError(e.message || "Failed to add product");
    } finally {
      setLoading(false);
    }
  }

  async function deleteProduct(id: number) {
    try {
      setLoading(true);
      await apiFetch(`/products/${id}`, { method: "DELETE" });
      await refreshAll();
    } catch (e: any) {
      alert(e?.message || "Delete failed");
    } finally {
      setLoading(false);
    }
  }

  async function updateOrderStatus(
    id: number,
    status: "pending" | "completed" | "cancelled"
  ) {
    try {
      setLoading(true);

      await apiFetch(`/orders/${id}?status=${status}`, {
        method: "PUT",
      });

      await refreshAll();
    } catch (e: any) {
      alert(e?.message || "Update failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Header */}
      <section className="bg-gradient-to-br from-blue-900 to-indigo-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Admin Dashboard</h1>
              <p className="mt-1 text-sm text-white/80">
                Manage products, orders and users
              </p>
            </div>

            <button
              onClick={refreshAll}
              disabled={loading}
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-900 hover:bg-white/90 disabled:opacity-60"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="mx-auto max-w-6xl px-4 py-10 space-y-8">
        {error && (
          <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Add Product */}
        <div className="rounded-2xl bg-white p-6 shadow">
          <h2 className="mb-4 text-lg font-semibold text-blue-900">
            Add New Product
          </h2>

          <div className="grid gap-3 md:grid-cols-2">
            <input
              className="rounded border px-3 py-2"
              placeholder="Product name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <select
              className="rounded border px-3 py-2"
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              className="rounded border px-3 py-2"
              placeholder="Price"
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />

            <input
              className="rounded border px-3 py-2"
              placeholder="Stock"
              type="number"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
            />

            <input
              className="md:col-span-2 rounded border px-3 py-2"
              placeholder="Image URL"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />

            <textarea
              className="md:col-span-2 rounded border px-3 py-2"
              placeholder="Description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <button
            onClick={addProduct}
            disabled={loading}
            className="mt-4 rounded-xl bg-blue-700 px-5 py-2 text-white hover:bg-blue-800 disabled:opacity-60"
          >
            Add Product
          </button>
        </div>

        {/* Products */}
        <div className="rounded-2xl bg-white p-6 shadow">
          <h2 className="mb-4 text-lg font-semibold text-blue-900">Products</h2>

          <ul className="space-y-2">
            {products.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between rounded border px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{p.name}</p>
                  <p className="text-xs text-gray-600">
                    ₹{p.price} · Stock {p.stock} · Category {p.category_id}
                  </p>
                </div>

                <button
                  onClick={() => deleteProduct(p.id)}
                  className="text-red-600 hover:text-red-800"
                  disabled={loading}
                >
                  🗑️
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Orders */}
        <div className="rounded-2xl bg-white p-6 shadow">
          <h2 className="mb-4 text-lg font-semibold text-blue-900">Orders</h2>

          <ul className="space-y-3">
            {orders.map((o) => (
              <li
                key={o.id}
                className="flex items-center justify-between rounded border px-4 py-3"
              >
                <div>
                  <p className="font-medium">Order #{o.id}</p>
                  <p className="text-xs text-gray-600">
                    User {o.user_id} · Payment {o.payment_status}
                  </p>
                </div>

                <select
                  value={o.order_status}
                  onChange={(e) =>
                    updateOrderStatus(o.id, e.target.value as any)
                  }
                  className="rounded border px-2 py-1 text-sm"
                  disabled={loading}
                >
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </li>
            ))}
          </ul>
        </div>

        {/* Users & Purchases */}
        <div className="rounded-2xl bg-white p-6 shadow">
          <h2 className="mb-4 text-lg font-semibold text-blue-900">
            Users & Purchases
          </h2>

          {users.length === 0 ? (
            <p className="text-sm text-gray-500">No users found</p>
          ) : (
            <ul className="space-y-4">
              {users.map((u) => {
                const userOrders = orders.filter((o) => o.user_id === u.id);

                return (
                  <li key={u.id} className="rounded-xl border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{u.name}</p>
                        <p className="text-xs text-gray-600 truncate">
                          {u.email} · {u.role}
                        </p>
                      </div>

                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">
                        Orders: {userOrders.length}
                      </span>
                    </div>

                    {userOrders.length === 0 ? (
                      <p className="mt-3 text-sm text-gray-500">No orders yet</p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {userOrders.map((o) => (
                          <li
                            key={o.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 text-sm"
                          >
                            <span className="font-medium">Order #{o.id}</span>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                o.order_status === "completed"
                                  ? "bg-green-100 text-green-700"
                                  : o.order_status === "cancelled"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-yellow-100 text-yellow-800"
                              }`}
                            >
                              {o.order_status}
                            </span>

                            <span className="text-xs text-gray-600">
                              Payment: {o.payment_status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
