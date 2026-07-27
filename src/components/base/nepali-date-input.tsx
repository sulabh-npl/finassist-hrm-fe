import React, { useState, useEffect, useRef, useMemo } from "react";
import NepaliDate from "nepali-date-converter";

// --- Types & Interfaces ---

export interface NepaliDateInputProps {
    id?: string;
    value?: string | null; // Now explicitly handles potential null/undefined from forms
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    min?: string;
    max?: string;
}

// --- Safe Conversion Helpers ---

/**
 * Convert BS to AD with Try/Catch fallback
 * Returns null if the date is out of the 2000-2090 BS range.
 */
export function convertBsToAd(bsYear: number, bsMonth: number, bsDay: number) {
    try {
        const nepaliDate = new NepaliDate(bsYear, bsMonth - 1, bsDay);
        const adDate = nepaliDate.toJsDate();
        return {
            year: adDate.getFullYear(),
            month: adDate.getMonth() + 1,
            day: adDate.getDate(),
        };
    } catch (error) {
        return null; // Suppress crash
    }
}

/**
 * Convert AD to BS with Try/Catch fallback
 * Returns null if the AD date falls outside the 2000-2090 BS range.
 */
export function convertAdToBs(adYear: number, adMonth: number, adDay: number) {
    try {
        const jsDate = new Date(adYear, adMonth - 1, adDay);
        const nepaliDate = new NepaliDate(jsDate);
        const bsDate = nepaliDate.getBS();
        return {
            year: bsDate.year,
            month: bsDate.month + 1,
            day: bsDate.date,
        };
    } catch (error) {
        return null; // Suppress crash
    }
}

// --- Internal Utilities ---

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

const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const padZero = (num: number) => num.toString().padStart(2, "0");

const formatAdDateStr = (year: number, month: number, day: number) => {
    return `${year}-${padZero(month)}-${padZero(day)}`;
};

/**
 * Calculates days in month safely.
 */
function getBsMonthInfo(bsYear: number, bsMonth: number) {
    const firstDayAd = convertBsToAd(bsYear, bsMonth, 1);

    const nextMonth = bsMonth === 12 ? 1 : bsMonth + 1;
    const nextMonthYear = bsMonth === 12 ? bsYear + 1 : bsYear;
    const firstDayNextMonthAd = convertBsToAd(nextMonthYear, nextMonth, 1);

    // Fallback if we hit the 2090 BS limit to prevent grid crash
    if (!firstDayAd || !firstDayNextMonthAd) {
        return { daysInMonth: 30, startDayOfWeek: 0 };
    }

    const date1 = new Date(firstDayAd.year, firstDayAd.month - 1, firstDayAd.day);
    const date2 = new Date(
        firstDayNextMonthAd.year,
        firstDayNextMonthAd.month - 1,
        firstDayNextMonthAd.day,
    );

    const diffTime = Math.abs(date2.getTime() - date1.getTime());
    const daysInMonth = Math.round(diffTime / (1000 * 60 * 60 * 24));

    return {
        daysInMonth,
        startDayOfWeek: date1.getDay(),
    };
}

// --- Main Component ---

