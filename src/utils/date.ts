import NepaliDate from "nepali-date-converter";

const NEPALI_MONTHS = [
    "Baisakh",
    "Jestha",
    "Asadh",
    "Shrawan",
    "Bhadra",
    "Ashwin",
    "Kartik",
    "Mangsir",
    "Poush",
    "Magh",
    "Falgun",
    "Chaitra",
];

const padZero = (num: number) => num.toString().padStart(2, "0");

export const formatNepaliDate = (dateStr?: string | null) => {
    if (!dateStr) return "";

    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return dateStr;

        const nepaliDate = new NepaliDate(date);
        const bsDate = nepaliDate.getBS();

        return `${bsDate.date} ${NEPALI_MONTHS[bsDate.month]} ${bsDate.year}`;
    } catch (error) {
        // Silently catch Out of Bounds limits and return the original AD string instead of crashing
        return dateStr;
    }
};

export const formatNepaliDateTime = (dateStr?: string | null) => {
    if (!dateStr) return "";

    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return dateStr;

        const nepaliDate = new NepaliDate(date);
        const bsDate = nepaliDate.getBS();

        let hours = date.getHours();
        const minutes = padZero(date.getMinutes());
        const ampm = hours >= 12 ? "PM" : "AM";

        hours = hours % 12;
        hours = hours ? hours : 12;

        const datePart = `${bsDate.date} ${NEPALI_MONTHS[bsDate.month]} ${bsDate.year}`;
        const timePart = `${padZero(hours)}:${minutes} ${ampm}`;

        return `${datePart}, ${timePart}`;
    } catch (error) {
        // Silently catch Out of Bounds limits and return the original AD string
        return dateStr;
    }
};

export const formatDate = (dateStr: string) => {
    const dateFormat = localStorage.getItem("dateFormat");

    if (dateFormat === "BS") {
        // Placeholder for BS date formatting logic
        // You would need to implement the actual conversion from AD to BS here
        return formatNepaliDate(dateStr);
    }

    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

export const formatDateTime = (dateStr: string) => {
    const dateFormat = localStorage.getItem("dateFormat");

    if (dateFormat === "BS") {
        return formatNepaliDateTime(dateStr);
    }

    const date = new Date(dateStr);
    return date.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
};
