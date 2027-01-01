import { useState } from 'react'
import Button from 'react-bootstrap/Button'
import { BsTrash } from 'react-icons/bs'
import { toast } from 'react-toastify'

import { getErrorMessage } from '@/store/api'
import ConfirmDialog from './ConfirmDialog'

/** Delete button of a table row. `onDelete` returns the promise of an API mutation. */
export default function DeleteButton({ label, message, onDelete }) {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const confirm = async () => {
    setLoading(true)
    try {
      await onDelete().unwrap()
      toast.success('Deleted')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
    setLoading(false)
    setIsOpen(false)
  }

  return (
    <>
      <Button variant="outline-danger" size="sm" aria-label={label} title={label} onClick={() => setIsOpen(true)}>
        <BsTrash aria-hidden="true" />
      </Button>
      <ConfirmDialog
        show={isOpen}
        title={`${label}?`}
        loading={loading}
        onConfirm={confirm}
        onCancel={() => setIsOpen(false)}
      >
        {message}
      </ConfirmDialog>
    </>
  )
}
