import type { ReactNode } from "react";
import Link from "next/link";
import { Siren } from "lucide-react";
import Button from "@/components/Button/Button";
import Container from "@/components/Container/Container";
import OrganView from "@/components/OrganView/OrganView";
import type { FooterColumn } from "@/lib/landing.types";

interface FooterProps {
  brand: ReactNode;
  heading: string;
  action: { label: string; href: string };
  emergency: string;
  groups: readonly FooterColumn[];
  email?: { label: string; address: string };
  copyright: string;
}

export default function Footer({ brand, heading, action, emergency, groups, email, copyright }: FooterProps) {
  return (
    <footer className="relative overflow-hidden bg-garnet-deep bg-[radial-gradient(60rem_40rem_at_78%_30%,#8a2744,transparent)] text-white">
      <OrganView
        organ="heart"
        className="absolute -right-[22%] top-10 aspect-square w-[78%] opacity-35 sm:-right-[8%] sm:w-[54%] sm:opacity-100 lg:-top-6 lg:w-[46%]"
      />
      <Container className="relative pb-10 pt-24 sm:pt-32">
        <h2 className="max-w-[12ch] text-display font-medium text-balance">{heading}</h2>
        <Button href={action.href} variant="light" className="mt-9">
          {action.label}
        </Button>
        <p className="mt-10 flex max-w-xs items-start gap-3 font-medium text-gold">
          <Siren size={22} aria-hidden className="mt-0.5 shrink-0" />
          {emergency}
        </p>
        <div className="mt-20 grid gap-10 border-t border-white/20 pt-10 sm:grid-cols-[1.6fr_1fr_1fr]">
          <div>{brand}</div>
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="font-semibold">{group.title}</p>
              <ul className="mt-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="inline-block py-2 text-white/80 transition-colors hover:text-gold">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-x-8 gap-y-2 text-[0.9375rem] text-white/75">
          <p>{copyright}</p>
          {email && (
            <a href={`mailto:${email.address}`} className="underline underline-offset-4 hover:text-gold">
              {email.label}: {email.address}
            </a>
          )}
        </div>
      </Container>
    </footer>
  );
}
