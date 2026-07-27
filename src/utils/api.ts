import axios from "axios";

const BACKEND_URL = import.meta.env.VITE_API_URL || "/api/v1";

export const apiClient = axios.create({
    baseURL: BACKEND_URL,
    headers: {
        "Content-Type": "application/json",
    },
    withCredentials: true, // Important for sending cookies with cross-origin requests
});

export const api = apiClient;

// excluding base url
const PUBLIC_PATHS = ["/auth/login", "/auth/register", "/auth/refresh", "/public"];

const NON_REDIRECT_PATHS = ["/", "/auth/logout"];

// Response interceptor to handle 401 errors
apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // Check if error is 401 and request hasn't been retried yet
        if (error.response?.status === 401 && !originalRequest._retry) {
            // Check if the failed request is not a public path
            const requestPath = originalRequest.url?.replace(BACKEND_URL, "") || "";
            const isPublicPath = PUBLIC_PATHS.some((path) => requestPath.startsWith(path));

            if (!isPublicPath) {
                originalRequest._retry = true;

                try {
                    // Call refresh token endpoint
                    await apiClient.post("/auth/refresh");

                    // Retry the original request
                    return apiClient(originalRequest);
                } catch (refreshError) {
                    // If refresh fails, redirect to login (only if not already on auth page)
                    const isNonRedirectPath = NON_REDIRECT_PATHS.some((path) =>
                        requestPath.startsWith(path),
                    );
                    if (
                        typeof window !== "undefined" &&
                        !window.location.pathname.startsWith("/auth") &&
                        !isNonRedirectPath
                    ) {
                        // Save current path to redirect back after login
                        const currentPath = window.location.pathname + window.location.search;
                        window.location.href = `/auth/login?redirect=${encodeURIComponent(currentPath)}`;
                    }
                    return Promise.reject(refreshError);
                }
            }
        }

        return Promise.reject(error);
    },
);

// User API functions
export const updateUserProfile = async (updates: { defaultOrgSlug?: string | null }) => {
    const response = await apiClient.put("/auth/profile", updates);
    return response.data;
};

