"use client";

import { Home, LayoutGrid, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import styles from "./Footer.module.css";

const Footer = () => {
  const pathname = usePathname();
  const params = useParams();

  const links = [
    { href: "/", label: "Boutique", accessibleLabel: "Boutique, tous les produits", Icon: Home, active: pathname === "/" },
    {
      href: "/categories",
      label: "Rayons",
      accessibleLabel: "Rayons de la boutique",
      Icon: LayoutGrid,
      active: pathname === "/categories" || Boolean(params.category),
    },
    {
      href: "/panier",
      label: "Panier",
      accessibleLabel: "Mon panier",
      Icon: ShoppingBag,
      active: pathname === "/panier",
    },
  ];

  return (
    <nav className={styles.bar} aria-label="Navigation principale du bas">
      <ul className={styles.links}>
        {links.map(({ href, label, accessibleLabel, Icon, active }) => (
          <li key={label}>
            <Link
              href={href}
              className={styles.link}
              aria-label={accessibleLabel}
              aria-current={active ? (pathname === href ? "page" : "location") : undefined}
            >
              <Icon className={styles.icon} aria-hidden="true" strokeWidth={1.6} />
              <span>{label}</span>
              {active && <span className={styles.marker} aria-hidden="true" />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default Footer;
