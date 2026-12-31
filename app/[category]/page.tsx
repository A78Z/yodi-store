import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductPageOnce } from "@/lib/product-query";
import { categoryDescription } from "@/lib/seo";
import { categoryLabel, getVisibleUnivers, isKnownCategory } from "@/lib/catalog";
import Department, { isSort } from "@/components/shop/Department";
import EmptyDepartment from "@/components/shop/EmptyDepartment";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ soin?: string; tri?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  const { products } = await getProductPageOnce(new URLSearchParams({ category, limit: "24", sort: "newest" }).toString()).catch(() => ({ products: [] }));
  return { title: categoryLabel(category), description: categoryDescription(products), alternates: { canonical: `/${encodeURIComponent(category)}` } };
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const [{ category }, choice] = await Promise.all([params, searchParams]);
  const entry = (await getVisibleUnivers()).find(item => item.slug === category);
  if (!entry) {
    if (!isKnownCategory(category)) notFound();
    return <EmptyDepartment title={categoryLabel(category)} />;
  }
  const selected = entry.subcategories.find(sub => sub.slug === choice.soin)?.slug ?? null;
  const sort = isSort(choice.tri) ? choice.tri! : "newest";
  const filters = new URLSearchParams({ category, limit: "24", sort });
  if (selected) filters.set("subCategory", selected);
  return <Department category={category} title={entry.title} data={await getProductPageOnce(filters.toString())} query={filters.toString()}
    subcategories={entry.subcategories} selected={selected} sort={sort} />;
}
