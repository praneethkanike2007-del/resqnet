import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ResQNet AI — Emergency Command Center",
  description:
    "Autonomous Emergency Response & Supply Chain Logistics Swarm — Hackathon Command Center Simulation",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full dark antialiased">
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}
