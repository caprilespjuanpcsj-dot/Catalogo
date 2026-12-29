import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function ProductImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
  fetchPriority,
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F5F5F7] to-[#E2E8F0] text-[#475569] dark:from-[#1E293B] dark:to-[#0F172A] dark:text-[#CACACA] ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="h-6 w-6 stroke-[1.5] opacity-70" aria-hidden="true" />
        {fallbackLabel && (
          <span className="mt-2 text-xs font-medium tracking-tight text-[#475569] dark:text-[#CACACA]">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
