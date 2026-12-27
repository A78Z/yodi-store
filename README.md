# Boutique Yodi-K

Catalogue Next.js : le client choisit, puis commande sur WhatsApp. Pas de compte, pas
d'e-mail, pas de paiement en ligne.

```bash
npm run dev        # développement (MONGO_URI_IBYTRADE_GOAPI dans .env)
npm test           # tests unitaires
npm run build && npm run test:e2e   # parcours complet, base en mémoire, WhatsApp intercepté
```

- Identité (couleurs, titres, boutons, fond) : `app/globals.css`, seule source.
- Mouvements (photo qui s'ouvre, ajout au panier) : `lib/motion.ts`.
- Numéros et lien WhatsApp : `lib/site.ts`.
- Lien avec l'admin, sauvegarde et retour arrière : `ADMIN_HANDOFF.md`.
