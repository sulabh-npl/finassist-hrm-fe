export const formatAmount = (amount: number | string | undefined, includeSymbol = true): string => {
    if (amount === undefined || amount === null) return "-";
    const num = typeof amount === "number" ? amount : parseFloat(amount);
    const formatted = num.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return includeSymbol ? `रु ${formatted}` : `Nrs ${formatted}`;
};
