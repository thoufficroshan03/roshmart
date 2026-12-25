import { useState } from 'react';
import { Package, Utensils } from 'lucide-react';

export default function SmartImage({
  src,
  alt,
  className = '',
  fallbackKind = 'product',
  loading = 'lazy',
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);

  const showFallback = !src || failedSrc === src;
  const isLoaded = src && loadedSrc === src;

  if (showFallback) {
    return (
      <div className={`smart-img-fallback ${fallbackKind} ${className}`} role="img" aria-label={alt}>
        {fallbackKind === 'food' ? <Utensils size={28} /> : <Package size={28} />}
        <span>{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      className={`${className} ${isLoaded ? 'img-loaded' : 'img-loading'}`}
      onLoad={() => setLoadedSrc(src)}
      onError={() => setFailedSrc(src)}
    />
  );
}
