import type { Metadata } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { ClientProvider } from "./provider";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

// FramePilot landing type: Inter for UI, Instrument Serif for display, JetBrains Mono for timecode/labels.
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-serif" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "FramePilot: generate the shot, direct the cut",
  description: "Generate clips with camera moves, then edit any video by describing the change.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClientProvider>
      <body className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
        <Navbar />
        <main>{children}</main>
      </body>
    </ClientProvider>
  );
}
