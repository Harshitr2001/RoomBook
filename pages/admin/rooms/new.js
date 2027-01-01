import { useRouter } from 'next/router'
import { toast } from 'react-toastify'

import RoomForm from '@/components/admin/RoomForm'
import Layout from '@/components/layout/Layout'
import { protectedPage } from '@/server/http/page.js'
import { getErrorMessage, useCreateRoomMutation } from '@/store/api'

export default function NewRoomPage() {
  const router = useRouter()
  const [createRoom, { isLoading }] = useCreateRoomMutation()

  const save = async (room) => {
    try {
      await createRoom(room).unwrap()
      toast.success('Room added')
      router.push('/admin/rooms')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Layout title="Add a room">
      <RoomForm title="Add a room" submitText="Add room" loading={isLoading} onSave={save} />
    </Layout>
  )
}

export const getServerSideProps = protectedPage({ admin: true })
