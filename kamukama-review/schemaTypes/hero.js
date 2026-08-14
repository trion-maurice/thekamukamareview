import { defineType, defineField } from 'sanity'

export const hero = defineType({
  name: 'hero',
  title: 'Hero Section',
  type: 'document',
  fields: [
    defineField({ name: 'kicker', title: 'Kicker/Subtitle', type: 'string' }),
    defineField({ name: 'title', title: 'Main Heading', type: 'string' }),
    defineField({ name: 'mission', title: 'Mission Statement', type: 'text', rows: 3 }),
  ],
})