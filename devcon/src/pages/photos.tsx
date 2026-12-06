import React from 'react'
import Page from 'components/common/layouts/page'
import { PageHero } from 'components/common/page-hero'
import { useTranslations } from 'next-intl'
import themes from './themes.module.scss'
import HeroBackground from './ecosystem-program/hero-bg.png'
import css from './ecosystem-program/ecosystem-program.module.scss'
import { PhotoGallery, GalleryPhoto } from 'components/domain/photos/PhotoGallery'
import manifest from 'data/dc8-photos.json'

// Photos live in github.com/efdevcon/dc8-photos; regenerate the manifest with
// scripts/dc8-photos-manifest.py when photos are added.
const BASE_URL = 'https://raw.githubusercontent.com/efdevcon/dc8-photos/main/'

const PHOTOS: GalleryPhoto[] = (manifest as [string, number, number][]).map(([file, width, height]) => ({
  src: `${BASE_URL}${encodeURIComponent(file)}`,
  width,
  height,
}))

export default function PhotosPage() {
  const t = useTranslations('home.photos')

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
        <p className="mb-6 text-[16px] font-bold text-[#1a0d33]/70">{t('count', { count: PHOTOS.length })}</p>
        <PhotoGallery photos={PHOTOS} alt={t('image_alt')} />
      </div>
    </Page>
  )
}

export async function getStaticProps() {
  return { props: {} }
}
