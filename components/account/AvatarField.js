import Form from 'react-bootstrap/Form'
import { toast } from 'react-toastify'

import { readImage } from '@/lib/readImage'
import Avatar from '../ui/Avatar'

const AVATAR_SIDE = 300

export default function AvatarField({ value, onChange }) {
  const handleFile = async (event) => {
    const [file] = event.target.files
    if (!file) return
    try {
      onChange(await readImage(file, AVATAR_SIDE))
    } catch (error) {
      toast.error(error.message)
    }
  }
  return (
    <Form.Group className="mb-4" controlId="avatar">
      <Form.Label>Profile picture (optional)</Form.Label>
      <div className="d-flex align-items-center gap-3">
        <Avatar src={value} size={56} />
        <Form.Control type="file" accept="image/*" onChange={handleFile} />
      </div>
    </Form.Group>
  )
}
