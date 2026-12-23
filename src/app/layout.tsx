import type { Metadata } from "next";
import { Geist_Mono, Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LAUE — Make Your Voice Heard",
    template: "%s | LAUE",
  },
  description:
    "An international civic technology platform where ordinary people share daily societal problems, transforming individual voices into organized collective insights.",
  openGraph: {
    title: "LAUE — International Civic Intelligence Platform",
    description:
      "A place to share the problems affecting your community. Together, we make the issues that matter harder to overlook.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakarta.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-white text-neutral-950 antialiased selection:bg-blue-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
