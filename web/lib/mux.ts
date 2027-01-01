import type { ProjectVideo } from '@/stores/projects'

export const getStreamUrl = (playbackId: string) =>
  `https://stream.mux.com/${playbackId}.m3u8`

export const getPosterUrl = (playbackId: string) =>
  `https://image.mux.com/${playbackId}/thumbnail.webp?time=0&width=1200`

/** Small still from 10% into the video, so it isn't a blank first frame */
export const getThumbnailUrl = ({ playbackId, duration }: ProjectVideo) =>
  `https://image.mux.com/${playbackId}/thumbnail.webp?time=${((duration ?? 0) * 0.1).toFixed(2)}&width=320`

export function getDimensions(video: ProjectVideo | null) {
  return video?.width && video.height
    ? { width: video.width, height: video.height }
    : { width: 16, height: 9 }
}
