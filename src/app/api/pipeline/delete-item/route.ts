import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json()

    if (typeof id !== 'string' || !id.trim()) {
      return NextResponse.json({ error: 'Missing item id' }, { status: 400 })
    }

    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })

    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    if (user.role !== 'admin' && user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Not authorized to delete pipeline items' }, { status: 403 })
    }

    const existing = await payload.find({
      collection: 'content-items',
      where: { id: { equals: id } },
      limit: 1,
      overrideAccess: false,
      user,
    })

    if (existing.docs.length === 0) {
      return NextResponse.json({ error: 'Pipeline item not found' }, { status: 404 })
    }

    await payload.delete({
      collection: 'content-items',
      id,
      overrideAccess: false,
      user,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete pipeline item:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete pipeline item' },
      { status: 500 },
    )
  }
}
