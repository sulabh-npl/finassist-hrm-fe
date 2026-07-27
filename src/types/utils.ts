export interface PaginationInfo {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}

export interface PaginationInfoBackend {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

export interface PaginationResponse<T> {
    success: boolean;
    message: string;
    data: T[];
    pagination: PaginationInfo;
}

export interface APIResponse<T> {
    success: boolean;
    message: string;
    data: T;
}
