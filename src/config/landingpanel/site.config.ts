/**
 * Centralized MediCare site configuration.
 */
export const siteConfig = {
  name: "MediCare",
  title: "Book a doctor near you",
  description:
    "Compare hospitals near you, pick a verified doctor, book an open time and follow your queue number live.",
  copyright: "© 2026 MediCare. A BCA college project.",
  contact: {
    email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim(),
  },
} as const;

export type SiteConfig = typeof siteConfig;
