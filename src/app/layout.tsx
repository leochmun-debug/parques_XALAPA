import type { Metadata, Viewport } from "next";
import "./globals.css";
import NoiseOverlay from "../components/NoiseOverlay";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1.0,
  viewportFit: "cover",
  themeColor: "#064e3b",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://parques-xalapa.vercel.app"),
  title: "Parques Xalapa",
  description: "Oferta de parques en Xalapa",
  openGraph: {
    title: "Parques Xalapa",
    description: "Oferta de parques y áreas verdes en Xalapa",
    url: "https://parques-xalapa.vercel.app",
    images: [
      {
        url: "/og_image.jpg",
        width: 1200,
        height: 630,
        alt: "Oferta de Parques en Xalapa",
      },
    ],
    locale: "es_MX",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-full flex flex-col font-andale bg-white text-black antialiased">
        <NoiseOverlay />
        {children}
      </body>
    </html>
  );
}
