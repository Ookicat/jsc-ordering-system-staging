"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart, Clipboard, UtensilsCrossed } from "lucide-react";
import React, { useEffect, useState } from "react";

export default function BottomNav() {
  const pathname = usePathname();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    // Update cart count from localStorage
    const updateCartCount = () => {
      const savedCart = localStorage.getItem("cart");
      if (savedCart) {
        try {
          const cart = JSON.parse(savedCart);
          const totalItems = cart.reduce((sum: number, item: any) => sum + item.quantity, 0);
          setCartCount(totalItems);
        } catch (e) {
          setCartCount(0);
        }
      } else {
        setCartCount(0);
      }
    };

    // Initial load
    updateCartCount();

    // Listen for storage events
    window.addEventListener("storage", updateCartCount);
    
    // Custom event for same-page updates
    window.addEventListener("cartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("cartUpdated", updateCartCount);
    };
  }, []);

  useEffect(() => {
    // Update cart count when pathname changes
    const savedCart = localStorage.getItem("cart");
    if (savedCart) {
      try {
        const cart = JSON.parse(savedCart);
        const totalItems = cart.reduce((sum: number, item: any) => sum + item.quantity, 0);
        setCartCount(totalItems);
      } catch (e) {
        setCartCount(0);
      }
    } else {
      setCartCount(0);
    }
  }, [pathname]);

  const isActive = (path: string) => pathname === path;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg">
      <div className="flex justify-around items-center h-16">
        <Link
          href="/menu"
          className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${
            isActive("/menu")
              ? "text-maid-cafe-primary"
              : "text-gray-600 hover:text-maid-cafe-primary"
          }`}
        >
          <UtensilsCrossed size={24} />
          <span className="text-xs mt-1">Thực đơn</span>
        </Link>
        <Link
          href="/tray"
          className={`flex flex-col items-center justify-center flex-1 h-full transition-colors relative ${
            isActive("/tray")
              ? "text-maid-cafe-primary"
              : "text-gray-600 hover:text-maid-cafe-primary"
          }`}
        >
          <ShoppingCart size={24} />
          {cartCount > 0 && (
            <span className="absolute top-2 right-1/4 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">
              {cartCount}
            </span>
          )}
          <span className="text-xs mt-1">Khay</span>
        </Link>
        <Link
          href="/orders"
          className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${
            isActive("/orders")
              ? "text-maid-cafe-primary"
              : "text-gray-600 hover:text-maid-cafe-primary"
          }`}
        >
          <Clipboard size={24} />
          <span className="text-xs mt-1">Đơn hàng</span>
        </Link>
      </div>
    </nav>
  );
}