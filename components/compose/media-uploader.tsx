"use client";

import { useCallback, useState } from "react";
import { Upload, X, Image as ImageIcon, Film, Loader2, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface UploadedMedia {
  id: string;
  url: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

interface MediaUploaderProps {
  mediaUrls: string[];
  onMediaChange: (urls: string[]) => void;
}

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp", "video/mp4"];
const MAX_SIZE_MB = 50;

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaUploader({ mediaUrls, onMediaChange }: MediaUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState<string[]>([]);
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMedia[]>([]);

  const uploadFile = useCallback(async (file: File, aiTransform = false) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error(`Unsupported file type: ${file.type}`);
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`File too large. Max ${MAX_SIZE_MB}MB.`);
      return;
    }

    const tempId = `${Date.now()}_${file.name}`;
    setUploading((prev) => [...prev, tempId]);

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (aiTransform) formData.append("aiTransform", "true");

      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Upload failed");
      }

      const data = await res.json();
      const newMedia: UploadedMedia = {
        id: data.id,
        url: data.url,
        fileName: data.fileName,
        mimeType: data.mimeType,
        fileSize: data.fileSize,
      };

      setUploadedMedia((prev) => [...prev, newMedia]);
      onMediaChange([...mediaUrls, data.url]);
      toast.success(`${file.name} uploaded successfully`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      toast.error(message);
    } finally {
      setUploading((prev) => prev.filter((id) => id !== tempId));
    }
  }, [mediaUrls, onMediaChange]);

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      Array.from(files).forEach((file) => uploadFile(file));
    },
    [uploadFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleFiles(e.target.files);
    e.target.value = "";
  };

  const removeMedia = (url: string) => {
    const asset = uploadedMedia.find((m) => m.url === url);
    if (asset?.id) {
      // Fire-and-forget: delete from DB (non-blocking, errors are non-fatal)
      fetch(`/api/media/${asset.id}`, { method: "DELETE" }).catch(() => {
        // silently ignore — the record can be cleaned up later
      });
    }
    setUploadedMedia((prev) => prev.filter((m) => m.url !== url));
    onMediaChange(mediaUrls.filter((u) => u !== url));
  };

  const applyAiTransform = async (media: UploadedMedia) => {
    // Re-upload with AI transform flag
    const res = await fetch(media.url);
    const blob = await res.blob();
    const file = new File([blob], media.fileName, { type: media.mimeType });
    removeMedia(media.url);
    await uploadFile(file, true);
  };

  const isUploading = uploading.length > 0;

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          "relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 cursor-pointer",
          isDragging
            ? "border-violet-400 bg-violet-50 dark:bg-violet-950/20"
            : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 bg-zinc-50/50 dark:bg-zinc-900/30"
        )}
        role="button"
        tabIndex={0}
        aria-label="Upload media files"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            document.getElementById("media-file-input")?.click();
          }
        }}
        onClick={() => document.getElementById("media-file-input")?.click()}
      >
        <input
          id="media-file-input"
          type="file"
          multiple
          accept={ALLOWED_TYPES.join(",")}
          className="sr-only"
          onChange={handleInputChange}
          aria-label="Select media files"
        />

        <div className="flex flex-col items-center gap-2">
          {isUploading ? (
            <Loader2 className="h-8 w-8 text-violet-500 animate-spin" />
          ) : (
            <Upload className="h-8 w-8 text-zinc-400" />
          )}
          <div>
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {isUploading ? `Uploading ${uploading.length} file(s)...` : "Drop files here or click to upload"}
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">
              PNG, JPG, GIF, WebP, MP4 — max {MAX_SIZE_MB}MB each
            </p>
          </div>
        </div>
      </div>

      {/* Uploaded previews */}
      {uploadedMedia.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {uploadedMedia.map((media) => (
            <div
              key={media.id}
              className="relative group rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 aspect-square"
            >
              {media.mimeType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={media.url}
                  alt={media.fileName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-zinc-500">
                  <Film className="h-8 w-8" />
                  <span className="text-xs font-medium truncate px-2 max-w-full">{media.fileName}</span>
                  <span className="text-[10px] text-zinc-400">{formatBytes(media.fileSize)}</span>
                </div>
              )}

              {/* Overlay actions */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                {media.mimeType.startsWith("image/") && (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="secondary"
                    onClick={(e) => { e.stopPropagation(); applyAiTransform(media); }}
                    title="Apply AI smart crop"
                    className="h-7 w-7"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  type="button"
                  size="icon-sm"
                  variant="destructive"
                  onClick={(e) => { e.stopPropagation(); removeMedia(media.url); }}
                  title="Remove"
                  className="h-7 w-7"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>

              {/* File info badge */}
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
                <p className="text-[10px] text-white truncate">{media.fileName}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {uploadedMedia.length > 0 && (
        <p className="text-xs text-zinc-400 flex items-center gap-1">
          <ImageIcon className="h-3 w-3" />
          {uploadedMedia.length} file{uploadedMedia.length !== 1 ? "s" : ""} attached
          {uploadedMedia.some((m) => m.mimeType.startsWith("image/")) && (
            <span className="ml-1">· Hover an image to apply AI smart crop</span>
          )}
        </p>
      )}
    </div>
  );
}
