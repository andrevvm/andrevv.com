// Snapshots published + draft Contentful content to migration/data/contentful.json (read-only).
import {mkdir, writeFile} from 'node:fs/promises'

const {CONTENTFUL_SPACE_ID, CONTENTFUL_ACCESS_TOKEN, CONTENTFUL_PREVIEW_ACCESS_TOKEN} = process.env

async function getAll(host, token, resource) {
  const items = []
  for (let skip = 0; ; skip += 1000) {
    const res = await fetch(
      `https://${host}/spaces/${CONTENTFUL_SPACE_ID}/environments/master/${resource}?limit=1000&skip=${skip}&include=0`,
      {headers: {Authorization: `Bearer ${token}`}},
    )
    if (!res.ok) throw new Error(`${resource}: HTTP ${res.status} ${await res.text()}`)
    const page = await res.json()
    items.push(...page.items)
    if (items.length >= page.total) return items
  }
}

const [published, current, assets] = await Promise.all([
  getAll('cdn.contentful.com', CONTENTFUL_ACCESS_TOKEN, 'entries'),
  getAll('preview.contentful.com', CONTENTFUL_PREVIEW_ACCESS_TOKEN, 'entries'),
  getAll('preview.contentful.com', CONTENTFUL_PREVIEW_ACCESS_TOKEN, 'assets'),
])
const dir = new URL('./data/', import.meta.url)
await mkdir(dir, {recursive: true})
await writeFile(new URL('contentful.json', dir), JSON.stringify({published, current, assets}, null, 2))
console.log(`published ${published.length}, current ${current.length}, assets ${assets.length}`)
