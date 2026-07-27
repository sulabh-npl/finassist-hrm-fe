import { KITCHEN_API_URL } from "../config";

export const getKitchenItems = async (projectId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/items/?property_id=${projectId}`);
  if (!res.ok) throw new Error("Failed to fetch kitchen items");
  return res.json();
};

export const getKitchenItemById = async (itemId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/items/${itemId}`);
  if (!res.ok) throw new Error("Failed to fetch kitchen item");
  return res.json();
};

export const createKitchenItem = async (projectId: string, data: Record<string, any>) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/items/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, property_id: projectId }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Failed to create kitchen item");
  }
  return res.json();
};

export const updateKitchenItem = async (itemId: string, data: Record<string, any>) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/items/${itemId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Failed to update kitchen item");
  }
  return res.json();
};

export const deleteKitchenItem = async (itemId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/items/${itemId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete kitchen item");
};