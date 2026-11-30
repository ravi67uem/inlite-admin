import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function POST(req: Request) {
  try {
    const { id } = await req.json()

    if (!id) {
      return NextResponse.json({ error: 'Missing item id' }, { status: 400 })
    }

    const payload = await getPayload({ config })

    const original = await payload.findByID({
      collection: 'content-items',
      id,
      depth: 0,
    })

    if (!original) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    // Generate duplicate ID
    const newCustomId = `${original.customId}-COPY`
    const newHeadline = `${original.headline} (Copy)`

    const duplicated = await payload.create({
      collection: 'content-items',
      data: {
        customId: newCustomId,
        client: typeof original.client === 'object' ? (original.client as any).id : original.client,
        format: original.format,
        headline: newHeadline,
        postingDate: original.postingDate,
        status: original.status || '1_scripting',
        primaryOwner: original.primaryOwner
          ? typeof original.primaryOwner === 'object'
            ? (original.primaryOwner as any).id
            : original.primaryOwner
          : undefined,
        driveAssetLink: original.driveAssetLink || (original as any).fileName || '',
      },
    })

    return NextResponse.json({ success: true, item: duplicated })
  } catch (error: any) {
    console.error('Failed to duplicate item:', error)
    return NextResponse.json({ error: error.message || 'Failed to duplicate' }, { status: 500 })
  }
}
