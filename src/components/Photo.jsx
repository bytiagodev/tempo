export function Photo({ photo, sizes, isFirstScreen = false, className }) {
  return (
    <picture>
      <source
        type="image/avif"
        srcSet={photo.sources
          .map(({ url, width }) => `${url} ${width}w`)
          .join(', ')}
        sizes={sizes}
      />
      <img
        src={photo.fallback}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={isFirstScreen ? 'eager' : 'lazy'}
        fetchPriority={isFirstScreen ? 'high' : undefined}
        className={className}
      />
    </picture>
  )
}
