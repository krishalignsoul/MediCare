import Button from "@/components/Button/Button";
import CommonHeader from "@/components/Header/Header";
import { headerCtaConfig, navigationConfig } from "@/config/landingpanel/navigation.config";
import { headerContent } from "@/content/LandingPanel";
import Brand from "./Brand";

export default function Header() {
  return (
    <CommonHeader
      brand={<Brand className="text-garnet" />}
      navigation={navigationConfig}
      labels={{ navigation: headerContent.primary, open: headerContent.open, close: headerContent.close }}
      actions={
        <Button href={headerCtaConfig.book.href} size="sm" className="max-[359px]:hidden">
          {headerCtaConfig.book.label}
        </Button>
      }
    />
  );
}