export default function NepaliDateInput({
    id,
    value,
    onChange,
    placeholder = "YYYY-MM-DD (BS)",
    className = "",
    disabled = false,
    min,
    max,
}: NepaliDateInputProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [localBsText, setLocalBsText] = useState("");
    const [isFocused, setIsFocused] = useState(false);
    const [viewYear, setViewYear] = useState<number>(0);
    const [viewMonth, setViewMonth] = useState<number>(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const lastPropValueRef = useRef<string | null | undefined>(undefined);

    // Compute today's BS date once
    const todayBs = useMemo(() => {
        const today = new Date();
        return convertAdToBs(today.getFullYear(), today.getMonth() + 1, today.getDate());
    }, []);

    // Parse min/max AD bounds
    const minAd = useMemo(() => (min ? tryParseIsoLikeToAd(min) : null), [min]);
    const maxAd = useMemo(() => (max ? tryParseIsoLikeToAd(max) : null), [max]);

    const adObjToDate = (ad: { year: number; month: number; day: number }) =>
        new Date(ad.year, ad.month - 1, ad.day);

    const isAdBefore = (
        a: { year: number; month: number; day: number },
        b: { year: number; month: number; day: number },
    ) => adObjToDate(a).getTime() < adObjToDate(b).getTime();

    const isAdAfter = (
        a: { year: number; month: number; day: number },
        b: { year: number; month: number; day: number },
    ) => adObjToDate(a).getTime() > adObjToDate(b).getTime();

    function isAdWithinRange(ad: { year: number; month: number; day: number } | null) {
        if (!ad) return false;
        if (minAd && isAdBefore(ad, minAd)) return false;
        if (maxAd && isAdAfter(ad, maxAd)) return false;
        return true;
    }

    // Robust parsing helpers
    function tryParseIsoLikeToAd(text: string) {
        // Accept formats like YYYY-MM-DD, YYYY/MM/DD, YYYYMMDD, ISO datetimes
        const t = text.trim();
        if (!t) return null;

        // YYYY-MM-DD or YYYY/MM/DD
        const dashOrSlash = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/;
        const m1 = t.match(dashOrSlash);
        if (m1) {
            const y = Number(m1[1]);
            const mo = Number(m1[2]);
            const d = Number(m1[3]);
            const dt = new Date(y, mo - 1, d);
            if (!isNaN(dt.getTime()))
                return { year: dt.getFullYear(), month: dt.getMonth() + 1, day: dt.getDate() };
        }

        // YYYYMMDD
        const compact = /^(\d{4})(\d{2})(\d{2})$/;
        const m2 = t.match(compact);
        if (m2) {
            const y = Number(m2[1]);
            const mo = Number(m2[2]);
            const d = Number(m2[3]);
            const dt = new Date(y, mo - 1, d);
            if (!isNaN(dt.getTime()))
                return { year: dt.getFullYear(), month: dt.getMonth() + 1, day: dt.getDate() };
        }

        // Try Date parse for full ISO or other formats
        const parsed = new Date(t);
        if (!isNaN(parsed.getTime())) {
            return {
                year: parsed.getFullYear(),
                month: parsed.getMonth() + 1,
                day: parsed.getDate(),
            };
        }

        return null;
    }

    function tryParseBsString(text: string) {
        const t = text.trim();
        const dash = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
        const m = t.match(dash);
        if (m) {
            const y = Number(m[1]);
            const mo = Number(m[2]);
            const d = Number(m[3]);
            // quick sanity check for BS plausible range
            if (y >= 2000 && y <= 2090 && mo >= 1 && mo <= 12 && d >= 1 && d <= 32) {
                return { year: y, month: mo, day: d };
            }
        }
        return null;
    }

    function parseValueToAd(val?: string | null) {
        if (!val) return null;
        const v = String(val).trim();

        // 1. Try to parse as AD-like (ISO, slashes, compact)
        const ad = tryParseIsoLikeToAd(v);
        if (ad) return ad;

        // 2. Might already be BS string; try to convert to AD
        const bs = tryParseBsString(v);
        if (bs) {
            const adConv = convertBsToAd(bs.year, bs.month, bs.day);
            if (adConv) return adConv;
        }

        // 3. Not parseable
        return null;
    }

    function getBsFromValue(val?: string | null) {
        if (!val) return null;
        const ad = parseValueToAd(val);
        if (!ad) return null;
        return convertAdToBs(ad.year, ad.month, ad.day);
    }

    // 1. Sync external AD value to internal BS text securely — only when value changed
    useEffect(() => {
        // Avoid overwriting while user editing/open
        if (isOpen || isFocused) return;

        if (lastPropValueRef.current === value) return;
        lastPropValueRef.current = value;

        if (!value) {
            setLocalBsText("");
            return;
        }

        const bs = getBsFromValue(value);
        if (bs) {
            setLocalBsText(`${bs.year}-${padZero(bs.month)}-${padZero(bs.day)}`);
        } else {
            setLocalBsText("");
        }
    }, [value, isOpen, isFocused]);

    // 2. Initialize Calendar View on Open securely (use parsed value or today)
    useEffect(() => {
        if (isOpen) {
            const bsFromVal = getBsFromValue(value);

            let initialBs = bsFromVal;
            if (!initialBs) {
                const todayAd = new Date();
                initialBs = convertAdToBs(
                    todayAd.getFullYear(),
                    todayAd.getMonth() + 1,
                    todayAd.getDate(),
                );
            }

            setViewYear(initialBs?.year || 2080);
            setViewMonth(initialBs?.month || 1);
        }
    }, [isOpen, value]);

    // 3. Handle click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // --- Event Handlers ---

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const text = e.target.value;
        setLocalBsText(text);

        // Normalize a few common patterns and attempt conversion when valid
        const trimmed = text.trim();
        // Accept BS-like input with - or /
        const norm = trimmed.replace(/\//g, "-");
        const bsMatch = norm.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (bsMatch) {
            const bsY = Number(bsMatch[1]);
            const bsM = Number(bsMatch[2]);
            const bsD = Number(bsMatch[3]);
            const ad = convertBsToAd(bsY, bsM, bsD);
            if (ad) {
                // enforce min/max
                if (isAdWithinRange(ad)) {
                    setLocalBsText(`${bsY}-${padZero(bsM)}-${padZero(bsD)}`);
                    onChange(formatAdDateStr(ad.year, ad.month, ad.day));
                }
            }
            return;
        }

        // If the user typed an AD-like value directly, accept that too and sync to BS
        const maybeAd = tryParseIsoLikeToAd(trimmed);
        if (maybeAd) {
            const bs = convertAdToBs(maybeAd.year, maybeAd.month, maybeAd.day);
            if (bs) {
                if (isAdWithinRange(maybeAd)) {
                    setLocalBsText(`${bs.year}-${padZero(bs.month)}-${padZero(bs.day)}`);
                    onChange(formatAdDateStr(maybeAd.year, maybeAd.month, maybeAd.day));
                }
            }
            return;
        }
    };

    const handleDayClick = (day: number) => {
        const ad = convertBsToAd(viewYear, viewMonth, day);
        if (!ad) return;
        if (!isAdWithinRange(ad)) return;
        if (ad) {
            setLocalBsText(`${viewYear}-${padZero(viewMonth)}-${padZero(day)}`);
            onChange(formatAdDateStr(ad.year, ad.month, ad.day));
            setIsOpen(false);
        }
    };

    const handleFocus = () => setIsFocused(true);
    const handleBlur = () => setIsFocused(false);

    const nextMonth = () => {
        if (viewMonth === 12) {
            // Prevent navigating past 2090
            if (viewYear >= 2090) return;
            setViewMonth(1);
            setViewYear((prev) => prev + 1);
        } else {
            setViewMonth((prev) => prev + 1);
        }
    };

    const prevMonth = () => {
        if (viewMonth === 1) {
            // Prevent navigating before 2000
            if (viewYear <= 2000) return;
            setViewMonth(12);
            setViewYear((prev) => prev - 1);
        } else {
            setViewMonth((prev) => prev - 1);
        }
    };

    const canPrev = useMemo(() => {
        if (!viewYear || !viewMonth) return false;
        const prevYear = viewMonth === 1 ? viewYear - 1 : viewYear;
        const prevMonth = viewMonth === 1 ? 12 : viewMonth - 1;
        if (prevYear < 2000) return false;

        const prevMonthInfo = getBsMonthInfo(prevYear, prevMonth);
        const lastDay = prevMonthInfo.daysInMonth || 30;
        const lastDayAd = convertBsToAd(prevYear, prevMonth, lastDay);
        if (!lastDayAd) return false;
        if (minAd && isAdBefore(lastDayAd, minAd)) return false;
        return true;
    }, [viewYear, viewMonth, minAd]);

    const canNext = useMemo(() => {
        if (!viewYear || !viewMonth) return false;
        const nextYear = viewMonth === 12 ? viewYear + 1 : viewYear;
        const nextMonth = viewMonth === 12 ? 1 : viewMonth + 1;
        if (nextYear > 2090) return false;

        const firstDayNextAd = convertBsToAd(nextYear, nextMonth, 1);
        if (!firstDayNextAd) return false;
        if (maxAd && isAdAfter(firstDayNextAd, maxAd)) return false;
        return true;
    }, [viewYear, viewMonth, maxAd]);

    // --- Render Helpers ---

    const renderGrid = () => {
        if (!viewYear || !viewMonth) return null;
        const { daysInMonth, startDayOfWeek } = getBsMonthInfo(viewYear, viewMonth);
        const gridCells = [];

        for (let i = 0; i < startDayOfWeek; i++) {
            gridCells.push(<div key={`empty-${i}`} className="w-8 h-8" />);
        }

        let selectedDay = null;
        const bsFromVal = getBsFromValue(value);
        if (bsFromVal && bsFromVal.year === viewYear && bsFromVal.month === viewMonth) {
            selectedDay = bsFromVal.day;
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const isSelected = selectedDay === day;
            const isToday =
                todayBs &&
                todayBs.year === viewYear &&
                todayBs.month === viewMonth &&
                todayBs.day === day;

            const adForDay = convertBsToAd(viewYear, viewMonth, day);
            const selectable = !!adForDay && isAdWithinRange(adForDay) && !disabled;

            const baseClass =
                "flex h-8 w-8 items-center justify-center rounded-md text-sm transition-colors hover:bg-slate-100";
            let dayClass = "text-slate-900";
            if (isSelected) {
                dayClass = "bg-slate-900 text-white hover:bg-slate-800";
            } else if (isToday) {
                dayClass = "ring-2 ring-sky-500 font-medium text-sky-700";
            }

            gridCells.push(
                <button
                    key={`day-${day}`}
                    type="button"
                    onClick={() => handleDayClick(day)}
                    disabled={!selectable}
                    className={`${baseClass} ${dayClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                    {day}
                </button>,
            );
        }

        return gridCells;
    };

    return (
        <div className="relative w-full" ref={containerRef}>
            <input
                id={id}
                type="text"
                autoComplete="off"
                className={`flex w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent ${className}`}
                value={localBsText}
                onChange={handleTextChange}
                onClick={() => setIsOpen(true)}
                onFocus={handleFocus}
                onBlur={handleBlur}
                disabled={disabled}
                placeholder={placeholder}
            />

            {isOpen && (
                <div className="absolute left-0 z-50 mt-1 w-[280px] rounded-md border border-slate-200 bg-white p-2 shadow-lg">
                    <div className="flex items-center justify-between mb-4">
                        <button
                            type="button"
                            disabled={!canPrev || disabled}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={prevMonth}
                        >
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M15 19l-7-7 7-7"
                                />
                            </svg>
                        </button>

                        <div className="text-sm font-medium text-slate-900">
                            {NEPALI_MONTHS[viewMonth - 1]} {viewYear}
                        </div>

                        <button
                            type="button"
                            disabled={!canNext || disabled}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={nextMonth}
                        >
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 5l7 7-7 7"
                                />
                            </svg>
                        </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 mb-2">
                        {WEEK_DAYS.map((day) => (
                            <div
                                key={day}
                                className="text-center text-xs font-medium text-slate-500"
                            >
                                {day}
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1">{renderGrid()}</div>
                </div>
            )}
        </div>
    );
}
