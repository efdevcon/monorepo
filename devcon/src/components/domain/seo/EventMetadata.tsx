import React from 'react'

interface EventMetadataProps {
  title: string
  description: string
  image: string
}

export function EventMetadata(props: EventMetadataProps) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: props.title,
    description: props.description,
    startDate: '2027-10-12',
    endDate: '2027-10-14',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: 'CCL – Lisbon Congress Centre',
      sameAs: 'https://www.ccl.pt/',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Praça das Indústrias 1',
        addressLocality: 'Lisbon',
        postalCode: '1300-307',
        addressCountry: 'PT',
      },
    },
    image: [props.image],
    organizer: {
      '@type': 'Organization',
      name: 'Ethereum Foundation',
      url: 'https://ethereum.foundation/',
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
      key="event-jsonld"
    />
  )
}
