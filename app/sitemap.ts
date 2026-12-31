import { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'
import { getVisibleUnivers } from '@/lib/catalog'
import { connectDB } from '@/lib/db'
import ProductModel from '@/lib/models/product'
import { productHref } from '@/lib/pricing'

// Calculé à la demande : reflète toujours les catégories visibles en base.
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL
  const currentDate = new Date().toISOString().split('T')[0]

  // Pages statiques principales
  const staticPages = [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: 'daily' as const,
      priority: 1.0,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/conditions-de-vente`,
      lastModified: currentDate,
      changeFrequency: 'yearly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/mentions-legales`,
      lastModified: currentDate,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    },
  ]

  // Catégories et sous-catégories visibles uniquement (≥ 1 produit actif)
  const univers = await getVisibleUnivers().catch((error) => {
    console.error('Error fetching visible categories for sitemap:', error)
    return []
  })
  const categories = univers.flatMap((u) => [
    u.slug,
    ...u.subcategories.map((s) => `${u.slug}/${s.slug}`),
  ])
  const categoryPages = [
    { url: `${baseUrl}/categories`, lastModified: currentDate, changeFrequency: 'weekly' as const, priority: 0.9 },
    ...categories.map((category) => ({
      url: `${baseUrl}/${category}`,
      lastModified: currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
  ]

  // Les fiches produits : ce sont elles que les clients cherchent sur Google.
  const productPages = await connectDB()
    .then(() => ProductModel.find({ disponible: { $ne: false } }).select('category subCategory updatedAt')
      .lean<{ _id: unknown; category: string; subCategory?: string; updatedAt?: Date }[]>())
    .then((products) => products.map((product) => ({
      url: new URL(productHref(product), baseUrl).href,
      lastModified: product.updatedAt ?? currentDate,
      changeFrequency: 'weekly' as const,
      priority: 1.0,
    })))
    .catch((error) => {
      console.error('Error fetching products for sitemap:', error)
      return []
    })

  return [...staticPages, ...categoryPages, ...productPages]
}
