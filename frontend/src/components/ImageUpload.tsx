'use client';

import React, { useRef, useState } from 'react';
import { api, getFullMediaUrl } from '@/lib/api';
import { UploadCloud, X, Loader2, Image as ImageIcon } from 'lucide-react';

interface ImageUploadProps {
  value?: string | null;
  onChange: (url: string | null) => void;
  disabled?: boolean;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPEG, PNG, WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size exceeds 5MB limit.');
      return;
    }

    setIsUploading(true);
    try {
      const res = await api.uploads.uploadPhoto(file);
      onChange(res.url);
    } catch (err: any) {
      setError(err.message || 'Failed to upload photo.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled || isUploading) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const fullUrl = getFullMediaUrl(value);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">
        Supporting Photo (Optional)
      </label>

      {value ? (
        <div className="relative inline-block border border-slate-300 rounded-lg overflow-hidden group shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={fullUrl || ''}
            alt="Complaint Preview"
            className="h-44 w-auto object-cover rounded-lg"
          />
          {!disabled && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute top-2 right-2 p-1 bg-red-600/90 hover:bg-red-700 text-white rounded-full transition-all shadow-md"
              title="Remove photo"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all ${
            disabled
              ? 'border-slate-200 bg-slate-50 cursor-not-allowed'
              : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/jpg"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0]);
              }
            }}
            disabled={disabled || isUploading}
          />
          <div className="flex flex-col items-center justify-center gap-2">
            {isUploading ? (
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            ) : (
              <UploadCloud className="w-8 h-8 text-slate-400" />
            )}
            <div className="text-sm text-slate-600">
              {isUploading ? (
                <span className="font-medium text-blue-600">Uploading photo...</span>
              ) : (
                <>
                  <span className="font-semibold text-blue-600 hover:underline">
                    Click to upload
                  </span>{' '}
                  or drag and drop
                </>
              )}
            </div>
            <p className="text-xs text-slate-400">PNG, JPG, or WEBP up to 5MB</p>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
};
