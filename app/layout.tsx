import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { HandShapes } from "@/components/Hand";
import { WhoProvider } from "@/components/Who";
import { me } from "@/lib/me";
import "./globals.css";

const face = localFont({ src: "./fonts/Ysabeau.woff2", weight: "1 1000", variable: "--face" });

export const metadata: Metadata = {
  metadataBase: new URL("https://eventup-frontend.vercel.app"),
  title: { default: "EventUp, what's on from sunset to sunrise", template: "%s | EventUp" },
  description: "Find something to go to tonight, and join in with live polls and questions while you're there.",
};
export const viewport: Viewport = { themeColor: "#0a0e22" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The pages say what is wrong if the database can't be reached. The frame around them still shows.
  const who = await me().catch(() => null);
  return (
    <html lang="en" data-scroll-behavior="smooth" className={face.variable}>
      <body>
        <HandShapes />
        <a className="skip" href="#main">Skip to content</a>
        <WhoProvider who={who}>
          <header className="header">
            <nav aria-label="Main">
              <Link href="/#dates">By date</Link>
              <Link href="/new">Add an event</Link>
              {who ? <Link href="/you">{who.name}</Link> : <Link href="/sign-in">Sign in</Link>}
            </nav>
            <Link className="brand" href="/" aria-label="EventUp, home">EventUp</Link>
          </header>
          <main id="main">{children}</main>
        </WhoProvider>
      </body>
    </html>
  );
}
