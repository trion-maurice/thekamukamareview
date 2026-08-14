import { defineType, defineField } from 'sanity'

export const settings = defineType({
  name: 'settings',
  title: 'Site Settings & Curated Content',
  type: 'document',
  fields: [
    defineField({
      name: 'featuredArticle',
      title: 'Featured Article (Hero)',
      type: 'reference',
      to: [{ type: 'article' }],
      description: 'Select the main article featured in the hero / top spot on the homepage.'
    }),
    defineField({
      name: 'recommendedArticles',
      title: 'Recommended Articles',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'article' }] }],
      validation: Rule => Rule.max(3),
      description: 'Select up to 3 articles to highlight in the Recommended section.'
    }),
    defineField({ name: 'tagline', title: 'Footer Tagline', type: 'string' }),
    defineField({ name: 'email', title: 'Contact Email', type: 'string' }),
    defineField({ name: 'twitter', title: 'Twitter/X Profile URL', type: 'url' }),
    defineField({ name: 'linkedin', title: 'LinkedIn Profile URL', type: 'url' }),
    defineField({ name: 'copyrightText', title: 'Copyright Notice', type: 'string' })
  ],
})