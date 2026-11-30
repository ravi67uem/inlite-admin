import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function POST(req: Request) {
  try {
    const { id, customId, client, format, headline, postingDate, primaryOwner, status, driveAssetLink } =
      await req.json()

    if (!id) {
      return NextResponse.json({ error: 'Missing item id' }, { status: 400 })
    }

    const payload = await getPayload({ config })

    const updateData: any = {}
    if (customId !== undefined) updateData.customId = customId
    if (client !== undefined) updateData.client = client
    if (format !== undefined) updateData.format = format
    if (headline !== undefined) updateData.headline = headline
    if (postingDate !== undefined) updateData.postingDate = postingDate
    if (primaryOwner !== undefined) updateData.primaryOwner = primaryOwner || null
    if (status !== undefined) updateData.status = status
    if (driveAssetLink !== undefined) updateData.driveAssetLink = driveAssetLink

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
