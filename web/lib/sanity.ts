import { createClient } from '@sanity/client'

export const client = createClient({
  projectId: 'vf7g413d',
  dataset: 'production',
  apiVersion: '2026-12-01',
  // Pages are static and refreshed by webhook, so read fresh data instead of the CDN cache
  useCdn: false,
})
