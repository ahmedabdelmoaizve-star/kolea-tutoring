import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { LogoIntro } from "@/components/LogoIntro";

export const metadata: Metadata = {
  title: "EduPlus | Pôle Universitaire de Koléa",
  description:
    "Plateforme d'entraide académique pour les étudiants du Pôle Universitaire de Koléa.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <body>
        <Providers>
          <LogoIntro />
          {children}
        </Providers>
      </body>
    </html>
  );
}
