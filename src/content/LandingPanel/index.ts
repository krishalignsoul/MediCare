import type { NavItem } from "@/lib/landing.types";
import { LANDING_ROUTES } from "@/constants/routes";

export const navigation: NavItem[] = [
  { label: "Book a visit", href: LANDING_ROUTES.book },
  { label: "How a visit goes", href: LANDING_ROUTES.visit },
  { label: "For hospitals", href: LANDING_ROUTES.hospitals },
  { label: "Questions", href: LANDING_ROUTES.faq },
];

export const headerContent = {
  primary: "Main menu",
  book: "Find a doctor",
  open: "Open menu",
  close: "Close menu",
  skip: "Skip to the page",
} as const;
