import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'

import { getErrorMessage } from '@/store/api'
import Loader from './Loader'

/** Shows the loading or error state of an API query, or the children once data is there. */
export default function QueryState({ query, children }) {
  if (query.data !== undefined) return children(query.data)
  if (query.isError) {
    return (
      <Alert variant="danger" className="d-flex flex-wrap gap-3 align-items-center">
        {getErrorMessage(query.error)}
        <Button variant="outline-danger" size="sm" onClick={query.refetch}>
          Try again
        </Button>
      </Alert>
    )
  }
  return <Loader />
}
