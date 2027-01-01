import {defineArrayMember, defineField, defineType} from 'sanity'

const simpleText = [
  defineArrayMember({
    type: 'block',
    styles: [{title: 'Normal', value: 'normal'}],
    lists: [],
    marks: {
      decorators: [
        {title: 'Italic', value: 'em'},
        {title: 'Bold', value: 'strong'},
      ],
      annotations: [
        defineArrayMember({
          name: 'link',
          type: 'object',
          title: 'Link',
          fields: [
            defineField({
              name: 'href',
              type: 'url',
              title: 'URL',
              validation: (rule) => rule.uri({scheme: ['http', 'https', 'mailto']}).required(),
            }),
          ],
        }),
      ],
    },
  }),
]

export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  fields: [
    defineField({name: 'title', type: 'string', validation: (rule) => rule.required()}),
    defineField({
      name: 'slug',
      type: 'slug',
      options: {source: 'title'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'date',
      type: 'date',
      description: 'Projects are listed newest first.',
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'video', type: 'reference', to: [{type: 'video'}]}),
    defineField({name: 'description', type: 'array', of: simpleText}),
    defineField({name: 'credits', type: 'array', of: simpleText}),
    defineField({
      name: 'roles',
      type: 'array',
      of: [defineArrayMember({type: 'reference', to: [{type: 'role'}]})],
    }),
    defineField({
      name: 'tags',
      type: 'array',
      of: [defineArrayMember({type: 'reference', to: [{type: 'tag'}]})],
    }),
  ],
  orderings: [
    {title: 'Newest first', name: 'dateDesc', by: [{field: 'date', direction: 'desc'}]},
  ],
  preview: {select: {title: 'title', subtitle: 'date'}},
})
