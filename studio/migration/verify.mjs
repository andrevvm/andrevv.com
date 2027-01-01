// Compares the import file with what is in the dataset. Run: npx sanity exec migration/verify.mjs --with-user-token
import {readFileSync} from 'node:fs'
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2026-12-01'}).withConfig({perspective: 'raw', useCdn: false})
const expected = readFileSync('migration/data/import.ndjson', 'utf8').trim().split('\n').map(JSON.parse)
const actual = new Map(
  (await client.fetch('*[_type in ["project","video","role","tag","mux.videoAsset"]]')).map((doc) => [doc._id, doc]),
)
const problems = []
const counts = {}
for (const doc of expected) {
  const found = actual.get(doc._id)
  if (!found) {
    problems.push(`missing ${doc._id}`)
    continue
  }
  const key = `${doc._type} ${doc._id.startsWith('drafts.') ? 'draft' : 'published'}`
  counts[key] = (counts[key] ?? 0) + 1
  for (const field of ['title', 'date', 'slug', 'description', 'credits', 'playbackId']) {
    const sorted = (value) => JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v))
    if (sorted(doc[field]) !== sorted(found[field])) problems.push(`${doc._id}: ${field} differs`)
  }
  if (doc.captions && !found.captions?.asset?._ref) problems.push(`${doc._id}: captions missing`)
  JSON.stringify(found, (key, value) => {
    if (key === '_ref' && !actual.has(value) && !actual.has(`drafts.${value}`) && !value.startsWith('file-')) problems.push(`${doc._id}: broken reference ${value}`)
    return value
  })
}
console.table(counts)
console.log(problems.length ? problems.join('\n') : 'No problems')
