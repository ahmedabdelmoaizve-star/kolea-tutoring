export const PASSIT_LEVELS = [
  "1 PREPA",
  "2 PREPA",
  "TRONC COMMUN",
  "1 MASTER",
  "2 MASTER",
  "DOCTORAT",
] as const;

export const PASSIT_TYPES = [
  "PDF",
  "Handwritten notes",
  "Physical notebook",
  "Summary",
  "Lesson",
  "Exercises with solutions",
  "Other",
] as const;

export const PASSIT_BADGE = "FREE – DONATED BY A STUDENT";
export const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB per file
export const MAX_FILES = 3;

export function materialInclude() {
  return {
    owner: { select: { id: true, firstName: true, lastName: true, institution: true, academicYear: true, photoUrl: true } },
    subject: { select: { id: true, slug: true, nameFr: true, nameAr: true } },
    files: { select: { id: true, url: true, fileName: true, mimeType: true } },
    _count: { select: { requests: true } },
  } as const;
}
