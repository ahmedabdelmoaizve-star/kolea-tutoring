export const INSTITUTIONS = [
  "École Nationale Supérieure de Management (ENSM)",
  "École Supérieure des Sciences Commerciales (ESSC)",
  "École des Hautes Études Commerciales (EHEC)",
  "École Nationale Supérieure Vétérinaire (ENSV)",
  "École Supérieure de Gestion et d'Économie Numérique (ESGEN)",
  "Institut National Supérieur de Management de la Santé (INSM)",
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
  "L1",
  "L2",
  "L3",
  "M1",
  "M2",
  "Ingénieur 1",
  "Ingénieur 2",
  "Ingénieur 3",
  "Ingénieur 4",
  "Ingénieur 5",
  "Doctorat",
] as const;
