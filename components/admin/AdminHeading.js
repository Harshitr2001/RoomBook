export default function AdminHeading({ title, children }) {
  return (
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <h1 className="h2 mb-0">{title}</h1>
      {children}
    </div>
  )
}
