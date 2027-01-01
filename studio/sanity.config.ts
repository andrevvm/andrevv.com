import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {muxInput} from 'sanity-plugin-mux-input'
import {schemaTypes} from './schemaTypes'

export default defineConfig({
  name: 'default',
  title: 'andrevv.com',

  projectId: 'vf7g413d',
  dataset: 'production',

  plugins: [
    structureTool(),
    muxInput({video_quality: 'plus', max_resolution_tier: '1080p'}),
    visionTool(),
  ],

  schema: {
    types: schemaTypes,
  },
})
