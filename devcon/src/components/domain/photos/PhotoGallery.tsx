import React, { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useTranslations } from 'next-intl'

export interface GalleryPhoto {
  src: string
  width: number
  height: number
}

interface PhotoGalleryProps {
  photos: GalleryPhoto[]
  alt: string
}

/**
 * Masonry-style photo grid (CSS columns; tiles reserve their aspect ratio so lazy
 * loading causes no layout shift) with a lightbox: Esc closes, arrow keys / buttons navigate.
 * Thumbnails go through the Next.js image optimizer, so the full-size originals are
 * only fetched in the lightbox.
 */
export const PhotoGallery = ({ photos, alt }: PhotoGalleryProps) => {
  const t = useTranslations('home.photos')
  const [active, setActive] = useState<number | null>(null)

  const close = useCallback(() => setActive(null), [])
  const step = useCallback(
    (dir: 1 | -1) => setActive(i => (i === null ? i : (i + dir + photos.length) % photos.length)),
    [photos.length]
  )

  useEffect(() => {
    if (active === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [active, close, step])

  const btn =
    'absolute z-10 flex items-center justify-center w-11 h-11 rounded-full bg-white/15 text-white hover:bg-white/30 transition-colors'

  return (
    <>
      <div className="columns-2 md:columns-3 lg:columns-4 gap-2 md:gap-3">
        {photos.map((photo, i) => (
          <button
            key={photo.src}
            type="button"
            onClick={() => setActive(i)}
            style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
            className="relative block w-full mb-2 md:mb-3 rounded-xl overflow-hidden bg-[#1a0d33]/5 group break-inside-avoid focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7235ed]"
          >
            <Image
              src={photo.src}
              alt={alt}
              fill
              loading="lazy"
              sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
              className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      {active !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[1000] bg-black/90 flex items-center justify-center p-4 md:p-12"
          onClick={close}
        >
          <button type="button" aria-label={t('lightbox_close')} className={`${btn} top-4 right-4`} onClick={close}>
            <X className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label={t('lightbox_prev')}
            className={`${btn} left-2 md:left-6 top-1/2 -translate-y-1/2`}
            onClick={e => {
              e.stopPropagation()
              step(-1)
            }}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="relative w-full h-full" onClick={e => e.stopPropagation()}>
            <Image src={photos[active].src} alt={alt} fill priority sizes="100vw" className="object-contain" />
          </div>
          <button
            type="button"
            aria-label={t('lightbox_next')}
            className={`${btn} right-2 md:right-6 top-1/2 -translate-y-1/2`}
            onClick={e => {
              e.stopPropagation()
              step(1)
            }}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </>
  )
}
