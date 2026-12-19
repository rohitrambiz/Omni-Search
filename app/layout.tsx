import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "OmniSearch", description: "One workspace for search, AI models and tools." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
