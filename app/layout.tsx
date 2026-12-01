import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";

const display = Barlow_Condensed({ subsets: ["latin"], weight: ["700", "800"], style: ["normal", "italic"], variable: "--font-display" });
const body = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "A.E. Avacalhados | Sócio-Torcedor Oficial",
  description: "Seja sócio do A.E. Avacalhados. Carteirinha digital e mensalidade por Pix.",
  icons: { icon: "/escudo.jpg", apple: "/escudo.jpg" },
};
export const viewport: Viewport = { themeColor: "#0f1a3d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body>{children}<BottomNav /></body>
    </html>
  );
}
