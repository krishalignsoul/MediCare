import Link from "next/link";
import { siteConfig } from "@/config/landingpanel/site.config";
import { LANDING_ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

/** The mark is a medical cross cut into the same steps as the stage. */
export default function Brand({ className }: { className?: string }) {
  return (
    <Link href={LANDING_ROUTES.home} className={cn("inline-flex min-h-11 items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0">
        <path fill="currentColor" d="M11 1h10v5h5v5h5v10H21v10H11V21H1V11h10z" />
      </svg>
      <span className="text-[1.375rem] font-bold tracking-[-0.045em]">{siteConfig.name}</span>
    </Link>
  );
}
