import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  title: "PruneTheBill by Meterline — Cut Your LLM API Bill Without Guessing",
  description:
    "Audit your monthly LLM API spend across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI, and Groq using verified rates.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
