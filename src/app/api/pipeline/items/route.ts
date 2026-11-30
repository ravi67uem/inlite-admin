import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const payload = await getPayload({ config })

    const [itemsData, clientsData, usersData] = await Promise.all([
      payload.find({ collection: 'content-items', limit: 200, depth: 2, sort: '-postingDate' }),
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
      let clientName = 'Unknown Client'
      let clientId = ''
      if (doc.client) {
        if (typeof doc.client === 'object') {
          clientName = doc.client.name
          clientId = doc.client.id.toString()
        } else {
          clientId = doc.client.toString()
          const matched = clientOptions.find((c: any) => c.id === clientId)
          if (matched) clientName = matched.name
        }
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
        format: doc.format || 'reel_video',
        rawDate,
        postingDate: postingDateStr,
        headline: doc.headline || 'Untitled',
        ownerId,
        ownerName,
        status: doc.status || '1_scripting',
        driveAssetLink: doc.driveAssetLink || doc.fileName || '',
      }
    })

    return NextResponse.json({
      items,
      clientOptions,
      ownerOptions,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
