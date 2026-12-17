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
    const { id, client, format, postingDate, primaryOwner, status } =
      await req.json()

    if (typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Missing item id' }, { status: 400 })
    }

    const payload = await getPayload({ config })

    const updateData: Record<string, unknown> = {}
    if (client !== undefined) updateData.client = client
    if (format !== undefined) updateData.format = normalizeContentFormat(format) ?? format
    if (postingDate !== undefined) updateData.postingDate = postingDate
    if (primaryOwner !== undefined) updateData.primaryOwner = primaryOwner || null
    if (status !== undefined) updateData.status = normalizePipelineStatus(status) ?? status

    const updated = await payload.update({
      collection: 'content-items',
      id,
      data: updateData,
    })

    return NextResponse.json({ success: true, item: updated })
  } catch (error: unknown) {
    console.error('Failed to update pipeline item:', error)
    return NextResponse.json(
      { error: extractPayloadErrorMessage(error, 'Failed to update item') },
      { status: getErrorStatusCode(error, 500) },
    )
  }
}
