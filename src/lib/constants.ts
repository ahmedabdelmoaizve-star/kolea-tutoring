export const INSTITUTIONS = [
  "École Supérieure des Sciences Commerciales (ESSC)",
  "École des Hautes Études Commerciales (EHEC)",
  "École Supérieure de Gestion et d'Économie Numérique (ESGEN)",
  "École Nationale Supérieure de Statistique et d'Économie Appliquée (ENSSEA, Koléa)",
] as const;

export const SUBJECTS = [
  { slug: "analyse", nameFr: "Analyse", nameAr: "التحليل" },
  { slug: "algebre", nameFr: "Algèbre", nameAr: "الجبر" },
  { slug: "comptabilite", nameFr: "Comptabilité", nameAr: "المحاسبة" },
  { slug: "economie", nameFr: "Économie", nameAr: "الاقتصاد" },
  { slug: "analyse-financiere", nameFr: "Analyse financière", nameAr: "التحليل المالي" },
  { slug: "probabilite", nameFr: "Probabilité", nameAr: "الاحتمالات" },
  { slug: "statistiques", nameFr: "Statistiques", nameAr: "الإحصاء" },
] as const;

export const ACADEMIC_YEARS = [
  "1 PREPA",
  "2 PREPA",
  "TRONC COMMUN",
  "1 MASTER",
  "2 MASTER",
  "DOCTORAT",
] as const;
