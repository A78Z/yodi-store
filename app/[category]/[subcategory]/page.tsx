import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductPage } from "@/lib/product-query";
import { getVisibleUnivers, isKnownSubCategory, subCategoryLabel } from "@/lib/catalog";
import Department from "@/components/shop/Department";
import EmptyDepartment from "@/components/shop/EmptyDepartment";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ category: string; subcategory: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category, subcategory } = await params;
  return { title: subCategoryLabel(subcategory), alternates: { canonical: `/${encodeURIComponent(category)}/${encodeURIComponent(subcategory)}` } };
}

export default async function SubcategoryPage({ params }: PageProps) {
  const { category, subcategory } = await params;
  const filters = new URLSearchParams({ category, subCategory: subcategory, limit: "24", sort: "newest" });
  const [data, univers] = await Promise.all([getProductPage(filters), getVisibleUnivers()]);
  const entry = univers.find(item => item.slug === category);
  // Les anciennes adresses qui ont des produits (ex. /huile/cheveux) restent servies.
  if (!entry || data.pagination.totalProducts === 0) {
    if (!isKnownSubCategory(category, subcategory) && data.pagination.totalProducts === 0) notFound();
    return <EmptyDepartment title={subCategoryLabel(subcategory)} />;
  }
  return <Department category={category} title={subCategoryLabel(subcategory)} data={data} query={filters.toString()}
    subcategories={entry.subcategories} selected={subcategory} sort="newest" />;
}
