import type { FooterColumn } from "@/lib/landing.types";
import { LANDING_ROUTES } from "@/constants/routes";

export const FOOTER_DATA = {
  heading: "Feeling unwell? Start with a time that works.",
  button: "Find a doctor",
  buttonHref: LANDING_ROUTES.book,
  emergency: "In an emergency, don’t book online. Call 112.",
  emailLabel: "Email us",
  columns: [
    {
      title: "Patients",
      links: [
        { label: "Book a visit", href: LANDING_ROUTES.book },
        { label: "How a visit goes", href: LANDING_ROUTES.visit },
        { label: "Questions", href: LANDING_ROUTES.faq },
      ],
    },
    {
      title: "Hospitals",
      links: [{ label: "Join MediCare", href: LANDING_ROUTES.hospitals }],
    },
  ] satisfies FooterColumn[],
} as const;
