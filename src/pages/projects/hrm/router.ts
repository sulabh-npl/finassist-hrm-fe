import {
    useLocation,
    useNavigate,
    useParams as useRouterParams,
    useSearchParams,
} from "react-router-dom";

export { useLocation, useNavigate, useSearchParams };

export function useParams<T extends Record<string, string | undefined>>() {
    const params = useRouterParams();

    return {
        ...params,
        orgId: params.projectId,
        projectId: params.hrmProjectId ?? params.projectId,
    } as unknown as T;
}
