import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Worklin — Find work. Find your people.",
  description: "A simple place for job seekers and employers to connect.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
