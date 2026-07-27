import { apiClient } from "./api";

interface UploadResponse {
    url: string;
    filename: string;
    originalName: string;
    size: number;
    mimeType: string;
    documentId: string;
}

export const uploadFile = async (file: File): Promise<UploadResponse> => {
    try {
        const formData = new FormData();
        formData.append("file", file);
        const uploadResponse = await apiClient.post("/upload/public", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return uploadResponse.data.data as UploadResponse;
    } catch (error) {
        console.error("Error uploading file:", error);
        throw error;
    }
};
