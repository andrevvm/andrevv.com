import { type RefObject, useEffect } from 'react'
import Hls from 'hls.js/light'

/**
 * Streams an HLS source into a video element while `enabled` is true.
 * hls.js is preferred over native HLS because the video feeds a WebGL texture.
 */
export function useHlsVideo(
  videoRef: RefObject<HTMLVideoElement | null>,
  src: string | null,
  enabled: boolean
) {
  useEffect(() => {
    const video = videoRef.current
    if (!video || !src || !enabled) return

    if (!Hls.isSupported()) {
      video.src = src
      return () => {
        video.removeAttribute('src')
        video.load()
      }
    }

    const hls = new Hls({
      capLevelToPlayerSize: true,
      // Assume a decent connection so playback doesn't open on a blurry rendition
      abrEwmaDefaultEstimate: 5_000_000,
    })
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (!data.fatal) return
      console.warn('HLS error:', data.type, data.details)
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError()
    })
    hls.loadSource(src)
    hls.attachMedia(video)
    return () => hls.destroy()
  }, [videoRef, src, enabled])
}
