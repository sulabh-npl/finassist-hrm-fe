export const RESTRICTED_MIN_DATE = "2025-05-01";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const pad2 = (n: number) => String(n).padStart(2, "0");

export function getTodayInputDate(now: Date = new Date()): string {
    const y = now.getFullYear();
    const m = pad2(now.getMonth() + 1);
    const d = pad2(now.getDate());
    return `${y}-${m}-${d}`;
}

export function isValidDateInput(value: string): boolean {
    if (!DATE_RE.test(value)) return false;
    const [y, m, d] = value.split("-").map(Number);
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return false;
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function clampOrRejectRestrictedDate(
    value: string,
    now: Date = new Date(),
):
    | { ok: true; value: string }
    | { ok: false; reason: "before_min" | "after_max" | "invalid" } {
    if (!isValidDateInput(value)) return { ok: false, reason: "invalid" };

    const min = RESTRICTED_MIN_DATE;
    const max = getTodayInputDate(now);

    // String comparison is safe for YYYY-MM-DD.
    if (value < min) return { ok: false, reason: "before_min" };
    if (value > max) return { ok: false, reason: "after_max" };

    return { ok: true, value };
}

export function combineDateWithCurrentLocalTime(dateInput: string, now: Date = new Date()): Date {
    const [y, m, d] = dateInput.split("-").map(Number);
    return new Date(
        y,
        m - 1,
        d,
        now.getHours(),
        now.getMinutes(),
        now.getSeconds(),
        now.getMilliseconds(),
    );
}

export function combineDateWithCurrentLocalTimeString(
    dateInput: string,
    now: Date = new Date(),
): string {
    const hh = pad2(now.getHours());
    const mm = pad2(now.getMinutes());
    const ss = pad2(now.getSeconds());
    return `${dateInput}T${hh}:${mm}:${ss}`;
}

export function getDatePart(dateTime: string): string {
    // Works for "YYYY-MM-DD" and "YYYY-MM-DDTHH:mm..." forms.
    return dateTime.slice(0, 10);
}

export function parseLocalDateTimeString(dateTime: string): Date | null {
    // Accepts "YYYY-MM-DD" (treated as start-of-day local) or "YYYY-MM-DDTHH:mm:ss".
    const datePart = getDatePart(dateTime);
    if (!isValidDateInput(datePart)) return null;

    const [y, m, d] = datePart.split("-").map(Number);

    if (dateTime.length <= 10) {
        return new Date(y, m - 1, d, 0, 0, 0, 0);
    }

    const timePart = dateTime.split("T")[1] || "";
    const [hhRaw, mmRaw, ssRaw] = timePart.split(":");
    const hh = Number(hhRaw);
    const mm = Number(mmRaw);
    const ss = Number(ssRaw);
    if (![hh, mm, ss].every((n) => Number.isFinite(n))) return null;

    return new Date(y, m - 1, d, hh, mm, ss, 0);
}
