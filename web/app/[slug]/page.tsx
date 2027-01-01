import { getAllProjects, getProjectBySlug } from '@/lib/api'
import { toPlainText } from '@portabletext/react'
import { Metadata } from 'next'
export const revalidate = 1000000
import { redirect } from 'next/navigation'

export async function generateStaticParams() {
  const allProjects = await getAllProjects()
  return allProjects.map((project) => ({ slug: project.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const project = await getProjectBySlug(slug)

  if (!project) {
    return {
      title: 'Project not found',
      description: 'Project not found',
    }
  }

  return {
    title: `${project.title} — Andrew McCarthy`,
    description: project.description
      ? project.description.map((block) => toPlainText(block)).join(' ')
      : null,
  }
}

export default async function Project({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const project = await getProjectBySlug(slug)
  if (!project) {
    redirect('/')
  }
  return <></>
}
