import type { Metadata } from "next";
import { Orbitron, Share_Tech_Mono } from "next/font/google";
import "./globals.css";
import { UndergroundProvider } from "@/lib/store";
import { Nav } from "@/components/Nav";

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
});

const shareTech = Share_Tech_Mono({
  variable: "--font-share-tech",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "The Underground",
  description: "A cyberpunk game den — chess, checkers, tetris, and the Neon Dungeon.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${orbitron.variable} ${shareTech.variable} h-full antialiased`}>
      <body className="scanlines min-h-full flex flex-col">
        <UndergroundProvider>
          <Nav />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
          <footer className="border-t border-neon-cyan/20 py-4 text-center text-xs uppercase tracking-widest text-muted">
            the underground // members only
          </footer>
        </UndergroundProvider>
      </body>
    </html>
  );
}
