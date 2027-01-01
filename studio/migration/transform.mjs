// Turns the Contentful snapshot + Mux assets into migration/data/import.ndjson.
// Pass project slugs to include only those projects and what they link to.
// With --dry-run it works without Mux and writes dry-run.ndjson, which must not be imported.
import {readFile, writeFile} from 'node:fs/promises'

const dryRun = process.argv.includes('--dry-run')
const data = new URL('./data/', import.meta.url)
const read = async (name) => JSON.parse(await readFile(new URL(name, data)))
const {published, current, assets} = await read('contentful.json')
const muxAssets = dryRun ? {} : await read('mux.json')

const TYPES = {project: 'project', qencodeTranscodedAsset: 'video', roles: 'role', tags: 'tag'}
const publishedById = new Map(published.map((entry) => [entry.sys.id, entry]))
const currentById = new Map(current.map((entry) => [entry.sys.id, entry]))
const assetsById = new Map(assets.map((asset) => [asset.sys.id, asset]))
const notes = []

const docId = (entry) => `${TYPES[entry.sys.contentType.sys.id]}-${entry.sys.id}`

function reference(link, label) {
  const target = link && currentById.get(link.sys.id)
  if (!target) {
    if (link) notes.push(`${label}: dropped link to missing entry ${link.sys.id}`)
    return undefined
  }
  const ref = {_type: 'reference', _ref: docId(target)}
  // A draft-only target has no published document yet, so the link has to be weak until it does.
  return publishedById.has(link.sys.id)
    ? ref
    : {...ref, _weak: true, _strengthenOnPublish: {type: TYPES[target.sys.contentType.sys.id]}}
}

const references = (links, label) => {
  const refs = (links ?? [])
    .map((link) => reference(link, label))
    .filter(Boolean)
    .map((ref) => ({_key: ref._ref, ...ref}))
  return refs.length ? refs : undefined
}

const MARKS = {italic: 'em', bold: 'strong'}

function portableText(document, label) {
  if (!document) return undefined
  const blocks = document.content.map((node, blockIndex) => {
    if (node.nodeType !== 'paragraph') throw new Error(`${label}: unsupported ${node.nodeType}`)
    const markDefs = []
    const children = []
    const walk = (nodes, linkKeys) => {
      for (const child of nodes) {
        if (child.nodeType === 'text') {
          const marks = child.marks.map(({type}) => {
            if (!MARKS[type]) throw new Error(`${label}: unsupported mark ${type}`)
            return MARKS[type]
          })
          children.push({
            _type: 'span',
            _key: `b${blockIndex}s${children.length}`,
            text: child.value,
            marks: [...marks, ...linkKeys],
          })
        } else if (child.nodeType === 'hyperlink') {
          const _key = `b${blockIndex}l${markDefs.length}`
          markDefs.push({_type: 'link', _key, href: child.data.uri})
          walk(child.content, [...linkKeys, _key])
        } else {
          throw new Error(`${label}: unsupported ${child.nodeType}`)
        }
      }
    }
    walk(node.content, [])
    return {_type: 'block', _key: `b${blockIndex}`, style: 'normal', markDefs, children}
  })
  const isEmpty = blocks.every((block) => block.children.every((span) => !span.text.trim()))
  return isEmpty ? undefined : blocks
}

