"use client";

import { useRef } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_PHOTO_SIZE_BYTES,
} from "@/lib/types";
import { useLanguage } from "./LanguageProvider";

export interface SelectedPhotoItem {
  id: string;
  file: File;
  previewUrl: string;
}

interface MobilePhotoPickerProps {
  photos: SelectedPhotoItem[];
  onChange: (next: SelectedPhotoItem[]) => void;
  maxPhotos?: number;
  error: string | null;
  onError: (msg: string | null) => void;
  disabled?: boolean;
  compact?: boolean;
  showCountBadge?: boolean;
  altPrefix?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Reusable mobile-friendly photo picker with separate:
 * - "Take Photo" (`capture="environment"` -> rear camera on mobile, picker fallback on desktop)
 * - "Choose from Gallery" (normal image picker, multiple selection)
 * Enforces max photo count (default 3), 5 MB per file, and JPG/PNG/WebP formats.
 */
export function MobilePhotoPicker({
  photos,
  onChange,
  maxPhotos = 3,
  error,
  onError,
  disabled = false,
  compact = false,
  showCountBadge = true,
  altPrefix = "Selected photo",
}: MobilePhotoPickerProps) {
  const { t } = useLanguage();
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const remaining = maxPhotos - photos.length;
  const isAtLimit = remaining <= 0;

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onError(null);

    if (remaining <= 0) {
      onError(t.report.photoLimitReached);
      return;
    }

    const accepted: SelectedPhotoItem[] = [];
    let firstError: string | null = null;

    for (const file of Array.from(fileList)) {
      if (accepted.length >= remaining) {
        firstError = firstError || t.report.photoLimitReached;
        break;
      }
      if (
        !ALLOWED_IMAGE_MIME_TYPES.includes(
          file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
        )
      ) {
        firstError =
          firstError || "Please select JPG, PNG, or WebP images only.";
        continue;
      }
      if (file.size === 0 || file.size > MAX_PHOTO_SIZE_BYTES) {
        firstError = firstError || `"${file.name}" exceeds the 5 MB limit.`;
        continue;
      }

      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (firstError) {
      onError(firstError);
    }

    if (accepted.length > 0) {
      onChange([...photos, ...accepted]);
    }
  };

  const handleRemove = (id: string) => {
    const target = photos.find((p) => p.id === id);
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChange(photos.filter((p) => p.id !== id));
    onError(null);
  };

  return (
    <div className="space-y-3">
      {showCountBadge && (
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
          <span>JPG, PNG, or WebP · max 5 MB each</span>
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 font-semibold ${
              isAtLimit
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-blue-200 bg-blue-50 text-blue-800"
            }`}
          >
            {photos.length}/{maxPhotos} {t.report.photosCount}
          </span>
        </div>
      )}

      {/* Separate mobile-first buttons: 48px+ comfortable tap targets */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={disabled || isAtLimit}
          onClick={() => cameraInputRef.current?.click()}
          className={`flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/80 px-4 text-sm font-semibold text-blue-800 transition active:scale-[0.99] hover:bg-blue-100/80 disabled:cursor-not-allowed disabled:opacity-50 ${
            compact ? "py-3" : "py-4"
          }`}
        >
          <Camera className="h-5 w-5 shrink-0" />
          <span>{t.report.captureCamera}</span>
        </button>

        <button
          type="button"
          disabled={disabled || isAtLimit}
          onClick={() => galleryInputRef.current?.click()}
          className={`flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border-2 border-dashed border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition active:scale-[0.99] hover:border-blue-300 hover:bg-blue-50/40 disabled:cursor-not-allowed disabled:opacity-50 ${
            compact ? "py-3" : "py-4"
          }`}
        >
          <ImagePlus className="h-5 w-5 shrink-0" />
          <span>{t.report.uploadGallery}</span>
        </button>
      </div>

      {/* Rear camera input for mobile devices (capture="environment") */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Normal gallery / desktop file picker (no capture attribute) */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {error && (
        <p className="text-xs font-medium text-rose-700 sm:text-sm" role="alert">
          {error}
        </p>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {photos.map((photo, idx) => (
            <div
              key={photo.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
            >
              <img
                src={photo.previewUrl}
                alt={`${altPrefix} ${idx + 1}`}
                className={
                  compact
                    ? "h-36 w-full object-cover sm:h-28"
                    : "h-48 w-full object-cover sm:h-40"
                }
              />
              <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 text-xs text-slate-600">
                <span className="truncate font-medium">
                  #{idx + 1} · {formatFileSize(photo.file.size)}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(photo.id)}
                  className="inline-flex min-h-7 items-center gap-1 rounded-md px-2 py-1 font-semibold text-rose-600 hover:bg-rose-50"
                  aria-label={`${t.report.removePhoto} ${idx + 1}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.report.removePhoto}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
