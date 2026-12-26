import { LANDING_ROUTES } from "@/constants/routes";
import { headerContent, navigation } from "@/content/LandingPanel";
import { FOOTER_DATA } from "@/content/LandingPanel/footer";

/**
 * Main header navigation items.
 */
export const navigationConfig = navigation;

/**
 * Header button configuration.
 */
export const headerCtaConfig = {
  book: { label: headerContent.book, href: LANDING_ROUTES.book },
} as const;

/**
 * Footer grouped navigation columns.
 */
export const footerNavigationConfig = FOOTER_DATA.columns;
