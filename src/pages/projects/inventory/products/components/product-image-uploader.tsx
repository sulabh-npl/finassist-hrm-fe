import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { uploadFile } from "@/utils/file";
import { ImageIcon, Loader2, Trash2, Upload } from "lucide-react";

type ProductImageUploaderProps = {
    value: string[];
    onChange: (urls: string[]) => void;
    disabled?: boolean;
    maxFiles?: number;
    maxFileSizeBytes?: number;
};

const DEFAULT_MAX_FILES = 5;
const DEFAULT_MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024;

const formatFileSize = (bytes: number) => {
    const sizeInMb = bytes / (1024 * 1024);
    return `${sizeInMb % 1 === 0 ? sizeInMb.toFixed(0) : sizeInMb.toFixed(1)} MB`;
};

export function ProductImageUploader({
    value,
    onChange,
    disabled = false,
    maxFiles = DEFAULT_MAX_FILES,
    maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
}: ProductImageUploaderProps) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const resetInput = () => {
        if (inputRef.current) {
            inputRef.current.value = "";
        }
    };

    const handleFilesSelected = async (event: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        if (!files.length) return;

        if (value.length + files.length > maxFiles) {
            setError(`You can upload up to ${maxFiles} images.`);
            resetInput();
            return;
        }

        const oversizedFile = files.find((file) => file.size > maxFileSizeBytes);
        if (oversizedFile) {
            setError(`Each file must be ${formatFileSize(maxFileSizeBytes)} or smaller.`);
            resetInput();
            return;
        }

        try {
            setIsUploading(true);
            setError(null);

            const uploaded = await Promise.all(files.map((file) => uploadFile(file)));
            onChange([...value, ...uploaded.map((file) => file.url)]);
        } catch {
            setError("Failed to upload one or more images.");
        } finally {
            setIsUploading(false);
            resetInput();
        }
    };

    const removeImage = (index: number) => {
        onChange(value.filter((_, currentIndex) => currentIndex !== index));
    };

    return (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-900">Product Images</p>
                    <p className="text-xs text-slate-500">
                        Upload up to {maxFiles} images, {formatFileSize(maxFileSizeBytes)} each.
                    </p>
                </div>
                <div className="text-xs text-slate-500">
                    {value.length}/{maxFiles}
                </div>
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                disabled={disabled || isUploading || value.length >= maxFiles}
                className="hidden"
            />

            <Button
                type="button"
                variant="outline"
                onClick={() => inputRef.current?.click()}
                disabled={disabled || isUploading || value.length >= maxFiles}
                className="w-full sm:w-auto"
            >
                {isUploading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <Upload className="mr-2 h-4 w-4" />
                )}
                {isUploading ? "Uploading..." : "Upload Images"}
            </Button>

            {error && <p className="text-sm text-red-600">{error}</p>}

            {value.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {value.map((url, index) => (
                        <div
                            key={`${url}-${index}`}
                            className="overflow-hidden rounded-lg border bg-white"
                        >
                            <div className="relative aspect-4/3 bg-slate-100">
                                <img
                                    src={url}
                                    alt={`Product image ${index + 1}`}
                                    className="h-full w-full object-cover"
                                />
                                <div className="absolute left-2 top-2 rounded-full bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-white">
                                    #{index + 1}
                                </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                    <ImageIcon className="h-3.5 w-3.5" />
                                    <span className="truncate">Uploaded image</span>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeImage(index)}
                                    disabled={disabled || isUploading}
                                    className="h-8 w-8 text-slate-500 hover:text-red-600"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-4 text-sm text-slate-500">
                    <ImageIcon className="h-4 w-4" />
                    No product images uploaded yet.
                </div>
            )}
        </div>
    );
}
