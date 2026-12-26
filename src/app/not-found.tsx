import type { Metadata } from "next";
import LandingLayout from "./LandingPanel/layout";
import NotFound from "@/components/NotFound/NotFound";
import { LANDING_ROUTES } from "@/constants/routes";
import { notFoundContent } from "@/content/LandingPanel/notFound";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
  return (
    <LandingLayout>
      <NotFound
        title={notFoundContent.title}
        text={notFoundContent.text}
        button={{ label: notFoundContent.button, href: LANDING_ROUTES.home }}
        organ="knee"
      />
    </LandingLayout>
  );
}
