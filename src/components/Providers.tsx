"use client";
import { I18nProvider } from "@/lib/i18n";
import { GlowCursor } from "@/components/GlowCursor";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <GlowCursor />
      {children}
    </I18nProvider>
  );
}
