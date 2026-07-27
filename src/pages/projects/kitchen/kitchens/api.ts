import { KITCHEN_API_URL } from "../config";

export const getKitchens = async (projectId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/kitchens/?property_id=${projectId}`);
  if (!res.ok) throw new Error("Failed to fetch kitchens");
  return res.json();
};

export const getKitchenById = async (kitchenId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/kitchens/${kitchenId}`);
  if (!res.ok) throw new Error("Failed to fetch kitchen");
  return res.json();
};

export const createKitchen = async (projectId: string, data: Record<string, any>) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/kitchens/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, property_id: projectId }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Failed to create kitchen");
  }
  return res.json();
};

export const updateKitchen = async (kitchenId: string, data: Record<string, any>) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/kitchens/${kitchenId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Failed to update kitchen");
  }
  return res.json();
};

export const deleteKitchen = async (kitchenId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/kitchens/${kitchenId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete kitchen");
};

export const assignItemToKitchen = async (kitchenId: string, itemId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/kitchens/${kitchenId}/items/${itemId}`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to assign item");
};

export const unassignItemFromKitchen = async (kitchenId: string, itemId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/kitchens/${kitchenId}/items/${itemId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to unassign item");
};

export const getMyKitchenDashboard = async (projectId: string, staffId: string) => {
  const res = await fetch(
    `${KITCHEN_API_URL}/kitchen/kitchens/dashboard/mine?property_id=${projectId}&staff_id=${staffId}`
  );
  if (!res.ok) throw new Error("Failed to fetch kitchen dashboard summary");
  return res.json();
};

export const getKitchenBoard = async (kitchenId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/kitchens/${kitchenId}/board`);
  if (!res.ok) throw new Error("Failed to fetch kitchen board");
  return res.json();
};

export const acceptOrderItem = async (orderItemId: string, kitchenId: string) => {
  const res = await fetch(
    `${KITCHEN_API_URL}/kitchen/orders/items/${orderItemId}/accept?kitchen_id=${kitchenId}`,
    { method: "POST" }
  );
  if (!res.ok) throw new Error("Failed to accept order item");
  return res.json();
};

export const markItemReady = async (orderItemId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/orders/items/${orderItemId}/ready`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to mark item ready");
  return res.json();
};

export const markItemDined = async (orderItemId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/orders/items/${orderItemId}/dined`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to mark item dined");
  return res.json();
};

export const getKitchenStaffAssignments = async (kitchenId: string) => {
  const res = await fetch(
    `${KITCHEN_API_URL}/kitchen/kitchens/staff-assignments?entity_type=kitchen&entity_id=${kitchenId}`
  );
  if (!res.ok) throw new Error("Failed to fetch staff assignment history");
  return res.json();
};