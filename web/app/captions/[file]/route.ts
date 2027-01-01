import { client } from '@/lib/sanity'

const { projectId, dataset } = client.config()

/**
 * Serves caption files from this domain. Sanity's file CDN rejects the
 * cross-origin requests that browsers make for <track> elements.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params
  if (!/^[a-f0-9]{40}\.vtt$/.test(file)) {
    return new Response('Not found', { status: 404 })
  }

  const response = await fetch(
    `https://cdn.sanity.io/files/${projectId}/${dataset}/${file}`
  )
  if (!response.ok) return new Response('Not found', { status: 404 })

  return new Response(await response.text(), {
    headers: {
      'Content-Type': 'text/vtt; charset=utf-8',
      // File names are content hashes, so they never change
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    },
  })
}
