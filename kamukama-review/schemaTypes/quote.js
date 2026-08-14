import { defineType, defineField } from 'sanity'

export const quote = defineType({
  name: 'quote',
  title: 'Quote of the Week',
  type: 'document',
  fields: [
    defineField({ name: 'quoteText', title: 'Quote', type: 'text', rows: 3 }),
    defineField({ name: 'author', title: 'Author/Citation', type: 'string' }),
  ],
})