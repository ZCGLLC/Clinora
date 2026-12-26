import type { MetadataRoute } from "next";

const paths = [
  "",
  "/clinics",
  "/professionals",
  "/opportunities",
  "/how-it-works",
  "/earnings-calculator",
  "/for-clinics",
  "/for-practitioners",
  "/trust",
  "/legal/privacy",
  "/legal/terms",
  "/legal/cookies",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({
    url: path || "/",
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.7,
  }));
}
