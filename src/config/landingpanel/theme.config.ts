import type { ButtonSize, ButtonVariant } from "@/components/Button/Button";
import type { ContainerSize } from "@/components/Container/Container";
import type { OrganName } from "@/lib/landing.types";

interface ThemeConfig {
  defaultButtonVariant: ButtonVariant;
  defaultButtonSize: ButtonSize;
  defaultContainerSize: ContainerSize;
}

/** Used when a page does not pass its own variant or size. Each option is styled in its component file. */
export const themeConfig: ThemeConfig = {
  defaultButtonVariant: "primary",
  defaultButtonSize: "md",
  defaultContainerSize: "xl",
};

export interface OrganTheme {
  /** Centre and edge of the backdrop. */
  glow: string;
  backdrop: string;
  /** Porcelain colour, and the colour of its vessels or folds. */
  glaze: string;
  accent: string;
  /** 1 turns the accent into polished metal. */
  metal: number;
}

/** Colour world of each organ, used by the 3D stage and the speciality picker. */
export const organTheme: Record<OrganName, OrganTheme> = {
  heart: { glow: "#8a2744", backdrop: "#3d0c1d", glaze: "#f4e9dc", accent: "#d9a048", metal: 1 },
  lungs: { glow: "#b9c7e0", backdrop: "#7389b3", glaze: "#eef2f8", accent: "#2d5f9f", metal: 0 },
  eye: { glow: "#16505c", backdrop: "#051c25", glaze: "#f1ebe4", accent: "#b9605c", metal: 0 },
  brain: { glow: "#b9c2a4", backdrop: "#76836a", glaze: "#f3e7dc", accent: "#b06f60", metal: 0 },
  tooth: { glow: "#c98d92", backdrop: "#9b5560", glaze: "#f8f3ec", accent: "#e3bd85", metal: 0 },
  knee: { glow: "#c3cad6", backdrop: "#8b97ab", glaze: "#f2ebdf", accent: "#5f8fb8", metal: 0 },
};
