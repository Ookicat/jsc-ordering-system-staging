"use client";

import { useState, useEffect } from "react";
import Header from "../Header";
import BottomNav from "../BottomNav";
import Image from "next/image";
import React from "react";
import { api } from "@/lib/api";
import toast, { Toaster } from "react-hot-toast";

type TabType = "food" | "drinks" | "services";

interface MenuItem {
  id: number;
  name: string;
  noServicePrice: number;
  withServicePrice: number;
  category: {
    id: number;
    name: string;
  };
  imageUrl?: string;
}

interface CartItem extends MenuItem {
  quantity: number;
}

export default function MenuPage() {
  const [activeTab, setActiveTab] = useState<TabType>("food");
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tempQuantities, setTempQuantities] = useState<{ [key: string]: number }>({});

  useEffect(() => {
    fetchMenuData();
    // Load cart from localStorage
    const savedCart = localStorage.getItem("cart");
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, []);

  useEffect(() => {
    // Save cart to localStorage and notify other components whenever it changes
    if (cart.length > 0) {
      localStorage.setItem("cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("cartUpdated"));
    } else if (cart.length === 0) {
      localStorage.removeItem("cart");
      window.dispatchEvent(new Event("cartUpdated"));
    }
  }, [cart]);

  const fetchMenuData = async () => {
    try {
      setLoading(true);
      const data = await api.getMenu();
      setMenuItems(data);
    } catch (error) {
      console.error("Error fetching menu data:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = menuItems.filter((item) => {
    if (activeTab === "food") return item.category.name === "Foods";
    if (activeTab === "drinks") return item.category.name === "Drinks";
    if (activeTab === "services") return item.category.name === "Services";
    return false;
  });

  const getQuantity = (itemId: string) => {
    return tempQuantities[itemId] || 1;
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setTempQuantities((prev) => ({
      ...prev,
      [itemId]: Math.max(1, (prev[itemId] || 1) + delta),
    }));
  };

  const addToCart = (item: MenuItem) => {
    const quantity = getQuantity(item.id);
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === item.id);
      if (existingItem) {
        return prevCart.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + quantity }
            : cartItem
        );
      } else {
        return [...prevCart, { ...item, quantity }];
      }
    });
    // Reset temp quantity to 1 after adding
    setTempQuantities((prev) => ({
      ...prev,
      [item.id]: 1,
    }));
    // Show toast notification
    toast.success(`Đã thêm ${quantity} ${item.name} vào khay`);
  };

  return (
    <div className="min-h-screen bg-white pb-20">
      <Toaster 
        position="bottom-center"
        containerStyle={{
          bottom: 80,
        }}
      />
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="p-4 pt-4">
        {loading ? (
          <div className="text-center py-8">Loading...</div>
        ) : (
          <div className="space-y-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-lg p-4 shadow-md flex items-center gap-4"
              >
                <div className="w-20 h-20 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      width={80}
                      height={80}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      No image
                    </div>
                  )}
                </div>
                
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900 mb-1">{item.name}</h3>
                  <p className="text-maid-cafe-primary font-semibold">
                    {item.noServicePrice.toLocaleString()}đ
                  </p>
                  
                  <div className="flex items-center gap-3 mt-3">
                    <div className="flex items-center gap-2 border-[2px] border-gray-300 rounded-lg">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="px-3 py-1 text-gray-600 hover:bg-gray-100"
                      >
                        −
                      </button>
                      <span className="w-8 text-center font-medium">
                        {getQuantity(item.id)}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="px-3 py-1 text-gray-600 hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>
                    
                    <button
                      onClick={() => addToCart(item)}
                      className="flex-1 bg-maid-cafe-primary hover:bg-opacity-90 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                    >
                      Chọn món
                    </button>
                  </div>
                </div>
              </div>
            ))}
            
            {filteredItems.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                Không có món nào trong danh mục này
              </div>
            )}
          </div>
        )}
      </main>
      
      <BottomNav />
    </div>
  );
}