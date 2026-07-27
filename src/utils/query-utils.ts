import { z } from "zod";

/**
 * Removes null, undefined, empty strings, and parameters that match their default values.
 */
export function cleanParams<T extends Record<string, unknown>>(
    params: T,
    defaults: Partial<T> = {}
): Record<string, string> {
    const cleaned: Record<string, string> = {};

    Object.entries(params).forEach(([key, value]) => {
        const defaultValue = defaults[key];

        // Skip if null, undefined, or empty string
        if (value === null || value === undefined || value === "") {
            return;
        }

        // Skip if it matches the default value
        if (value === defaultValue) {
            return;
        }

        // Convert to string for URL
        cleaned[key] = String(value);
    });

    return cleaned;
}

/**
 * Parses URLSearchParams into a typed object using a Zod schema.
 */
export function parseQueryParams<T>(
    searchParams: URLSearchParams,
    schema: z.ZodSchema<T>,
    defaults: Partial<T> = {}
): T {
    const rawData: Record<string, unknown> = {};

    // Extract all keys from the search params
    searchParams.forEach((value, key) => {
        rawData[key] = value;
    });

    // Merge with defaults for missing keys
    const mergedData = { ...defaults, ...rawData };

    // We need to handle type conversion before Zod validation because URLSearchParams values are strings
    // Zod's preprocess or coerce can handle this if set up correctly in the schema,
    // but for a generic parser, we might need to be smart about what we pass to Zod.
    
    const result = schema.safeParse(mergedData);

    if (result.success) {
        return result.data;
    }

    // If validation fails, return defaults or the partial data
    return { ...defaults, ...rawData } as T;
}
