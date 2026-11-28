import { defineType, defineField } from 'sanity'
import {richTextBlock} from './richTextBlock'

export const article = defineType({
  name: 'article',
  title: 'Article',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title' },
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      description: 'e.g. Law, Faith, Philosophy, Public Affairs, or Journal',
    }),
    defineField({
      name: 'excerpt',
      title: 'Excerpt',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'date',
      title: 'Publish Date',
      type: 'date',
    }),
    defineField({
      name: 'readTime',
      title: 'Read Time',
      type: 'string',
      description: 'e.g. 12 min read',
    }),
    defineField({
      name: 'keywords',
      title: 'Keywords',
      type: 'string',
    }),
    defineField({
      name: 'content',
      title: 'Legacy Article Content',
      type: 'text',
      rows: 10,
      hidden: true,
      readOnly: true,
    }),
    defineField({
      name: 'richContent',
      title: 'Article Content',
      type: 'array',
      of: [richTextBlock],
    }),
  ],
})
