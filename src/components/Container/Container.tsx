import type { ElementType, HTMLAttributes } from "react";
import { themeConfig } from "@/config/landingpanel/theme.config";
import { cn } from "@/lib/utils";

export type ContainerSize = "md" | "lg" | "xl";

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  size?: ContainerSize;
  as?: ElementType;
}

const sizeClasses: Record<ContainerSize, string> = {
  md: "max-w-3xl",
  lg: "max-w-5xl",
  xl: "max-w-[84rem]",
};

/** Shared page-width container. */
export default function Container({
  size = themeConfig.defaultContainerSize,
  as: Component = "div",
  className,
  ...props
}: ContainerProps) {
  return <Component className={cn("mx-auto w-full px-5 sm:px-8 lg:px-12", sizeClasses[size], className)} {...props} />;
}
