# Liens entre la boutique et l'admin

Les parties 1 à 3 décrivaient les e-mails « Bientôt disponible » (Resend). Elles sont
retirées : la boutique n'envoie plus d'e-mail et n'a plus de comptes clients. « Me
prévenir » ouvre WhatsApp avec un message prêt.

- Aucune donnée n'a été supprimée : `users`, `orders`, `verifications` et
  `emailnotifications` restent dans la base. **`users` sert à la connexion de l'admin.**
- La boutique n'utilise plus `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME`,
  `NEXTAUTH_SECRET` ni `NEXTAUTH_URL`. Les garder sur le projet Vercel de la boutique tant
  qu'un retour arrière est possible. L'admin, lui, a toujours besoin de ses `NEXTAUTH_*`.

## Partie 4 — Demandes de commande WhatsApp (à brancher dans l'admin)

Depuis la refonte, le client commande sans compte. Chaque demande est enregistrée dans la collection **`whatsapp_requests`** (modèle : `lib/models/whatsappRequest.ts`).

- **Ce n'est pas une vente.** Ne jamais l'additionner au chiffre d'affaires : `orders` reste la seule source des ventes.
- `status` vaut `whatsapp_a_confirmer`, à afficher « WhatsApp, à confirmer ».
- Montants en FCFA, recalculés depuis la base au moment de la demande : `products[].unitPrice`, `products[].lineTotal`, `productsTotal`.
- `shippingCost` vaut `null` tant que la livraison n'est pas confirmée. `currency` est seulement la devise affichée au client.
- Contact : `phone` (+221 ou +1), `address`, `deliveryCountry`, et `customerName`, `note` facultatifs.
- Une demande enregistrée ne prouve pas que le client a appuyé sur « envoyer » dans WhatsApp. À l'inverse, un message peut arriver sans demande en base.

Lister les dernières : `db.whatsapp_requests.find().sort({ createdAt: -1 }).limit(50)`

## Partie 5 — Revenir en arrière

1. **Le site** : dans Vercel, Deployments, choisir la version précédente puis « Instant Rollback ». La refonte ne modifie aucune donnée existante : l'ancien site refonctionne tel quel.
2. **La base**, seulement si des données ont été abîmées. Simulation (n'écrit rien) :
   `node --env-file=.env scripts/db/restore.mjs --dossier=<sauvegarde> --base=yodi`
   Puis la même commande avec `--confirmer=yodi` pour écrire. Le script ne supprime jamais rien.
3. Nouvelle sauvegarde (lecture seule) : `node --env-file=.env scripts/db/backup.mjs`

Les sauvegardes contiennent des données personnelles : ne jamais les mettre dans git.

## Bases et previews

Toute preview Vercel lit et écrit dans la base `yodi_test` (produits fictifs), jamais dans la vraie : voir `lib/db-name.ts`.
