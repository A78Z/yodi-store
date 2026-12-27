// Produits FICTIFS pour les previews et les tests automatiques.
const products = [
  ["Huile Barbe Démo", "huile", "huile-barbe", 8000, 15, 20],
  ["Huile Pousse Démo", "huile", "huile-cheveux", 9500, 0, 12],
  ["Huile Locks Démo", "huile", "huile-cheveux", 8000, 5, 3],
  ["Baume Barbe Démo", "baume", "baume-barbe", 7000, 10, 15],
  ["Baume Capillaire Démo", "baume", "baume-pour-cheveux", 8000, 0, 30],
  ["Savon Doux Démo", "savon", undefined, 3500, 20, 40],
  ["Tisane du Soir Démo", "tisane", "detox", 5000, 0, 25],
  ["Crème Éclat Démo", "bain-corps", undefined, 6500, 5, 12],
  ["Gommage Karité Démo", "bain-corps", undefined, 5500, 0, 0],
  ["Lait de Corps Démo", "bain-corps", undefined, 7500, 0, 10, false],
  ["Huile Sèche Démo", "huile", undefined, 10000, 25, 18],
];

export const testProducts = products.map(([title, category, subCategory, price, discount, stock, disponible = true], index) => ({
  key: String(index + 1).padStart(24, "a"),
  title, category, subCategory, price, discount, stock, disponible,
  imageUrl: `/gallery/refonte/soin-${String(index + 1).padStart(2, "0")}.jpg`,
  description: "Produit fictif, présent uniquement pour tester la boutique.",
  benefits: ["Exemple de bénéfice"], usage: "Exemple de conseil d’utilisation.", isFeatured: false,
}));
export const testCurrency = { name: "dollar", rate: 562.33 };
