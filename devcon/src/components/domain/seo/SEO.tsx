import React from 'react'
import Head from 'next/head'
// import { useTranslations } from 'next-intl'
import { useRouter } from 'next/router'
import { SITE_URL } from 'utils/constants'
import { usePageContext } from 'context/page-context'
import { EventMetadata } from './EventMetadata'

interface SEOProps {
  title?: string
  description?: string
  imageUrl?: string
  lang?: string
  canonicalUrl?: string
  type?: string
  separator?: string
  author?: {
    name?: string
    url?: string
  }
  // When true, emit `<meta name="robots" content="noindex, nofollow">` so the
  // page is excluded from search engines. Use for in-progress / gated routes.
  noIndex?: boolean
  // Override the site-title suffix appended to composed titles. Past-event
  // pages (the restored SEA speaker/ticket cards) pass their own edition so
  // they don't inherit the current site's branding.
  siteTitle?: string
}

export function SEO(props: SEOProps) {
  const router = useRouter()
  const pageContext = usePageContext()
  const separator = props.separator ?? '—'

  // Pages without their own title get the full edition title; composed titles use a short,
  // edition-neutral suffix so pages about past editions aren't labelled with the next one.
  const globalTitle = 'Devcon IX · Lisbon · 12–14 October 2027'
  const siteName = 'Devcon'
  const suffix = props.siteTitle ?? siteName

  let title = props.siteTitle ?? globalTitle
  if (pageContext?.current?.title && pageContext?.current?.title !== title) {
    title = `${pageContext?.current.title} ${separator} ${suffix}`
  } else if (props.title) {
    title = `${props.title} ${separator} ${suffix}`
  }

  const globalDescription =
    'Devcon, the Ethereum conference for developers, thinkers and makers, comes to Lisbon. 12–14 October 2027 at CCL – Lisbon Congress Centre. Join the waitlist.'
  const globalImage = 'https://devcon.org/lisbon/og.png'

  let description = globalDescription
  if (props.description) {
    description = props.description
  }

  let lang = router?.locale || 'en'
  if (pageContext?.current?.lang) {
    lang = pageContext?.current.lang
  }
  if (props.lang) {
    lang = props.lang
  }

  let image = globalImage
  if (props.imageUrl) {
    image = props.imageUrl
  }

  const locales = ['en', 'hi', 'mr']
  // asPath excludes the locale prefix; strip query/hash and keep the trailing slash (trailingSlash: true)
  const path = (router?.asPath || '/').split(/[?#]/)[0]
  const localizedUrl = (locale: string) => `${SITE_URL}${locale}${path.endsWith('/') ? path : `${path}/`}`
  const currentLocale = locales.includes(lang) ? lang : 'en'
  const url = props.canonicalUrl || localizedUrl(currentLocale)

  return (
    <>
      <Head>
        {/* title={title} titleTemplate={titleTemplate} htmlAttributes={{ lang: lang }}> */}

        {title && <title>{title}</title>}
        <meta name="description" key="description" content={description} />
        <meta name="image" key="image" content={image} />

        <meta property="og:site_name" key="og:site_name" content={siteName} />
        <meta property="og:type" key="og:type" content={props.type ?? 'website'} />
        {url && <meta property="og:url" key="og:url" content={url} />}
        {title && <meta property="og:title" key="og:title" content={title} />}
        {description && <meta property="og:description" key="og:description" content={description} />}
        {image && <meta property="og:image" key="og:image" content={image} />}
        {!props.noIndex && <link rel="canonical" key="canonical" href={url} />}
        {!props.noIndex &&
          locales.map(locale => (
            <link rel="alternate" hrefLang={locale} key={`alternate-${locale}`} href={localizedUrl(locale)} />
          ))}
        {!props.noIndex && <link rel="alternate" hrefLang="x-default" key="alternate-x-default" href={localizedUrl('en')} />}
        {props.author?.name && <link itemProp="name" href={props.author?.name} />}
        {props.author?.url && <link itemProp="url" href={props.author.url} />}

        {props.author?.name ||
          (props.author?.url && (
            <span itemProp="author" itemScope itemType="http://schema.org/Person">
              {props.author?.name && <link itemProp="name" href={props.author?.name} />}
              {props.author?.url && <link itemProp="url" href={props.author.url} />}
            </span>
          ))}

        <meta name="twitter:creator" key="twitter:creator" content="@efdevcon" />
        <meta name="twitter:card" key="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" key="twitter:title" content={title} />
        <meta name="twitter:description" key="twitter:description" content={description} />
        {image && <meta name="twitter:image" key="twitter:image" content={image} />}

        {props.noIndex && <meta name="robots" content="noindex, nofollow" />}

        <meta name="theme-color" content="#000000" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <EventMetadata title={globalTitle} description={globalDescription} image={globalImage} />
      </Head>
    </>
  )
}
