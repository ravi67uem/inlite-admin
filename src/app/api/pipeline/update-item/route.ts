import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function POST(req: Request) {
  try {
    const { id, client, format, postingDate, primaryOwner, status } =
      await req.json()

    if (!id) {
      return NextResponse.json({ error: 'Missing item id' }, { status: 400 })
    }

    const payload = await getPayload({ config })

    const updateData: any = {}
    if (client !== undefined) updateData.client = client
    if (format !== undefined) updateData.format = format
    if (postingDate !== undefined) updateData.postingDate = postingDate
    if (primaryOwner !== undefined) updateData.primaryOwner = primaryOwner || null
    if (status !== undefined) updateData.status = status

    const updated = await payload.update({
      collection: 'content-items',
      id,
      data: updateData,
    })

    return NextResponse.json({ success: true, item: updated })
  } catch (error: any) {
    console.error('Failed to update pipeline item:', error)
    return NextResponse.json({ error: error.message || 'Failed to update item' }, { status: 500 })
  }
}
