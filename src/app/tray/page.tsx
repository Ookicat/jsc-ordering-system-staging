"use client";

import { useState, useEffect } from "react";
import BottomNav from "../BottomNav";
import Image from "next/image";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { api, CreateOrderRequest } from "@/lib/api";
import React from "react";
import toast, { Toaster } from "react-hot-toast";

interface CartItem {
  id: number;
  name: string;
  noServicePrice: number;
  withServicePrice: number;
  quantity: number;
  category: {
    id: number;
    name: string;
  };
  imageUrl?: string;
}

export default function TrayPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [tableNumber, setTableNumber] = useState("");
  const [orderType, setOrderType] = useState<"dine-in" | "takeout">("dine-in");
  const [note, setNote] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useEffect(() => {
    // Load cart from localStorage
    const savedCart = localStorage.getItem("cart");
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
    setIsInitialLoad(false);
    // Trigger cart update event so BottomNav refreshes
    window.dispatchEvent(new Event("cartUpdated"));
  }, []);

  useEffect(() => {
    // Save cart to localStorage whenever it changes (but not on initial load)
    if (!isInitialLoad) {
      localStorage.setItem("cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("cartUpdated"));
    }
  }, [cart, isInitialLoad]);

  const updateQuantity = (itemId: number, delta: number) => {
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === itemId
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item
      )
    );
  };

  const removeItem = (itemId: number) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== itemId));
  };

  const hasServiceInCart = () => {
    return cart.some((item) => item.category.name === "Services");
  };

  const getItemPrice = (item: CartItem) => {
    return hasServiceInCart() ? item.withServicePrice : item.noServicePrice;
  };

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + getItemPrice(item) * item.quantity, 0);
  };

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    if (!tableNumber) {
      toast.error("Vui lòng chọn số bàn trước khi đặt món!");
      return;
    }
    setShowPaymentModal(true);
  };

  const handlePaymentComplete = async () => {
    setIsSubmitting(true);
    try {
      const orderData: CreateOrderRequest = {
        tableNumber,
        note,
        items: cart.map((item) => ({
          menuItemId: item.id,
          quantity: item.quantity,
        })),
        paid: true,
      };

      await api.createOrder(orderData);

      // Clear cart after successful order
      setCart([]);
      localStorage.removeItem("cart");
      setNote("");
      setShowPaymentModal(false);
      toast.success("Đơn hàng đã được đặt thành công!");

    } catch (error) {
      console.error("Error creating order:", error);
      toast.error("Có lỗi xảy ra khi đặt hàng. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentLater = async () => {
    setIsSubmitting(true);
    try {
      const orderData: CreateOrderRequest = {
        tableNumber,
        note,
        items: cart.map((item) => ({
          menuItemId: item.id,
          quantity: item.quantity,
        })),
        paid: false,
      };

      await api.createOrder(orderData);

      // Clear cart after successful order
      setCart([]);
      localStorage.removeItem("cart");
      setNote("");
      setShowPaymentModal(false);
      toast.success("Đơn hàng đã được đặt thành công!");


    } catch (error) {
      console.error("Error creating order:", error);
      toast.error("Có lỗi xảy ra khi đặt hàng. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <Toaster position="top-center" />
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white border-b shadow-sm">
        <div className="text-center py-4">
          <h1 className="text-xl font-semibold text-maid-cafe-primary">JSC Ordering System</h1>
        </div>
      </header>

      <main className="p-4">
        {cart.length === 0 ? (
          // Empty state
          <div className="flex flex-col items-center justify-center py-20">
            <ShoppingBag size={80} className="text-gray-300 mb-4" />
            <h2 className="text-xl font-semibold text-gray-700 mb-2">
              Khay trống
            </h2>
            <p className="text-gray-500 text-center">
              Thêm món từ menu vào khay để bắt đầu
            </p>
          </div>
        ) : (
          // Cart items
          <div className="flex flex-col h-[calc(100vh-180px)]">
            {/* Table selection and order type - Fixed at top */}
            <div className="space-y-4 mb-4 flex-shrink-0">
              <div className="bg-white rounded-lg p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-gray-900">Món đã chọn</h2>
                  <select
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="border-[2px] border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-maid-cafe-primary"
                  >
                    <option value="" disabled>Chọn bàn...</option>
                    {[...Array(9)].map((_, i) => {
                      const tableNum = i + 1;
                      const isVIP = tableNum >= 7;
                      return (
                        <option key={tableNum} value={String(tableNum)}>
                          Bàn {tableNum}{isVIP ? ' (VIP)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="bg-white rounded-lg p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-gray-700">Loại đơn:</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setOrderType("dine-in")}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${orderType === "dine-in"
                          ? "bg-maid-cafe-primary text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                      Tại quán
                    </button>
                    <button
                      onClick={() => {
                        if (hasServiceInCart()) {
                          toast.error("Dịch vụ yêu cầu trải nghiệm tại quán!");
                        } else {
                          setOrderType("takeout");
                        }
                      }}
                      disabled={hasServiceInCart()}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        orderType === "takeout"
                          ? "bg-maid-cafe-primary text-white"
                          : hasServiceInCart()
                          ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                      Mang đi
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Scrollable cart items and note */}
            <div className="flex-1 overflow-y-auto space-y-4 mb-4">
              {/* Cart items */}
              {cart.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-lg p-4 shadow-sm flex items-center gap-4"
              >
                <div className="w-16 h-16 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                      No img
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <h3 className="font-medium text-gray-900 mb-1">{item.name}</h3>
                  <div className="text-sm mb-2 flex items-center gap-2">
                    {hasServiceInCart() ? (
                      <>
                        <span className="text-gray-400 line-through">
                          {item.noServicePrice.toLocaleString()}đ
                        </span>
                        <span className="text-maid-cafe-primary font-semibold">
                          {item.withServicePrice.toLocaleString()}đ
                        </span>
                      </>
                    ) : (
                      <span className="text-maid-cafe-primary font-semibold">
                        {item.noServicePrice.toLocaleString()}đ
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 border-[2px] border-gray-300 rounded-lg">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="px-2 py-1 text-gray-600 hover:bg-gray-100"
                      >
                        −
                      </button>
                      <span className="w-8 text-center font-medium text-sm">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="px-2 py-1 text-gray-600 hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-semibold text-gray-900">
                      {(getItemPrice(item) * item.quantity).toLocaleString()}đ
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => removeItem(item.id)}
                  className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            ))}

              
            </div>

            {/* Total and order button - Fixed at bottom */}
            <div className="bg-white rounded-lg p-4 shadow-sm space-y-4 flex-shrink-0">
              {/* Note section */}
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-3">
                  Ghi chú cho bếp
                </h3>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Thêm ghi chú đặc biệt..."
                  className="w-full border-[2px] border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-maid-cafe-primary"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-900">Tổng cộng</span>
                <span className="text-xl font-bold text-gray-900">
                  {getTotalPrice().toLocaleString()}đ
                </span>
              </div>
              <button
                onClick={handlePlaceOrder}
                className="w-full bg-maid-cafe-primary hover:bg-opacity-90 text-white font-semibold py-3 rounded-lg transition-colors"
              >
                Đặt Món
              </button>
            </div>
          </div>
        )}
      </main>

      <BottomNav />

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full relative">
            <button
              onClick={() => setShowPaymentModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <X size={24} />
            </button>

            <h2 className="text-xl font-semibold text-gray-900 pt-6 px-6 pb-2">
              Thanh toán đơn hàng
            </h2>

            <div className="p-6 space-y-4">
              {/* Order Total */}
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-gray-600 mb-1">Tổng thanh toán</p>
                <p className="text-2xl font-bold text-gray-900">
                  {getTotalPrice().toLocaleString('vi-VN')}₫
                </p>
              </div>

              {/* QR Code */}
              <div className="bg-white border-2 border-gray-200 rounded-lg p-4">
                <p className="text-gray-700 text-center mb-3">Quét mã QR để thanh toán</p>
                <div className="flex justify-center">
                  <img
                    src={`https://img.vietqr.io/image/MB-0776706371-compact.png?amount=${Math.round(getTotalPrice())}&addInfo=JSC Maid Cafe - ${orderType === "dine-in" ? "Tại quán" : "Mang đi"}`}
                    alt="VietQR Payment QR Code"
                    className="w-64 h-64 object-contain"
                  />
                </div>
                <p className="text-gray-500 text-center mt-2 text-xs">
                  Mở app ngân hàng hoặc MoMo và quét mã QR
                </p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={handlePaymentComplete}
                  disabled={isSubmitting}
                  className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Đang xử lý..." : "Đã thanh toán"}
                </button>
                <button
                  onClick={handlePaymentLater}
                  disabled={isSubmitting}
                  className="w-full bg-gray-500 text-white py-3 px-4 rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50"
                >
                  Thanh toán sau
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
