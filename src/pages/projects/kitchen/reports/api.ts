import { KITCHEN_API_URL } from "../config";

export const getReportsByKitchen = async (kitchenId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/reports/kitchen/${kitchenId}`);
  if (!res.ok) throw new Error("Failed to fetch reports");
  return res.json();
};

export const getReportById = async (reportId: string) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/reports/${reportId}`);
  if (!res.ok) throw new Error("Failed to fetch report");
  return res.json();
};

export const submitReport = async (data: {
  kitchen_id: string;
  date: string;
  global_note?: string;
  submitted_by: string;
  report_items: {
    item_name: string;
    sku_id: string;
    batch_id?: string;
    instance_id?: string;
    quantity: number;
    unit: string;
    note?: string;
  }[];
}) => {
  const res = await fetch(`${KITCHEN_API_URL}/kitchen/reports/`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Failed to submit report");
  }
  return res.json();
};