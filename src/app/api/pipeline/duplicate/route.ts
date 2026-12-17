import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import {
  extractPayloadErrorMessage,
  getErrorStatusCode,
  normalizeContentFormat,
  normalizePipelineStatus,
} from '@/lib/contentFormats'

export async function POST(req: Request) {
  try {
    const { id } = await req.json()

    if (typeof id !== 'string' || !id.trim()) {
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

    const duplicated = await payload.create({
      collection: 'content-items',
      data: {
        client: typeof original.client === 'object' ? (original.client as { id: string }).id : original.client,
        format: normalizeContentFormat(original.format) ?? 'instagram_reel',
        postingDate: original.postingDate,
        status: normalizePipelineStatus(original.status) ?? '3_in_edit',
        primaryOwner: original.primaryOwner
          ? typeof original.primaryOwner === 'object'
            ? (original.primaryOwner as { id: string }).id
            : original.primaryOwner
          : undefined,
      },
    })

    return NextResponse.json({ success: true, item: duplicated })
  } catch (error: unknown) {
    console.error('Failed to duplicate item:', error)
    return NextResponse.json(
      { error: extractPayloadErrorMessage(error, 'Failed to duplicate') },
      { status: getErrorStatusCode(error, 500) },
    )
  }
}
