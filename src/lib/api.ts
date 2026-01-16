// API Configuration
const API_BASE_URL = process.env.API_URL || "http://localhost:8081";

// API endpoints
export const API_ENDPOINTS = {
  menu: `${API_BASE_URL}/api/orders/menu`,
  orders: `${API_BASE_URL}/api/orders`,
  tray: `${API_BASE_URL}/api/tray`,
} as const;

// Types
export interface OrderItem {
  menuItemId: number;
  quantity: number;
}

export interface CreateOrderRequest {
  tableNumber: string;
  note?: string;
  items: OrderItem[];
  paid: boolean;
}

export type OrderStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "CANCELLED";
export type SortDirection = "asc" | "desc";

export interface GetOrdersParams {
  status?: OrderStatus;
  sort?: SortDirection;
}

// Generic fetch wrapper with error handling
export async function apiClient<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const config: RequestInit = {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(endpoint, config);

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("API request failed:", error);
    throw error;
  }
}

// API methods
export const api = {
  // Get menu items
  getMenu: () => apiClient<any[]>(API_ENDPOINTS.menu),

  // Get all orders with optional filtering and sorting
  getOrders: (params?: GetOrdersParams) => {
    const queryParams = new URLSearchParams();
    if (params?.status) queryParams.append("status", params.status);
    if (params?.sort) queryParams.append("sort", params.sort);
    
    const url = queryParams.toString() 
      ? `${API_ENDPOINTS.orders}/?${queryParams.toString()}`
      : `${API_ENDPOINTS.orders}/`;
    
    return apiClient<any[]>(url);
  },

  // Create a new order
  createOrder: (orderData: CreateOrderRequest) =>
    apiClient(API_ENDPOINTS.orders + "/", {
      method: "POST",
      body: JSON.stringify(orderData),
    }),

  // Update order status
  updateOrderStatus: (orderId: number, status: OrderStatus) =>
    apiClient(`${API_ENDPOINTS.orders}/${orderId}/status?status=${status}`, {
      method: "PATCH",
    }),
};