function toFields(entry) {
  const {fields} = entry
  const label = `${TYPES[entry.sys.contentType.sys.id]} "${fields.title}"`
  switch (TYPES[entry.sys.contentType.sys.id]) {
    case 'project':
      if ((fields.videos ?? []).length > 1) notes.push(`${label}: only the first video is kept`)
      return {
        title: fields.title,
        slug: {_type: 'slug', current: fields.slug},
        date: fields.date?.slice(0, 10),
        video: reference(fields.videos?.[0], label),
        description: portableText(fields.description, label),
        credits: portableText(fields.credits, label),
        roles: references(fields.role, label),
        tags: references(fields.type, label),
      }
    case 'video': {
      const captions = fields.subtitles && assetsById.get(fields.subtitles.sys.id)
      return {
        title: fields.title,
        video: {
          _type: 'mux.video',
          asset: {_type: 'reference', _weak: true, _ref: `mux-${fields.media.sys.id}`},
        },
        captions: captions && {
          _type: 'file',
          _sanityAsset: `file@https:${captions.fields.file.url}`,
        },
        focalX: fields.focalX,
        focalY: fields.focalY,
      }
    }
    default:
      return {title: fields.title}
  }
}

let docs = Object.entries(muxAssets).map(([id, asset]) => ({
  _id: `mux-${id}`,
  _type: 'mux.videoAsset',
  assetId: asset.id,
  playbackId: asset.playback_ids[0].id,
  filename: asset.meta?.title,
  status: asset.status,
  data: asset,
}))

for (const entry of current) {
  const _type = TYPES[entry.sys.contentType.sys.id]
  if (!_type) continue
  const _id = docId(entry)
  const live = publishedById.get(entry.sys.id)
  if (!live && !entry.fields.title) {
    notes.push(`${_type} ${entry.sys.id}: skipped, empty draft`)
    continue
  }
  if (live) docs.push({_id, _type, ...toFields(live)})
  if (!live || JSON.stringify(live.fields) !== JSON.stringify(entry.fields)) {
    docs.push({_id: `drafts.${_id}`, _type, ...toFields(entry)})
  }
}

const only = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
if (only.length) {
  const baseId = (doc) => doc._id.replace('drafts.', '')
  const keep = new Set(docs.filter((doc) => only.includes(doc.slug?.current)).map(baseId))
  if (keep.size !== only.length) throw new Error('Unknown project slug')
  // Follow references until nothing new turns up (project -> video -> Mux asset)
  for (let size = 0; size !== keep.size; ) {
    size = keep.size
    for (const doc of docs) {
      if (!keep.has(baseId(doc))) continue
      JSON.stringify(doc, (key, value) => (key === '_ref' && keep.add(value), value))
    }
  }
  docs = docs.filter((doc) => keep.has(baseId(doc)))
}

// Checks: required fields on published docs, unique slugs, and every reference resolves.
const errors = []
const ids = new Set(docs.map((doc) => doc._id))
const slugs = new Map()
for (const doc of docs) {
  const isDraft = doc._id.startsWith('drafts.')
  if (doc._type === 'project') {
    if (!isDraft && !(doc.title && doc.slug.current && doc.date)) errors.push(`${doc._id}: missing required field`)
    const baseId = doc._id.replace('drafts.', '')
    const owner = slugs.get(doc.slug.current)
    if (owner && owner !== baseId) errors.push(`${doc._id}: duplicate slug ${doc.slug.current}`)
    slugs.set(doc.slug.current, baseId)
  }
  JSON.stringify(doc, (key, value) => {
    if (key === '_ref' && !(dryRun && value.startsWith('mux-')) && !ids.has(value) && !ids.has(`drafts.${value}`)) {
      errors.push(`${doc._id}: unresolved reference ${value}`)
    }
    return value
  })
}

const counts = {}
for (const doc of docs) {
  const key = `${doc._type} ${doc._id.startsWith('drafts.') ? 'draft' : 'published'}`
  counts[key] = (counts[key] ?? 0) + 1
}
console.table(counts)
if (notes.length) console.log(`Notes:\n- ${notes.join('\n- ')}`)
if (errors.length) {
  console.error(`Errors:\n- ${errors.join('\n- ')}`)
  process.exit(1)
}
const out = dryRun ? 'dry-run.ndjson' : 'import.ndjson'
await writeFile(new URL(out, data), docs.map((doc) => JSON.stringify(doc)).join('\n') + '\n')
console.log(`wrote migration/data/${out}`)
