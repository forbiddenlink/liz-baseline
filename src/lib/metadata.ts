import type { Metadata } from "next";
import { siteUrl } from "./site";

// Separate from layout.tsx so tests can read it without loading next/font,
// which only works inside the Next.js compiler.
export const siteMetadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  alternates: { canonical: "/" },
  title: "App",
  description: "Built from liz-baseline template.",
};
