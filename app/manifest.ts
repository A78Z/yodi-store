import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Yodi-K, soins cheveux, barbe et peau',
    short_name: 'Yodi-K',
    description: 'Huiles, baumes et soins du corps Yodi-K, à commander sur WhatsApp au Sénégal et au Canada.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fffcf8',
    theme_color: '#80513f',
    icons: [
      {
        src: '/logo-yodi-k.png',
        sizes: 'any',
        type: 'image/png',
      },
    ],
    categories: ['shopping', 'health', 'beauty'],
    lang: 'fr',
    orientation: 'portrait',
  }
}
