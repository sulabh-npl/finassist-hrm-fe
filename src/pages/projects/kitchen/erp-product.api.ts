/**
 * Thin wrapper around the ERP's product creation API.
 * Used by the kitchen module to register kitchen items as ERP products/SKUs
 * so they appear in the POS sale screen.
 *
 * Import path assumes this file sits alongside the kitchen module folders.
 * Adjust the apiClient import path to match your project structure.
 */
import { apiClient } from "@/utils/api";

// --- Slug / code helpers (mirrors the ERP's own logic) ---
const randomToken = (length = 6): string => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
};

const toNamePrefix = (value: string): string =>
    value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4).padEnd(4, "X");

const toSlug = (value: string): string =>
    value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const createSkuCode = (name: string) => `SKU-${toNamePrefix(name)}-${randomToken(6)}`;
const createBarcode = (name: string) => `BC-${toNamePrefix(name)}-${randomToken(8)}`;
const createSlug = (name: string) => `${toSlug(name) || "kitchen-item"}-${randomToken(5).toLowerCase()}`;

export interface CreatedSKU {
    id: string;
    name: string;
    sellingPrice: number;
}

/**
 * Creates a product + SKU in the ERP for a kitchen item.
 * - manageStock: false  — food isn't tracked like inventory
 * - taxRate: "NO_TAX"   — adjust if your property charges VAT on food
 * - Returns the SKU id to store on KitchenItem.sku_id
 */
export async function registerKitchenItemAsProduct(
    projectId: string,
    item: { name: string; description?: string; price: number; photo?: string }
): Promise<CreatedSKU> {
    const payload = {
        name: item.name,
        description: item.description || null,
        slug: createSlug(item.name),
        taxRate: "NO_TAX" as const,
        imageUrls: item.photo ? [item.photo] : [],
        tags: ["kitchen"],
        isActive: true,
        skus: [
            {
                name: item.name,
                description: item.description || null,
                code: createSkuCode(item.name),
                barcode: createBarcode(item.name),
                buyingPrice: 0,
                sellingPrice: item.price,
                manageStock: false,   // food — no stock tracking
                minStockLevel: 0,
                stockTrackingMethod: "LOCATION" as const,
                valuationMethod: "FIFO" as const,
                autoUpdate: true,
            },
        ],
    };

    const res = await apiClient.post(
        `/projects/${projectId}/inventory/products`,
        payload,
    );

    // createProduct returns the Product; skus[0] is our SKU
    const product = res.data.data;
    const sku = product.skus?.[0];
    if (!sku) throw new Error("Product created but no SKU returned");

    return { id: sku.id, name: sku.name, sellingPrice: sku.sellingPrice };
}

/**
 * Updates the ERP SKU price when a kitchen item's price changes.
 */
export async function syncKitchenItemPrice(
    projectId: string,
    skuId: string,
    price: number,
): Promise<void> {
    await apiClient.put(
        `/projects/${projectId}/inventory/products/skus/${skuId}`,
        {
            name: undefined,   // not updating name
            sellingPrice: price,
            buyingPrice: 0,
            autoUpdate: true,
            isActive: true,
            minStockLevel: 0,
            stockTrackingMethod: "LOCATION",
        },
    );
}