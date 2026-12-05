import type { Metadata } from "next";
import { ClientProvider } from "./provider";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cutroom: generate and edit video by describing it",
  description: "Generate clips with camera moves, then edit any video in plain English.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClientProvider>
      <body>
        <Navbar />
        <main>{children}</main>
      </body>
    </ClientProvider>
  );
}
