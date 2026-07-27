import { useRef, useState, useCallback } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
    Loader2,
    Paperclip,
    Trash2,
    UploadCloud,
    FileText,
    ExternalLink,
    AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadFile } from "@/utils/file"; // Assuming this returns { url: string }

export type FileAttachmentsProps = {
    value: string[];
    onChange?: (urls: string[]) => void;
    disabled?: boolean;
    label?: string;
    description?: string;
    maxFiles?: number;
};

// Extracted robust formatter
const formatAttachmentLabel = (url: string) => {
    try {
        const pathname = new URL(url).pathname;
        const filename = pathname.split("/").filter(Boolean).pop();
        return filename ? decodeURIComponent(filename) : url;
    } catch {
        const filename = url.split("/").filter(Boolean).pop();
        return filename || url;
    }
};

export function FileAttachments({
    value = [],
    onChange,
    disabled = false,
    label = "Attachments",
    description = "Upload supporting files. They will be stored securely.",
    maxFiles = 10,
}: FileAttachmentsProps) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isReadOnly = !onChange;
    const reachedLimit = value.length >= maxFiles;

    // --- Handlers ---
    const resetInput = () => {
        if (inputRef.current) inputRef.current.value = "";
    };

    const processFiles = async (files: File[]) => {
        if (!files.length || isReadOnly || disabled) return;

        if (value.length + files.length > maxFiles) {
            setError(`You can only upload up to ${maxFiles} files in total.`);
            resetInput();
            return;
        }

        try {
            setIsUploading(true);
            setError(null);

            const uploaded = await Promise.all(files.map((file) => uploadFile(file)));
            onChange([...value, ...uploaded.map((file) => file.url)]);
        } catch (err) {
            setError("Failed to upload one or more files. Please try again.");
        } finally {
            setIsUploading(false);
            resetInput();
        }
    };

    const handleFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        processFiles(files);
    };

    const handleDrop = useCallback(
        (event: DragEvent<HTMLDivElement>) => {
            event.preventDefault();
            setIsDragging(false);
            const files = Array.from(event.dataTransfer.files);
            processFiles(files);
        },
        [value, maxFiles, isReadOnly, disabled], // Dependencies for useCallback
    );

    const removeAttachment = (indexToRemove: number) => {
        if (isReadOnly || disabled) return;
        onChange(value.filter((_, idx) => idx !== indexToRemove));
    };

    // --- Render: Read-Only View ---
    if (isReadOnly) {
        return (
            <div className="space-y-3">
                {label && <p className="text-sm font-semibold text-slate-900">{label}</p>}
                {value.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {value.map((url, index) => {
                            const filename = formatAttachmentLabel(url);
                            return (
                                <a
                                    key={`${url}-${index}`}
                                    href={url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="group flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
                                    title={filename} // Tooltip for huge names
                                >
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-50 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                                        <FileText className="h-5 w-5" />
                                    </div>
                                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                                        <span className="truncate text-sm font-medium text-slate-700 group-hover:text-slate-900">
                                            {filename}
                                        </span>
                                    </div>
                                    <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100" />
                                </a>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm italic text-slate-500">
                        <Paperclip className="h-4 w-4 shrink-0" />
                        No attachments provided.
                    </div>
                )}
            </div>
        );
    }

    // --- Render: Edit View ---
    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <label className="text-sm font-semibold text-slate-900">{label}</label>
                    {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
                </div>
                <span
                    className={`text-xs font-medium px-2 py-1 rounded-full ${reachedLimit ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}
                >
                    {value.length} / {maxFiles} files
                </span>
            </div>

            {/* Dropzone */}
            {!reachedLimit && (
                <div
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                    }}
                    onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                    }}
                    onDrop={handleDrop}
                    className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 transition-all duration-200 ${disabled || isUploading
                            ? "border-slate-200 bg-slate-50/50 cursor-not-allowed opacity-60"
                            : isDragging
                                ? "border-blue-500 bg-blue-50/50"
                                : "border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100/50 cursor-pointer"
                        }`}
                    onClick={() => !disabled && !isUploading && inputRef.current?.click()}
                >
                    <input
                        ref={inputRef}
                        type="file"
                        multiple
                        onChange={handleFilesSelected}
                        disabled={disabled || isUploading || reachedLimit}
                        className="hidden"
                        title="Upload files"
                    />

                    <div className="flex flex-col items-center gap-2 text-center pointer-events-none">
                        <div
                            className={`p-3 rounded-full ${isDragging ? "bg-blue-100 text-blue-600" : "bg-white text-slate-500 shadow-sm"}`}
                        >
                            {isUploading ? (
                                <Loader2 className="h-6 w-6 animate-spin" />
                            ) : (
                                <UploadCloud className="h-6 w-6" />
                            )}
                        </div>
                        <div>
                            <p className="text-sm font-medium text-slate-700">
                                {isUploading ? "Uploading..." : "Click to upload or drag and drop"}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">Any file type supported</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div className="flex items-center gap-2 rounded-md bg-red-50 p-3 text-sm text-red-600 border border-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}

            {/* File List (Editable) */}
            {value.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {value.map((url, index) => {
                        const filename = formatAttachmentLabel(url);
                        return (
                            <div
                                key={`${url}-${index}`}
                                className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-2.5 pr-1.5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
                            >
                                <a
                                    href={url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex min-w-0 flex-1 items-center gap-3 outline-none"
                                    title={filename}
                                >
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-slate-50 text-slate-500 group-hover:bg-slate-100">
                                        <Paperclip className="h-4 w-4" />
                                    </div>
                                    <span className="truncate text-sm font-medium text-slate-700 group-hover:text-blue-600 group-hover:underline transition-colors">
                                        {filename}
                                    </span>
                                </a>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeAttachment(index)}
                                    disabled={disabled || isUploading}
                                    className="h-8 w-8 shrink-0 text-slate-400 hover:bg-red-50 hover:text-red-600 focus:ring-2 focus:ring-red-100"
                                    aria-label="Remove file"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
