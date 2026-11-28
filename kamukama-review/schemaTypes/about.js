import { defineType, defineField } from 'sanity'
import {richTextBlock} from './richTextBlock'

export const about = defineType({
  name: 'about',
  title: 'About Section',
  type: 'document',
  fields: [
    defineField({ name: 'heading', title: 'Heading', type: 'string' }),
    defineField({ name: 'teaser', title: 'Homepage Short Teaser', type: 'text', rows: 3 }),
    defineField({ name: 'bio', title: 'Full Bio (About Page)', type: 'array', of: [richTextBlock] }),
    //image field for profile picture
    defineField({
      name: 'image',
      title: 'About Image',
      type: 'image',
      options: {
        hotspot: true, // Allows focal point cropping in Studio
      },
      fields: [
        {
          name: 'alt',
          type: 'string',
          title: 'Alternative Text',
        }
      ]
    })
  ],
})