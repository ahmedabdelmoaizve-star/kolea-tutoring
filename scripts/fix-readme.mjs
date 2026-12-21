import fs from 'fs';
let s = fs.readFileSync('README.md','utf8');
s = `# Koléa Tutorat — Pôle Universitaire de Koléa

Plateforme web complète (FR/AR) pour connecter les étudiants et les tuteurs du Pôle Universitaire de Koléa.

## Fonctionnalités
- Authentification (étudiant / enseignant / admin), rôles et routes protégées
- Inscription enseignant avec relevé de notes (PDF/image), validation admin obligatoire
- Dashboard étudiant: choix des modules, recherche de profs, réservation (CCP/BaridiMob)
- Dashboard enseignant: profil, réseaux sociaux, annonces, demandes
- Dashboard admin: statistiques, validation enseignants, gestion utilisateurs/annonces
- Bilingue FR/AR avec RTL

## Comptes démo
- Admin: \`admin@kolea.dz\` / \`Admin@12345\`
- Profs démo: \`mohamed.benali@kolea.dz\` / \`Prof@1234\` (et amina.hadj / yasmine.kaci / sara.mansouri @kolea.dz)

## Lancer en local
1. Installer:
\`\`\`bash
npm install
\`\`\`
2. Configurer \`.env\` (PostgreSQL):
\`\`\`env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require"
AUTH_SECRET="un-secret-long-aleatoire"
ADMIN_EMAIL="admin@kolea.dz"
ADMIN_PASSWORD="Admin@12345"
\`\`\`
3. Créer la base + seed:
\`\`\`bash
npx prisma db push
node prisma/seed.js
node scripts/seed-teachers.mjs
\`\`\`
4. Démarrer:
\`\`\`bash
npm run dev
# ou
npm run build && npm run start
\`\`\`

## Déploiement (Vercel + PostgreSQL) — recommandé
1. Créer une base PostgreSQL gratuite (Neon ou Supabase) et copier \`DATABASE_URL\`.
2. Pousser ce projet sur GitHub.
3. Sur Vercel: **New Project** -> importer le repo.
4. Ajouter les variables d'environnement:
   - \`DATABASE_URL\`
   - \`AUTH_SECRET\`
   - \`ADMIN_EMAIL\`
   - \`ADMIN_PASSWORD\`
5. Deploy.
6. Après le 1er deploy, exécuter une fois (depuis ton PC avec la même DATABASE_URL):
\`\`\`bash
npx prisma db push
node prisma/seed.js
node scripts/seed-teachers.mjs
\`\`\`

> Note: les uploads locaux (photos/relevés) sont stockés sur le disque. Pour une prod durable sur Vercel, brancher un stockage S3/Supabase Storage.

## Partage LAN (sans hébergement)
PC serveur:
\`\`\`powershell
npm.cmd run start
\`\`\`
Puis ouvrir: \`http://<IP-DU-PC>:3000\` (ex: http://192.168.100.40:3000). QR: \`/qr-lan.png\`.
`;
fs.writeFileSync('README.md', s);
console.log('ok');
