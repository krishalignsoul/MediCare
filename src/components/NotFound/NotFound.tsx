import Button from "@/components/Button/Button";
import Container from "@/components/Container/Container";
import OrganView from "@/components/OrganView/OrganView";
import type { OrganName } from "@/lib/landing.types";

interface NotFoundProps {
  title: string;
  text: string;
  button: { label: string; href: string };
  organ: OrganName;
}

export default function NotFound({ title, text, button, organ }: NotFoundProps) {
  return (
    <Container className="grid items-center gap-8 py-16 md:grid-cols-2">
      <div>
        <h1 className="text-display font-medium text-balance">{title}</h1>
        <p className="mt-6 max-w-[42ch] text-lead text-body">{text}</p>
        <Button href={button.href} className="mt-8">
          {button.label}
        </Button>
      </div>
      <OrganView organ={organ} className="relative mx-auto aspect-square w-full max-w-md" />
    </Container>
  );
}
