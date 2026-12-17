import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import {
  type ContentFormat,
  extractPayloadErrorMessage,
  getErrorStatusCode,
  isValidPipelineStatus,
  normalizeContentFormat,
} from '@/lib/contentFormats'

export async function POST(req: Request) {
  try {
    const { id, status } = await req.json()

    if (typeof id !== 'string' || !id.trim() || !isValidPipelineStatus(status)) {
      return NextResponse.json({ error: 'Missing or invalid item id or status' }, { status: 400 })
    }

    const payload = await getPayload({ config })

    const existing = await payload.findByID({
      collection: 'content-items',
      id,
      depth: 0,
    })

    if (!existing) {
      return NextResponse.json({ error: 'Pipeline item not found' }, { status: 404 })
    }

    const updateData: { status: typeof status; format?: ContentFormat } = {
      status,
    }

    // Legacy documents with pre-consolidation format slugs fail Payload select validation
    // on partial update unless normalized alongside the status change.
    const normalizedFormat = normalizeContentFormat(existing.format) ?? 'instagram_reel'
    if (existing.format !== normalizedFormat) {
      updateData.format = normalizedFormat
    }

    const updated = await payload.update({
      collection: 'content-items',
      id,
      data: updateData,
    })

    return NextResponse.json({ success: true, item: updated })
  } catch (error: unknown) {
    console.error('Failed to update status:', error)
    return NextResponse.json(
      { error: extractPayloadErrorMessage(error, 'Failed to update status') },
      { status: getErrorStatusCode(error, 500) },
    )
  }
}
