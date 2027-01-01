import {defineField, defineType} from 'sanity'

export const video = defineType({
  name: 'video',
  title: 'Video',
  type: 'document',
  fields: [
    defineField({name: 'title', type: 'string', validation: (rule) => rule.required()}),
    defineField({
      name: 'video',
      title: 'Video',
      type: 'mux.video',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'captions',
      title: 'Captions (.vtt)',
      type: 'file',
      description: 'If empty, the site uses /vtt/<project slug>.vtt from its own repo.',
      options: {accept: '.vtt'},
    }),
    defineField({
      name: 'focalX',
      title: 'Focal point X',
      type: 'number',
      description: 'Background shader focal point, 0–100 from the left. Defaults to 50.',
      validation: (rule) => rule.min(0).max(100),
    }),
    defineField({
      name: 'focalY',
      title: 'Focal point Y',
      type: 'number',
      description: 'Background shader focal point, 0–100 from the top. Defaults to 50.',
      validation: (rule) => rule.min(0).max(100),
    }),
  ],
  preview: {select: {title: 'title', subtitle: 'video.asset.filename'}},
})
