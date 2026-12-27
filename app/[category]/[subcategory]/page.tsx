import React from "react";
import { notFound } from "next/navigation";
import { getProductPage } from "@/lib/product-query";
import { getVisibleUnivers, isKnownSubCategory, subCategoryLabel } from "@/lib/catalog";

export const dynamic = "force-dynamic";
import ProductCategory from "@/components/ProductCategory";
import CategoryComingSoon from "@/components/CategoryComingSoon";

const page = async ({
  params,
}: {
  params: Promise<{ category: string; subcategory: string }>;
}) => {
  const { category, subcategory } = await params;

  const [initialData, univers] = await Promise.all([
    getProductPage(new URLSearchParams({ category, subCategory: subcategory, limit: "8" })),
    getVisibleUnivers().catch((error) => {
      console.error("Error fetching visible categories:", error);
      return null; // en cas d'erreur : comportement d'origine
    }),
  ]);

  // Les anciennes URL qui ont des produits (ex. /huile/cheveux) restent servies.
  const total = initialData.pagination.totalProducts;
  const categoryVisible = univers?.some((u) => u.slug === category);
  if (univers && (!categoryVisible || total === 0)) {
    if (!isKnownSubCategory(category, subcategory) && total === 0) notFound();
    return <CategoryComingSoon title={subCategoryLabel(subcategory)} univers={univers} />;
  }

  return <ProductCategory key={`${category}/${subcategory}`} category={category} title={subCategoryLabel(subcategory)}
    initialData={initialData} subcategories={univers?.find((u) => u.slug === category)?.subcategories ?? []}
    selectedSubcategory={subcategory} sort="newest" />;
};

export default page;
