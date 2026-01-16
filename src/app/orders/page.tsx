"use client";

import { useState, useEffect } from "react";
import BottomNav from "../BottomNav";
import Image from "next/image";
import { Clock, Check, X, FileText, CreditCard, Crown } from "lucide-react";
import { api, OrderStatus } from "@/lib/api";
import React from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

type TabType = "all" | "pending" | "processing" | "completed" | "cancelled";

interface OrderItem {
  id: number;
  menuItem: {
    id: number;
    name: string;
    noServicePrice: number;
    withServicePrice: number;
    category: {
      id: number;
      name: string;
    };
    imageUrl?: string;
  };
  price: number;
  quantity: number;
}

interface Order {
  id: number;
  tableNumber: string;
  note?: string;
  paid: boolean;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
  VIP: boolean;
  totalAmount: number;
}

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState<TabType>("pending");
  const [orders, setOrders] = useState<Order[]>([]);
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<Order | null>(null);

  useEffect(() => {
    fetchOrders();
    
    // Setup STOMP WebSocket connection for real-time order updates
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";
    const wsUrl = `${baseUrl}/ws`; // WebSocket endpoint
    
    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      debug: (str) => {
        console.log('STOMP Debug:', str);
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    client.onConnect = () => {
      console.log('STOMP client connected');
      
      // Subscribe to order updates topic
      client.subscribe('/topic/orders', (message) => {
        try {
          const updatedOrder: Order = JSON.parse(message.body);
          console.log('Received order update:', updatedOrder);
          
          setOrders((prevOrders) => {
            // Check if order already exists
            const existingIndex = prevOrders.findIndex(o => o.id === updatedOrder.id);
            
            if (existingIndex >= 0) {
              // Update existing order
              const newOrders = [...prevOrders];
              newOrders[existingIndex] = updatedOrder;
              // Re-sort to maintain VIP priority
              return sortOrdersByVIP(newOrders);
            } else {
              // Add new order and sort by VIP status
              const newOrders = [updatedOrder, ...prevOrders];
              return sortOrdersByVIP(newOrders);
            }
          });
        } catch (error) {
          console.error('Error parsing order message:', error);
        }
      });
    };

    client.onStompError = (frame) => {
      console.error('STOMP error:', frame);
    };

    client.onWebSocketClose = () => {
      console.log('WebSocket connection closed');
    };

    client.activate();
    
    // Cleanup on component unmount
    return () => {
      if (client.active) {
        client.deactivate();
      }
    };
  }, []);

  const sortOrdersByVIP = (ordersList: Order[]) => {
    return ordersList.sort((a, b) => {
      // First sort by VIP status (VIP orders first)
      if (a.VIP && !b.VIP) return -1;
      if (!a.VIP && b.VIP) return 1;
      // Then sort by creation date (newest first)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const data = await api.getOrders();
      setOrders(sortOrdersByVIP(data));
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (isoString: string) => {
    const date = new Date(isoString);
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    return `${hours}:${minutes} - ${day}-${month}`;
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-600">
            <Clock size={12} />
            Chờ
          </span>
        );
      case "PROCESSING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-600">
            <Clock size={12} />
            Đang làm
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-600">
            <Check size={12} />
            Hoàn thành
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-600">
            <X size={12} />
            Đã hủy
          </span>
        );
      default:
        return null;
    }
  };

  const getOrderTotal = (order: Order) => {
    // Use totalAmount from backend if available, otherwise calculate
    return order.totalAmount || order.items.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getFilteredOrders = () => {
    switch (activeTab) {
      case "pending":
        return orders.filter((order) => order.status === "PENDING");
      case "processing":
        return orders.filter((order) => order.status === "PROCESSING");
      case "completed":
        return orders.filter((order) => order.status === "COMPLETED");
      case "cancelled":
        return orders.filter((order) => order.status === "CANCELLED");
      default:
        return orders;
    }
  };

  const getTabCounts = () => {
    return {
      all: orders.length,
      pending: orders.filter((order) => order.status === "PENDING").length,
      processing: orders.filter((order) => order.status === "PROCESSING").length,
      completed: orders.filter((order) => order.status === "COMPLETED").length,
      cancelled: orders.filter((order) => order.status === "CANCELLED").length,
    };
  };

  const handlePayment = (order: Order) => {
    setSelectedOrderForPayment(order);
    setShowPaymentModal(true);
  };

  const handlePaymentComplete = async () => {
    if (!selectedOrderForPayment) return;
    
    setIsSubmitting(true);
    try {
      // Move order to COMPLETED after payment
      await api.updateOrderStatus(selectedOrderForPayment.id, "COMPLETED");
      await fetchOrders();
      setShowPaymentModal(false);
      setSelectedOrderForPayment(null);
      setExpandedOrderId(null);
    } catch (error) {
      console.error("Error processing payment:", error);
      alert("Có lỗi xảy ra khi xử lý thanh toán");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartProcessing = async (orderId: number) => {
    setIsSubmitting(true);
    try {
      await api.updateOrderStatus(orderId, "PROCESSING");
      await fetchOrders();
    } catch (error) {
      console.error("Error starting order:", error);
      alert("Có lỗi xảy ra khi bắt đầu làm đơn hàng");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComplete = async (orderId: number) => {
    setIsSubmitting(true);
    try {
      await api.updateOrderStatus(orderId, "COMPLETED");
      await fetchOrders();
      setExpandedOrderId(null);
    } catch (error) {
      console.error("Error completing order:", error);
      alert("Có lỗi xảy ra khi hoàn thành đơn hàng");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async (orderId: number) => {
    setIsSubmitting(true);
    try {
      await api.updateOrderStatus(orderId, "CANCELLED");
      await fetchOrders();
      setExpandedOrderId(null);
    } catch (error) {
      console.error("Error cancelling order:", error);
      alert("Có lỗi xảy ra khi hủy đơn hàng");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleExpand = (orderId: number) => {
    setExpandedOrderId(expandedOrderId === orderId ? null : orderId);
  };

  const filteredOrders = getFilteredOrders();
  const tabCounts = getTabCounts();

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b shadow-sm">
        <div className="text-center py-4">
          <h1 className="text-xl font-semibold text-maid-cafe-primary">JSC Ordering System</h1>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab("all")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${
              activeTab === "all"
                ? "text-maid-cafe-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Tất cả ({tabCounts.all})
            {activeTab === "all" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-maid-cafe-primary" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("pending")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${
              activeTab === "pending"
                ? "text-maid-cafe-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Chờ ({tabCounts.pending})
            {activeTab === "pending" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-maid-cafe-primary" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("processing")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${
              activeTab === "processing"
                ? "text-maid-cafe-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Đang xử lý ({tabCounts.processing})
            {activeTab === "processing" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-maid-cafe-primary" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("completed")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${
              activeTab === "completed"
                ? "text-maid-cafe-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Hoàn thành ({tabCounts.completed})
            {activeTab === "completed" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-maid-cafe-primary" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("cancelled")}
            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${
              activeTab === "cancelled"
                ? "text-maid-cafe-primary"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Đã hủy ({tabCounts.cancelled})
            {activeTab === "cancelled" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-maid-cafe-primary" />
            )}
          </button>
        </div>
      </header>

      <main className="p-4">
        {loading ? (
          <div className="text-center py-8 text-gray-500">Đang tải...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-gray-300 mb-4">
              <Clock size={80} className="mx-auto" />
            </div>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">
              Chưa có đơn hàng
            </h2>
            <p className="text-gray-500">
              Các đơn hàng sẽ xuất hiện ở đây
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const isExpanded = expandedOrderId === order.id;
              const totalPrice = getOrderTotal(order);

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-lg shadow-sm overflow-hidden"
                >
                  {/* Order Header - Always visible */}
                  <div
                    onClick={() => toggleExpand(order.id)}
                    className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-gray-900">
                          Đơn #{order.id}
                        </h3>
                        {order.VIP && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-maid-cafe-primary text-white">
                            <Crown size={12} />
                            VIP
                          </span>
                        )}
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded">
                          Bàn {order.tableNumber}
                        </span>
                        {getStatusBadge(order.status)}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          {totalPrice.toLocaleString()}đ
                        </p>
                        <p className="text-xs text-gray-500">
                          {order.items.length} món
                        </p>
                      </div>
                    </div>

                    {!order.paid && (
                      <div className="mb-2">
                        <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-600">
                          Chưa thanh toán
                        </span>
                      </div>
                    )}

                    <p className="text-xs text-gray-500 mb-2">
                      {formatTimestamp(order.createdAt)}
                    </p>

                    {/* Items summary when collapsed */}
                    {!isExpanded && (
                      <p className="text-sm text-gray-600">
                        {order.items
                          .map((item) => `${item.quantity}x ${item.menuItem.name}`)
                          .join(", ")}
                      </p>
                    )}

                    {/* Note display when collapsed */}
                    {!isExpanded && order.note && (
                      <div className="mt-2 bg-cyan-100 text-cyan-800 rounded-lg p-2 flex items-start gap-2">
                        <FileText size={14} className="flex-shrink-0 mt-0.5" />
                        <p className="text-xs">
                          <span className="font-medium">Ghi chú:</span> {order.note}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Expanded content */}
                  {isExpanded && (
                    <div className="border-t">
                      {/* Note display when expanded */}
                      {order.note && (
                        <div className="p-4 pb-0">
                          <div className="bg-cyan-100 text-cyan-800 rounded-lg p-3 flex items-start gap-2">
                            <FileText size={16} className="flex-shrink-0 mt-0.5" />
                            <p className="text-sm">
                              <span className="font-medium">Ghi chú:</span> {order.note}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Order items */}
                      <div className="p-4 space-y-3">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-3"
                          >
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900 text-sm">
                                {item.menuItem.name}
                              </h4>
                              <p className="text-xs text-gray-500">
                                {item.price.toLocaleString()}đ x {item.quantity}
                              </p>
                            </div>
                            <p className="font-semibold text-gray-900">
                              {(item.price * item.quantity).toLocaleString()}đ
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Action buttons */}
                      {order.status !== "COMPLETED" && order.status !== "CANCELLED" && (
                        <div className="p-4 pt-0 flex gap-3">
                          {order.status === "PENDING" ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartProcessing(order.id);
                              }}
                              disabled={isSubmitting}
                              className="flex-1 bg-maid-cafe-primary text-white py-3 px-4 rounded-lg hover:bg-opacity-90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                              <Clock size={16} />
                              Bắt đầu làm
                            </button>
                          ) : order.status === "PROCESSING" ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePayment(order);
                              }}
                              disabled={isSubmitting}
                              className="flex-1 bg-maid-cafe-primary text-white py-3 px-4 rounded-lg hover:bg-opacity-90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                              <CreditCard size={16} />
                              Thanh toán
                            </button>
                          ) : null}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCancel(order.id);
                            }}
                            disabled={isSubmitting}
                            className="flex-shrink-0 bg-white border border-red-500 text-red-500 py-3 px-6 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                          >
                            <X size={16} />
                            Hủy
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />

      {/* Loading Spinner Overlay */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-black opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-maid-cafe-primary"></div>
            <p className="text-gray-700 font-medium">Đang xử lý...</p>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedOrderForPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full relative">
            <button
              onClick={() => {
                setShowPaymentModal(false);
                setSelectedOrderForPayment(null);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
            >
              <X size={24} />
            </button>

            <h2 className="text-xl font-semibold text-gray-900 pt-6 px-6 pb-2">
              Thanh toán đơn hàng #{selectedOrderForPayment.id}
            </h2>

            <div className="p-6 space-y-4">
              {/* Order Total */}
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-gray-600 mb-1">Tổng thanh toán</p>
                <p className="text-2xl font-bold text-gray-900">
                  {getOrderTotal(selectedOrderForPayment).toLocaleString('vi-VN')}₫
                </p>
              </div>

              {/* QR Code */}
              <div className="bg-white border-2 border-gray-200 rounded-lg p-4">
                <p className="text-gray-700 text-center mb-3">Quét mã QR để thanh toán</p>
                <div className="flex justify-center">
                  <img
                    src={`https://img.vietqr.io/image/MB-0776706371-compact.png?amount=${Math.round(getOrderTotal(selectedOrderForPayment))}&addInfo=JSC Maid Cafe Don ${selectedOrderForPayment.id}`}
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
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedOrderForPayment(null);
                  }}
                  disabled={isSubmitting}
                  className="w-full bg-white border border-red-500 text-red-500 py-3 px-4 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                >
                  Hủy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
