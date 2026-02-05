"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export const Navbar = () => {
  const router = useRouter();

  const [role, setRole] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // ✅ Re-check auth on every route change
  useEffect(() => {
    function syncAuth() {
      const token = localStorage.getItem("access_token");
      const r = localStorage.getItem("role");

      setIsLoggedIn(!!token);
      setRole(r);
    }

    syncAuth();

    // update when storage changes (login/logout in other tab)
    window.addEventListener("storage", syncAuth);

    return () => {
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("role");
    localStorage.removeItem("user_id");

    setIsLoggedIn(false);
    setRole(null);

    router.push("/login");
    router.refresh(); // ✅ force UI update
  }

  return (
    <nav className="sticky top-0 z-50 bg-white shadow">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">

        {/* Logo */}
        <Link
          href="/"
          className="text-lg font-semibold text-blue-900 hover:text-blue-700"
        >
          eKart
        </Link>

        {/* Menu */}
        <div className="hidden items-center space-x-6 text-sm md:flex">

          <Link href="/" className="hover:text-blue-800">
            Home
          </Link>

          <Link href="/product" className="hover:text-blue-800">
            Products
          </Link>

          {/* Not Logged In */}
          {!isLoggedIn && (
            <>
              <Link href="/signup" className="hover:text-blue-800">
                Signup
              </Link>

              <Link href="/login" className="hover:text-blue-800">
                Login
              </Link>
            </>
          )}

          {/* Customer */}
          {isLoggedIn && role === "customer" && (
            <Link href="/checkout" className="hover:text-blue-800">
              Cart
            </Link>
          )}

          {/* Admin */}
          {isLoggedIn && role === "admin" && (
            <Link
              href="/admin"
              className="font-semibold text-blue-700 hover:text-blue-900"
            >
              Admin
            </Link>
          )}

          {/* Logout */}
          {isLoggedIn && (
            <button
              onClick={logout}
              className="rounded-md bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};
