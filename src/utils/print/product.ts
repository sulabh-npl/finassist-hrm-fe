import type { Product } from "@/types/inventory";
import type { Project } from "@/types/project";
import { generateFinAssistDocument } from "./template";

export const printProductDetails = (
    product: Product,
    project?: Project,
    isDownload: boolean = false,
): void => {
    // const formatCurrency = (amount: number | null) =>
    //     amount !== null
    //         ? amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    //         : "N/A";

    const rows = [
        ["Tax Rate", `${product.taxRate}%`],
        // ["Buying Price", formatCurrency(product.buyingPrice)],
        // ["Selling Price", formatCurrency(product.sellingPrice)],
        // ["Min Selling Price", formatCurrency(product.minSellingPrice)],
        // ["Dealer Price", formatCurrency(product.dealerPrice)],
    ];

    generateFinAssistDocument({
        title: "PRODUCT DETAILS",
        filename: `Product_${product.id}.pdf`,
        project,
        docNumber: product.code || product.id.slice(0, 8),
        docDate: new Date().toLocaleDateString(),
        metadataLeft: [
            { label: "Product Name", value: product.name },
            { label: "Category", value: product.category?.name || "N/A" },
        ],
        metadataRight: [
            {
                label: "Status",
                value: product.isActive ? "ACTIVE" : "INACTIVE",
                highlight: product.isActive,
            },
        ],
        isDownload,
        table: {
            columns: ["Price Type", "Amount"],
            rows: rows,
        },
    });
};
