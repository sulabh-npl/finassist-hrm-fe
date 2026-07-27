import { KITCHEN_API_URL } from "../config";

export const getOrders = async (projectId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/orders/?property_id=${projectId}`);
  if (!res.ok) throw new Error("Failed to fetch orders");
  return res.json();
};

export const getOrderById = async (orderId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/orders/${orderId}`);
  if (!res.ok) throw new Error("Failed to fetch order");
  return res.json();
};

export const updateOrderItemStatus = async (
  orderItemId: string,
  status: "ORDERED" | "PREPARING" | "READY" | "DINED"
) => {
  const res = await fetch(
    `${KITCHEN_API_URL}/kitchen/orders/items/${orderItemId}/status?status=${status}`,
    { method: "PATCH" }
  );
  if (!res.ok) throw new Error("Failed to update status");
  return res.json();
};

export const assignOrderItemStaff = async (
  orderItemId: string,
  staffId: string | null,
  assignedBy?: string
) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/orders/items/${orderItemId}/assign`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ staff_id: staffId, assigned_by: assignedBy }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Failed to assign staff");
  }
  return res.json();
};

export const createKitchenOrder = async (data: {
  pos_order_id: string;
  pos_order_name: string;
  property_id: string;
  stock_location_id: string;
  table_ref?: string | null;
  notes?: string | null;
  items: { kitchen_item_id: string; notes?: string | null }[];
}) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/orders/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to notify kitchen");
  return res.json();
};