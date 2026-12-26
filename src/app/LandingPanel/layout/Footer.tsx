import CommonFooter from "@/components/Footer/Footer";
import { footerNavigationConfig } from "@/config/landingpanel/navigation.config";
import { siteConfig } from "@/config/landingpanel/site.config";
import { FOOTER_DATA } from "@/content/LandingPanel/footer";
import Brand from "./Brand";

export default function Footer() {
  const { email } = siteConfig.contact;

  return (
    <CommonFooter
      brand={<Brand />}
      heading={FOOTER_DATA.heading}
      action={{ label: FOOTER_DATA.button, href: FOOTER_DATA.buttonHref }}
      emergency={FOOTER_DATA.emergency}
      groups={footerNavigationConfig}
      email={email ? { label: FOOTER_DATA.emailLabel, address: email } : undefined}
      copyright={siteConfig.copyright}
    />
  );
}
