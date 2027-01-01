import Pagination from 'react-bootstrap/Pagination'

export default function Pager({ page, pageCount, onChange }) {
  if (pageCount <= 1) return null
  const first = Math.max(1, Math.min(page - 2, pageCount - 4))
  const pages = Array.from({ length: Math.min(5, pageCount) }, (_, i) => first + i)

  return (
    <nav aria-label="Pages">
      <Pagination className="justify-content-center mt-4 mb-0">
        <Pagination.Prev disabled={page <= 1} onClick={() => onChange(page - 1)} />
        {pages.map((number) => (
          <Pagination.Item key={number} active={number === page} onClick={() => onChange(number)}>
            {number}
          </Pagination.Item>
        ))}
        <Pagination.Next disabled={page >= pageCount} onClick={() => onChange(page + 1)} />
      </Pagination>
    </nav>
  )
}
