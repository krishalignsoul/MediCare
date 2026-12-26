import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import Link from "next/link";
import { themeConfig } from "@/config/landingpanel/theme.config";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "light" | "outlined";
export type ButtonSize = "sm" | "md";

interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

type LinkProps = ButtonStyle & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };
type NativeProps = ButtonStyle & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

const variantStyles: Record<ButtonVariant, string> = {
  primary: "bg-garnet text-white hover:bg-garnet-deep",
  light: "bg-white text-garnet-deep hover:bg-gold",
  outlined: "border border-current text-inherit hover:bg-white/10",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-11 px-5 text-[0.9375rem]",
  md: "min-h-12 px-6 text-base",
};

/** A link when it has an href, a button when it does not. */
export default function Button(props: LinkProps | NativeProps) {
  const {
    variant = themeConfig.defaultButtonVariant,
    size = themeConfig.defaultButtonSize,
    className,
    ...rest
  } = props;
  const classes = cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-colors duration-200 active:scale-[0.98]",
    variantStyles[variant],
    sizeStyles[size],
    className,
  );

  if (rest.href !== undefined) return <Link className={classes} {...rest} href={rest.href} />;
  return <button type="button" className={classes} {...rest} />;
}
