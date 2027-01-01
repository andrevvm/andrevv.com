// Creates one Mux asset per Contentful video original and waits until all are ready.
// Safe to rerun: existing assets are matched by their passthrough value.
// Pass project slugs to limit it to those projects' videos.
import {readFile, writeFile} from 'node:fs/promises'

const {MUX_TOKEN_ID, MUX_TOKEN_SECRET} = process.env
if (!MUX_TOKEN_ID || !MUX_TOKEN_SECRET) throw new Error('Set MUX_TOKEN_ID and MUX_TOKEN_SECRET')

const data = new URL('./data/', import.meta.url)
const {current, assets} = JSON.parse(await readFile(new URL('contentful.json', data)))
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function mux(path, init) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://api.mux.com/video/v1/${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${MUX_TOKEN_ID}:${MUX_TOKEN_SECRET}`).toString('base64')}`,
      },
    })
    if (res.status === 429 && attempt < 5) {
      await sleep(2000 * (attempt + 1))
      continue
    }
    if (!res.ok) throw new Error(`Mux ${path}: HTTP ${res.status} ${await res.text()}`)
    return (await res.json()).data
  }
}

async function listByPassthrough() {
  const found = new Map()
  for (let page = 1; ; page++) {
    const batch = await mux(`assets?limit=100&page=${page}`)
    for (const asset of batch) {
      if (asset.passthrough?.startsWith('contentful-') && asset.status !== 'errored') {
        found.set(asset.passthrough, asset)
      }
    }
    if (batch.length < 100) return found
  }
}

const slugs = process.argv.slice(2)
const projects = current.filter((entry) => slugs.includes(entry.fields.slug))
if (projects.length !== slugs.length) throw new Error('Unknown project slug')
const videoIds = new Set(projects.flatMap(({fields}) => (fields.videos ?? []).map((link) => link.sys.id)))

// contentful asset id -> title of the video entry that uses it
const wanted = new Map()
for (const entry of current) {
  if (entry.sys.contentType.sys.id !== 'qencodeTranscodedAsset') continue
  if (slugs.length && !videoIds.has(entry.sys.id)) continue
  wanted.set(entry.fields.media.sys.id, entry.fields.title)
}

const existing = await listByPassthrough()
for (const [id, title] of wanted) {
  const passthrough = `contentful-${id}`
  if (existing.has(passthrough)) continue
  const {url} = assets.find((asset) => asset.sys.id === id).fields.file
  await mux('assets', {
    method: 'POST',
    body: JSON.stringify({
      inputs: [{url: `https:${url}`}],
      playback_policies: ['public'],
      video_quality: 'plus',
      max_resolution_tier: '1080p',
      passthrough,
      meta: {title, external_id: id},
    }),
  })
  console.log('created', title)
  await sleep(1000) // Mux limits asset creation to about one per second
}

const deadline = Date.now() + 9 * 60_000
for (;;) {
  const found = await listByPassthrough()
  const pending = [...wanted].filter(([id]) => found.get(`contentful-${id}`)?.status !== 'ready')
  if (!pending.length) {
    const ready = Object.fromEntries([...wanted.keys()].map((id) => [id, found.get(`contentful-${id}`)]))
    await writeFile(new URL('mux.json', data), JSON.stringify(ready, null, 2))
    console.log(`${wanted.size} assets ready`)
    break
  }
  if (Date.now() > deadline) {
    console.error('Not ready:', pending.map(([, title]) => title).join(', '), '— check Mux, then rerun')
    process.exit(1)
  }
  await sleep(5000)
}
