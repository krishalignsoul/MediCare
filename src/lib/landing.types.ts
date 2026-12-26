export interface NavItem {
  label: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: NavItem[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export type OrganName = "heart" | "lungs" | "eye" | "brain" | "tooth" | "knee";
