import { practice } from '@/lib/practice'

function buildAddress(path) {
  return new URL(path, practice.siteUrl).href
}

export function PageMetadata({ title, description, path }) {
  const address = path === undefined ? null : buildAddress(path)

  return (
    <>
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      {address && <link rel="canonical" href={address} />}
      {address && <meta property="og:url" content={address} />}
    </>
  )
}
