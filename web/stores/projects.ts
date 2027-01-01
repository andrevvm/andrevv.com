// src/stores/counter-store.ts
import { create } from 'zustand'
import type { PortableTextBlock } from '@portabletext/react'

export interface ProjectVideo {
  playbackId: string | null
  width: number | null
  height: number | null
  duration: number | null
  captionsUrl: string | null
  /** Background shader focal point, 0–100 from the left / top */
  focalX: number | null
  focalY: number | null
}

export interface Project {
  title: string
  slug: string
  description: PortableTextBlock[] | null
  credits: PortableTextBlock[] | null
  roles: string[]
  tags: string[]
  video: ProjectVideo | null
}

export type ProjectsState = {
  selectedIndex: number
  projectList: Project[]
  video: HTMLVideoElement | null
  /** Index of the project whose video feeds the shader and captions */
  videoIndex: number | null
  focalPoint: { x: number; y: number }
  lowPower: boolean | null
}

export const useProjectsStore = create<ProjectsState>((set) => ({
  selectedIndex: 0,
  projectList: [],
  video: null,
  videoIndex: null,
  focalPoint: { x: 50, y: 50 },
  lowPower: null,
}))
