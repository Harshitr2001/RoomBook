import { useRouter } from 'next/router'
import { toast } from 'react-toastify'

import RoomForm from '@/components/admin/RoomForm'
import Layout from '@/components/layout/Layout'
import { protectedPage } from '@/server/http/page.js'
import { getRoom } from '@/server/services/rooms.js'
import { getErrorMessage, useUpdateRoomMutation } from '@/store/api'

export default function EditRoomPage({ room }) {
  const router = useRouter()
  const [updateRoom, { isLoading }] = useUpdateRoomMutation()

  const save = async (changes) => {
    try {
      await updateRoom({ id: room._id, ...changes }).unwrap()
      toast.success('Room saved')
      router.push('/admin/rooms')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Layout title={`Edit ${room.name}`}>
      <RoomForm room={room} title="Edit room" submitText="Save room" loading={isLoading} onSave={save} />
    </Layout>
  )
}

export const getServerSideProps = protectedPage({
  admin: true,
  getProps: async ({ params }) => ({ room: await getRoom(params.id) }),
})
