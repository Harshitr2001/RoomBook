import Form from 'react-bootstrap/Form'

/** A labelled form control. Pass `options` to get a select. */
export default function Field({ label, name, value, onChange, hint, options, ...props }) {
  return (
    <Form.Group className="mb-3" controlId={name}>
      <Form.Label>{label}</Form.Label>
      {options ? (
        <Form.Select value={value} onChange={(event) => onChange(event.target.value)} {...props}>
          {options.map((option) => {
            const item = typeof option === 'object' ? option : { value: option, label: option }
            return (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            )
          })}
        </Form.Select>
      ) : (
        <Form.Control
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={hint ? `${name}-hint` : undefined}
          {...props}
        />
      )}
      {hint && <Form.Text id={`${name}-hint`}>{hint}</Form.Text>}
    </Form.Group>
  )
}
