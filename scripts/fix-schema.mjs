import fs from 'fs';
let s = fs.readFileSync('prisma/schema.prisma','utf8');
s = s.replace(/datasource db\s*\{[\s\S]*?\}\s*/m, 'datasource db {\n  provider = "postgresql"\n  url      = env("DATABASE_URL")\n}\n\n');
fs.writeFileSync('prisma/schema.prisma', s);
console.log('ok');
