import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#102b23",
};

export const metadata: Metadata = {
  title: "Alvo | Gestão de atletas de tiro com arco",
  description: "Acompanhe atletas, treinos e resultados de tiro com arco.",
  manifest: "/manifest.webmanifest",
  applicationName: "Alvo",
  appleWebApp: { capable: true, title: "Alvo", statusBarStyle: "default" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
