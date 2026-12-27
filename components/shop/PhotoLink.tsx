"use client";

import type { MouseEvent, ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { openWithPhoto } from "@/lib/motion";

// Lien vers une fiche : la photo qu'il contient s'agrandit jusqu'à la page suivante.
export default function PhotoLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (openWithPhoto(event.currentTarget.querySelector("img"), () => router.push(href))) event.preventDefault();
  };
  return <Link href={href} prefetch className={className} onClick={open}>{children}</Link>;
}
