import Button from 'react-bootstrap/Button'
import Spinner from 'react-bootstrap/Spinner'

export default function SubmitButton({ loading, disabled, children, ...props }) {
  return (
    <Button type="submit" size="lg" className="w-100" disabled={loading || disabled} {...props}>
      {loading && <Spinner size="sm" className="me-2" aria-hidden="true" />}
      {children}
    </Button>
  )
}
