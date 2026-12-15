import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-mongodb'

const formatMappings = {
  reel_video: 'instagram_reel',
  ugc_reel: 'instagram_reel',
  ai_reel_ad: 'instagram_reel',
  linkedin_post: 'static_graphic',
  offer_card: 'static_graphic',
} as const

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const [legacyFormat, format] of Object.entries(formatMappings)) {
    while (true) {
      const { docs } = await payload.find({
        collection: 'content-items',
        where: { format: { equals: legacyFormat } },
        limit: 100,
        page: 1,
        depth: 0,
        req,
      })

      if (docs.length === 0) break

      for (const doc of docs) {
        await payload.update({
          collection: 'content-items',
          id: doc.id,
          data: { format },
          depth: 0,
          req,
        })
      }
    }
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error('Legacy format normalization cannot be reversed without losing format detail.')
}
