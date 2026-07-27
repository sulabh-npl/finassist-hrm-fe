import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { z } from "zod";
import { cleanParams, parseQueryParams } from "@/utils/query-utils";

interface QuerySyncConfig<T> {
    schema: z.ZodSchema<T>;
    defaults?: T;
    debounceKeys?: (keyof T)[];
    debounceMs?: number;
}

/**
 * A robust hook to synchronize application state with URL query parameters.
 * Adheres to strict URL-only state with internal debouncing for specified keys.
 */
export function useQuerySync<T extends Record<string, unknown>>({
    schema,
    defaults,
    debounceKeys = ["search" as keyof T],
    debounceMs = 400,
}: QuerySyncConfig<T>) {
    const [searchParams, setSearchParams] = useSearchParams();
    // Stabilize schema/defaults/debounceKeys even if callers pass them inline.
    // This prevents rerender loops where effects depend on "stableParams" identity.
    const schemaRef = useRef(schema);
    const defaultsRef = useRef(defaults);
    const debounceKeysRef = useRef(debounceKeys);

    useEffect(() => {
        schemaRef.current = schema;
        defaultsRef.current = defaults;
        debounceKeysRef.current = debounceKeys;
    }, [schema, defaults, debounceKeys]);

    // 1. Parse current URL params - Memoize by searchParams string to be extra stable
    const searchString = searchParams.toString();
    const params = useMemo(() => {
        return parseQueryParams(searchParams, schemaRef.current, defaultsRef.current);
    }, [searchString]); // only when URL string changes

    const paramsRef = useRef(params);
    useEffect(() => {
        paramsRef.current = params;
    }, [params]);

    // 2. Handle immediate state for debounced keys (to prevent laggy inputs)
    const [immediateState, setImmediateState] = useState<Partial<T>>({});
    const lastInteractionRef = useRef<number>(0);
    const pendingUpdatesRef = useRef<Partial<T>>({});
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Sync immediate state with URL when URL changes externally
    useEffect(() => {
        const timeSinceLastUpdate = Date.now() - lastInteractionRef.current;

        // If the URL changed and it's been a while since the user last typed,
        // it's an external change (like browser back button or another component).
        // We should clear the immediate state to sync with the new URL.
        if (timeSinceLastUpdate > debounceMs + 1000) {
            setImmediateState((prev) => {
                if (Object.keys(prev).length === 0) return prev;
                return {};
            });
            return;
        }

        // Otherwise, it's a URL change that's likely an echo of our own updates.
        // We only clear keys that have fully caught up to our immediate state.
        setImmediateState((prev) => {
            const newState: Partial<T> = { ...prev };
            let hasChanged = false;

            debounceKeysRef.current.forEach((key) => {
                const urlVal = params[key];
                const immediateVal = prev[key];

                if (immediateVal !== undefined && urlVal === immediateVal) {
                    delete newState[key];
                    hasChanged = true;
                }
            });

            return hasChanged ? newState : prev;
        });
    }, [params, debounceMs]);

    /**
     * Updates the URL with the given parameters using the functional updater.
     * Removes defaults and empty values automatically.
     */
    const updateUrl = useCallback(
        (updates: Partial<T>) => {
            setSearchParams(
                (prev) => {
                    const current = parseQueryParams(prev, schemaRef.current, defaultsRef.current);
                    const newParams = { ...current, ...updates };
                    return cleanParams(newParams, defaultsRef.current);
                },
                { replace: true },
            );
        },
        [setSearchParams],
    );

    /**
     * Main function to update parameters.
     * If the key is in debounceKeys, it updates the local state immediately
     * and the URL after a delay.
     */
    const setParams = useCallback(
        (updates: Partial<T>) => {
            lastInteractionRef.current = Date.now();

            // Accumulate updates
            pendingUpdatesRef.current = { ...pendingUpdatesRef.current, ...updates };

            setImmediateState((prevImmediate) => {
                const nextImmediate = { ...prevImmediate };
                let hasDebouncedChange = false;

                // Only store debounced keys in immediateState
                Object.keys(updates).forEach((k) => {
                    const key = k as keyof T;
                    if (debounceKeysRef.current.includes(key)) {
                        if (nextImmediate[key] !== updates[key]) {
                            nextImmediate[key] = updates[key];
                            hasDebouncedChange = true;
                        }
                    }
                });

                return hasDebouncedChange ? nextImmediate : prevImmediate;
            });

            // Determine if we should debounce or update immediately
            const hasDebouncedUpdate = Object.keys(updates).some((key) =>
                debounceKeysRef.current.includes(key as keyof T),
            );

            if (hasDebouncedUpdate) {
                if (debounceTimerRef.current) {
                    clearTimeout(debounceTimerRef.current);
                }

                debounceTimerRef.current = setTimeout(() => {
                    const finalUpdates = { ...pendingUpdatesRef.current };
                    pendingUpdatesRef.current = {};
                    updateUrl(finalUpdates);
                }, debounceMs);
            } else {
                // Immediate update! Flush any pending updates as well.
                if (debounceTimerRef.current) {
                    clearTimeout(debounceTimerRef.current);
                }
                const finalUpdates = { ...pendingUpdatesRef.current };
                pendingUpdatesRef.current = {};
                updateUrl(finalUpdates);
            }
        },
        [debounceMs, updateUrl],
    );

    /**
     * Resets all parameters to their default values and clears URL.
     */
    const clearParams = useCallback(() => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        pendingUpdatesRef.current = {};
        lastInteractionRef.current = Date.now();
        setImmediateState({});
        setSearchParams({}, { replace: true });
    }, [setSearchParams]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    // Combine params with immediate state for the returned values
    const mergedParams = useMemo(() => {
        return { ...params, ...immediateState } as T;
    }, [params, immediateState]);

    return {
        /** The current state (includes immediate updates for debounced keys) */
        params: mergedParams,
        /** The stable state from the URL (useful for API calls/fetching) */
        stableParams: params,
        setParams,
        clearParams,
    };
}
