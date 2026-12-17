import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { normalizeContentFormat, normalizePipelineStatus } from '@/lib/contentFormats'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const payload = await getPayload({ config })

    const [itemsData, clientsData, usersData] = await Promise.all([
      payload.find({ collection: 'content-items', limit: 200, depth: 1, sort: 'postingDate' }),
      payload.find({ collection: 'clients', limit: 100, sort: 'name' }),
      payload.find({ collection: 'users', limit: 100, sort: 'name' }),
    ])

    const clientOptions = clientsData.docs.map((c: any) => ({
      id: c.id.toString(),
      name: c.name,
    }))

    const ownerOptions = usersData.docs.map((u: any) => ({
      id: u.id.toString(),
      name: u.name || u.email,
    }))

    const items = itemsData.docs.map((doc: any) => {
      let clientName = ''
      let clientId = ''
      if (doc.client) {
        if (typeof doc.client === 'object') {
          if (doc.client.id != null) {
            clientId = doc.client.id.toString()
          }
          if (typeof doc.client.name === 'string' && doc.client.name.trim()) {
            clientName = doc.client.name
          } else {
            const matched = clientOptions.find((c: any) => c.id === clientId)
            if (matched) clientName = matched.name
          }
        } else {
          clientId = doc.client.toString()
          const matched = clientOptions.find((c: any) => c.id === clientId)
          if (matched) clientName = matched.name
        }
      }

      if (!clientId || !clientName.trim()) {
        return null
      }

      let ownerName = 'Unassigned'
      let ownerId = ''
      if (doc.primaryOwner) {
        if (typeof doc.primaryOwner === 'object') {
          ownerName = doc.primaryOwner.name || doc.primaryOwner.email
          ownerId = doc.primaryOwner.id.toString()
        } else {
          ownerId = doc.primaryOwner.toString()
          const matched = ownerOptions.find((o: any) => o.id === ownerId)
          if (matched) ownerName = matched.name
        }
      }

      let postingDateStr = '—'
      let rawDate = ''
      if (doc.postingDate) {
        rawDate = doc.postingDate
        try {
          const d = new Date(doc.postingDate)
          postingDateStr = d.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        } catch {
          postingDateStr = String(doc.postingDate)
        }
      }

      return {
        id: doc.id.toString(),
        customId: doc.customId || '—',
        clientId,
        clientName,
        format: normalizeContentFormat(doc.format) ?? 'instagram_reel',
        rawDate,
        postingDate: postingDateStr,
        headline: doc.headline || 'Untitled',
        ownerId,
        ownerName,
        status: normalizePipelineStatus(doc.status) ?? '3_in_edit',
        driveAssetLink: doc.driveAssetLink || doc.fileName || '',
      }
    }).filter((item: any) => item !== null)

    return NextResponse.json({
      items,
      clientOptions,
      ownerOptions,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
