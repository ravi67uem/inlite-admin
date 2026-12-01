import type { CollectionConfig } from 'payload'

export const ContentItems: CollectionConfig = {
  slug: 'content-items',
  labels: {
    singular: 'Pipeline Item',
    plural: 'Pipeline Items',
  },
  admin: {
    useAsTitle: 'format',
    defaultColumns: ['client', 'format', 'postingDate', 'primaryOwner', 'status'],
  },
  access: {
    read: () => true,
    create: () => true,
    update: () => true,
    delete: () => true,
  },
  fields: [
    {
      name: 'client',
      type: 'relationship',
      relationTo: 'clients',
      required: true,
      label: 'Client Brand',
    },
    {
      name: 'format',
      type: 'select',
      required: true,
      options: [
        { label: 'Reel (Video)', value: 'reel_video' },
        { label: 'Carousel (5 Slides)', value: 'carousel' },
        { label: 'Static Graphic', value: 'static_graphic' },
        { label: 'UGC Reel', value: 'ugc_reel' },
        { label: 'AI Reel (Meta Ad)', value: 'ai_reel_ad' },
        { label: 'LinkedIn Post', value: 'linkedin_post' },
        { label: 'Instagram Reel', value: 'instagram_reel' },
        { label: 'Offer / Promo Card', value: 'offer_card' },
      ],
    },
    {
      name: 'postingDate',
      type: 'date',
      label: 'Target Posting Date',
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
          displayFormat: 'd-MMM-yyyy',
        },
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: '3_in_edit',
      options: [
        { label: '1. In Edit', value: '3_in_edit' },
        { label: '2. Client Approval', value: '5_client_approval' },
        { label: '3. Scheduled / Live', value: '6_scheduled_live' },
      ],
    },
    {
      name: 'primaryOwner',
      type: 'relationship',
      relationTo: 'users',
      label: 'Primary Owner (Editor / Creator)',
    },
  ],
}
