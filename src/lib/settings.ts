import { prisma } from "./prisma";

export const DEFAULT_LESSON_COMMISSION = 10;
export const DEFAULT_PASSIT_COMMISSION = 7;
export const DEFAULT_BUILDIT_COMMISSION = 20;

export async function getSetting(key: string) {
  const row = await prisma.platformSetting.findUnique({ where: { key } });
  return row?.value ?? null;
}

export async function getNumberSetting(key: string, fallback: number) {
  const v = await getSetting(key);
  if (v == null) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export async function getCommissionSettings() {
  const [lessonRate, passitRate, lessonsEnabled, passitEnabled, builditRate, builditEnabled] = await Promise.all([
    getNumberSetting("lesson_commission_percent", DEFAULT_LESSON_COMMISSION),
    getNumberSetting("passit_commission_percent", DEFAULT_PASSIT_COMMISSION),
    getSetting("lessons_monetization_enabled"),
    getSetting("passit_monetization_enabled"),
    getNumberSetting("buildit_commission_percent", DEFAULT_BUILDIT_COMMISSION),
    getSetting("buildit_monetization_enabled"),
  ]);
  return {
    lessonCommissionPercent: Math.min(100, Math.max(0, lessonRate)),
    passitCommissionPercent: Math.min(100, Math.max(0, passitRate)),
    lessonsMonetizationEnabled: lessonsEnabled !== "false",
    passitMonetizationEnabled: passitEnabled !== "false",
    builditCommissionPercent: Math.min(100, Math.max(0, builditRate)),
    builditMonetizationEnabled: builditEnabled !== "false",
  };
}

export function calcCommission(amountDa: number, percent: number) {
  const safeAmount = Math.max(0, Math.round(amountDa));
  const safePercent = Math.min(100, Math.max(0, percent));
  const commissionDa = Math.round((safeAmount * safePercent) / 100);
  const sellerNetDa = safeAmount - commissionDa;
  return { amountDa: safeAmount, commissionRate: safePercent, commissionDa, sellerNetDa };
}
