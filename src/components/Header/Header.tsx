"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import Container from "@/components/Container/Container";
import type { NavItem } from "@/lib/landing.types";

interface HeaderProps {
  brand: ReactNode;
  navigation: readonly NavItem[];
  actions: ReactNode;
  labels: { navigation: string; open: string; close: string };
}

export default function Header({ brand, navigation, actions, labels }: HeaderProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 bg-background">
      <Container className="flex h-18 items-center justify-between gap-6">
        {brand}
        <nav aria-label={labels.navigation} className="hidden items-center gap-8 lg:flex">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="py-3 font-medium text-body transition-colors hover:text-garnet">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {actions}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? labels.close : labels.open}
            onClick={() => setOpen(!open)}
            className="grid size-11 cursor-pointer place-items-center rounded-full border border-line lg:hidden"
          >
            {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
        </div>
      </Container>
      {open && (
        <nav
          id="mobile-menu"
          aria-label={labels.navigation}
          className="absolute inset-x-0 top-full border-t border-line bg-background px-5 pb-6 pt-2 shadow-[0_24px_40px_-20px_rgb(61_12_29/0.35)] sm:px-8 lg:hidden"
        >
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block border-b border-line py-4 text-xl font-medium last:border-0"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
