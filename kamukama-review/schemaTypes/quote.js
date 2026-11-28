import { defineType, defineField } from 'sanity'
import {richTextBlock} from './richTextBlock'

export const quote = defineType({
  name: 'quote',
  title: 'Quote of the Week',
  type: 'document',
  fields: [
    defineField({
      name: 'quoteText',
      title: 'Legacy Quote',
      type: 'text',
      rows: 3,
      hidden: true,
      readOnly: true,
    }),
    defineField({ name: 'richText', title: 'Quote', type: 'array', of: [richTextBlock] }),
    defineField({ name: 'author', title: 'Author/Citation', type: 'string' }),
  ],
})