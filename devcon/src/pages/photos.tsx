import React, { useEffect, useMemo, useState } from 'react'
import Page from 'components/common/layouts/page'
import { PageHero } from 'components/common/page-hero'
import { useTranslations } from 'next-intl'
import { ArrowUpRight } from 'lucide-react'
import themes from './themes.module.scss'
import HeroBackground from './ecosystem-program/hero-bg.png'
import css from './ecosystem-program/ecosystem-program.module.scss'
import { PhotoGallery, GalleryPhoto } from 'components/domain/photos/PhotoGallery'
import { DEVCON_8_PHOTOS_URL } from 'config/devconIx'
import manifest from 'data/dc8-photos.json'

// Photos live in github.com/efdevcon/dc8-photos; regenerate the manifest with
// scripts/dc8-photos-manifest.py when photos are added.
const BASE_URL = 'https://raw.githubusercontent.com/efdevcon/dc8-photos/main/'

/** The folders of the Devcon 8 photo Drive, in order. A photo can be in several. */
const CATEGORIES = ['day-1', 'day-2', 'day-3', 'day-4', 'creative', 'closing'] as const
type Category = (typeof CATEGORIES)[number]
type Filter = Category | 'all'

const PHOTOS: (GalleryPhoto & { categories: Category[] })[] = (manifest as [string, number, number, Category[]][]).map(
  ([path, width, height, categories]) => ({
    src: `${BASE_URL}${path.split('/').map(encodeURIComponent).join('/')}`,
    width,
    height,
    categories,
  })
)

/** Only categories that have photos get a chip. */
const AVAILABLE = CATEGORIES.filter(c => PHOTOS.some(p => p.categories.includes(c)))

const chip = (active: boolean) =>
  `inline-flex items-center gap-[6px] min-h-[36px] rounded-full px-[16px] py-[8px] text-[14px] font-bold leading-none whitespace-nowrap transition-colors ${
    active
      ? 'bg-[#7235ed] text-[#f9f8fa]'
      : 'bg-white/80 text-[#1a0d33] outline outline-1 outline-[rgba(34,17,68,0.1)] hover:bg-white'
  }`

export default function PhotosPage() {
  const t = useTranslations('home.photos')
  const [filter, setFilter] = useState<Filter>('all')

  // The chosen category is kept in the #hash (the CDN cache ignores query strings), so
  // a link like /photos/#day-2 opens on that day.
  useEffect(() => {
    const fromHash = () => {
      const hash = window.location.hash.slice(1)
      setFilter((AVAILABLE as readonly string[]).includes(hash) ? (hash as Category) : 'all')
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [])

  const choose = (next: Filter) => {
    setFilter(next)
    const url = `${window.location.pathname}${window.location.search}${next === 'all' ? '' : `#${next}`}`
    window.history.replaceState(window.history.state, '', url)
  }

  const photos = useMemo(
    () => (filter === 'all' ? PHOTOS : PHOTOS.filter(p => p.categories.includes(filter))),
    [filter]
  )
  const label = (c: Filter) => t(`categories.${c}`)

  return (
    <Page theme={themes['tickets']} withHero darkFooter>
      <PageHero
        className={`${css['hero-no-side-gradient']} !mb-0`}
        titleClassName={css['hero-title']}
        heroBackground={HeroBackground}
        path={[]}
        title={t('title')}
      />

      <div className="section pt-8 pb-16">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div role="group" aria-label={t('filter_label')} className="flex flex-wrap gap-2">
            {(['all', ...AVAILABLE] as Filter[]).map(c => {
              const count = c === 'all' ? PHOTOS.length : PHOTOS.filter(p => p.categories.includes(c)).length
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={filter === c}
                  onClick={() => choose(c)}
                  className={chip(filter === c)}
                >
                  {label(c)}
                  <span className={filter === c ? 'opacity-80' : 'text-[#1a0d33]/50'}>{count}</span>
                </button>
              )
            })}
          </div>
          <a
            href={DEVCON_8_PHOTOS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[14px] font-bold text-[#7235ed] hover:underline"
          >
            {t('drive_link')}
            <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} />
          </a>
        </div>
        <PhotoGallery
          key={filter}
          photos={photos}
          alt={t('image_alt')}
          label={filter === 'all' ? undefined : label(filter)}
        />
      </div>
    </Page>
  )
}

export async function getStaticProps() {
  return { props: {} }
}
