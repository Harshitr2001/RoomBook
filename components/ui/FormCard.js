import Form from 'react-bootstrap/Form'

export default function FormCard({ title, onSubmit, wide = false, children }) {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit()
  }
  return (
    <Form className={`form-card ${wide ? 'form-card-wide' : ''}`} onSubmit={handleSubmit}>
      <h1 className="h2 mb-4">{title}</h1>
      {children}
    </Form>
  )
}
