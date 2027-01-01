import { useState } from 'react'
import Form from 'react-bootstrap/Form'
import { BsArrowDown, BsArrowUp } from 'react-icons/bs'

import EmptyState from './EmptyState'
import Pager from './Pager'

const PAGE_SIZES = [10, 25, 50]

function compare(a, b) {
  return typeof a === 'number' && typeof b === 'number'
    ? a - b
    : String(a).localeCompare(String(b), undefined, { numeric: true })
}

/**
 * Table with search, sorting and pages. On phones each row becomes a card.
 * A column is { label, value(row), render?(row) }: `value` is used for sorting
 * and search, `render` for the cell when it should look different.
 */
export default function DataTable({ columns, rows, actions, emptyText }) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ index: null, descending: false })
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0])
  const [requestedPage, setPage] = useState(1)

  if (rows.length === 0) return <EmptyState title={emptyText} />

  const term = search.trim().toLowerCase()
  const cellText = (column, row) => `${column.value(row)} ${column.searchText?.(row) ?? ''}`.toLowerCase()
  let visible = rows.filter((row) => columns.some((column) => cellText(column, row).includes(term)))
  if (sort.index !== null) {
    const { value } = columns[sort.index]
    visible = visible.toSorted((a, b) => compare(value(a), value(b)) * (sort.descending ? -1 : 1))
  }
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize))
  const page = Math.min(requestedPage, pageCount)
  const pageRows = visible.slice((page - 1) * pageSize, page * pageSize)

  const toggleSort = (index) =>
    setSort({ index, descending: sort.index === index ? !sort.descending : false })

  const ariaSort = (index) => {
    if (sort.index !== index) return undefined
    return sort.descending ? 'descending' : 'ascending'
  }

  return (
    <>
      <div className="d-flex flex-wrap gap-3 justify-content-between mb-3">
        <Form.Control
          className="table-search"
          type="search"
          placeholder="Search"
          aria-label="Search the table"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Form.Select
          className="w-auto"
          aria-label="Rows per page"
          value={pageSize}
          onChange={(event) => setPageSize(Number(event.target.value))}
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size} per page
            </option>
          ))}
        </Form.Select>
      </div>

      <table className="table data-table align-middle">
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th key={column.label} scope="col" aria-sort={ariaSort(index)}>
                <button type="button" onClick={() => toggleSort(index)}>
                  {column.label}
                  {sort.index === index &&
                    (sort.descending ? <BsArrowDown aria-hidden="true" /> : <BsArrowUp aria-hidden="true" />)}
                </button>
              </th>
            ))}
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {pageRows.map((row) => (
            <tr key={row._id}>
              {columns.map((column) => (
                <td key={column.label} data-label={column.label}>
                  {column.render ? column.render(row) : column.value(row)}
                </td>
              ))}
              <td data-label="Actions">
                <div className="d-flex gap-2">{actions(row)}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {visible.length === 0 && <p className="text-center text-secondary py-3">Nothing matches your search.</p>}
      <Pager page={page} pageCount={pageCount} onChange={setPage} />
    </>
  )
}
