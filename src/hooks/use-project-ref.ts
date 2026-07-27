import { useCallback, useEffect, useState, useMemo } from "react";
import { GetProjectReferencesAPI, type ProjectReferenceType } from "@/pages/projects/api";

export function useProjectRef(
    projectId: string | null | undefined,
    type: ProjectReferenceType,
    date: string = new Date().toISOString(),
) {
    const [reference, setReference] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchRef = useCallback(async () => {
        if (!projectId) return null;

        try {
            setIsLoading(true);
            setError(null);
            const ref = await GetProjectReferencesAPI(projectId, type, date);
            setReference(ref);
            return ref;
        } catch (err: unknown) {
            console.error(`[useProjectRef] Failed to fetch reference for ${type}:`, err);
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                "Failed to fetch reference";
            setError(message);
            return null;
        } finally {
            setIsLoading(false);
        }
    }, [projectId, type, date]);

    useEffect(() => {
        if (projectId) {
            void fetchRef();
        } else {
            setReference(null);
        }
    }, [projectId, type, date, fetchRef]);

    return useMemo(
        () => ({
            reference,
            setReference,
            isLoading,
            error,
            refetch: fetchRef,
        }),
        [reference, isLoading, error, fetchRef, date],
    );
}
