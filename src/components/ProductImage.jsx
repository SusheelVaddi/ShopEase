import { useState } from 'react';
import { getProductFallbackImage } from '../data/products';

/**
 * Reusable product image with smooth loading shimmer and automatic SVG fallback.
 */
export default function ProductImage({
  src,
  alt,
  title,
  category,
  className = '',
  loading = 'lazy',
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative h-full w-full overflow-hidden bg-surface-low">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-surface-container/60"
        />
      )}
      <img
        src={src}
        alt={alt || title}
        loading={loading}
        onLoad={() => setLoaded(true)}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = getProductFallbackImage(
            title || alt,
            category
          );
          setLoaded(true);
        }}
        className={`${className} transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
