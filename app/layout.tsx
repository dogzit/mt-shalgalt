import type { Metadata } from "next";
import { Caveat, Golos_Text } from "next/font/google";
import { AppProvider } from "@/components/AppProvider";
import "./globals.css";

// Golos is drawn for Cyrillic; cyrillic-ext carries the Mongolian Ө ө Ү ү.
const golos = Golos_Text({ variable: "--font-golos", subsets: ["latin", "cyrillic", "cyrillic-ext"] });
// Only for the teacher's red-pen marks.
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "МТ шалгалт — 3-р сургууль",
  description: "Нийслэлийн ЕБ-ын 3 дугаар сургуулийн Мэдээллийн технологийн шалгалт ба үнэлгээний систем",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn" className={`${golos.variable} ${caveat.variable} antialiased`}>
      <body className="min-h-screen graph">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
