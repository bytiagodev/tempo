export function ShowcaseGroup({ title, children }) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-lead font-bold">{title}</h3>
      {children}
    </div>
  )
}
