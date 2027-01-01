import { client } from '@/lib/sanity'
import type { Project } from '@/stores/projects'

export const PROJECTS_TAG = 'projects'

const PROJECT_FIELDS = `
  title,
  "slug": slug.current,
  description,
  credits,
  "roles": coalesce(roles[]->title, [])[defined(@)],
  "tags": coalesce(tags[]->title, [])[defined(@)],
  video->{
    focalX,
    focalY,
    "captionsUrl": "/captions/" + captions.asset->sha1hash + "." + captions.asset->extension,
    "playbackId": video.asset->playbackId,
    ...video.asset->data.tracks[type == "video"][0]{"width": max_width, "height": max_height},
    "duration": video.asset->data.duration
  }
`

const ALL_PROJECTS_QUERY = `*[_type == "project" && defined(title) && defined(slug.current)] | order(date desc) {${PROJECT_FIELDS}}`

const PROJECT_BY_SLUG_QUERY = `*[_type == "project" && slug.current == $slug][0] {${PROJECT_FIELDS}}`

const options = {
  cache: 'force-cache' as const,
  next: { tags: [PROJECTS_TAG] },
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  return client.fetch<Project | null>(PROJECT_BY_SLUG_QUERY, { slug }, options)
}

export async function getAllProjects(): Promise<Project[]> {
  return client.fetch<Project[]>(ALL_PROJECTS_QUERY, {}, options)
}
