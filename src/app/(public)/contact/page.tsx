import type { Metadata } from "next";
import { ContactHero } from "@/components/contact/ContactHero";
import { ContactForm } from "@/components/contact/ContactForm";
import { ContactClosing } from "@/components/contact/ContactClosing";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact",
  description:
    "Start a project with Parvex. Tell us about your website, application, brand, shoot or film — we reply within one working day.",
  path: "/contact",
});

// Static: served from the CDN. A "/contact?service=…" link's pre-selected
// project type is read by the form in the browser (see ContactForm).
export default function ContactPage() {
  return (
    <>
      <ContactHero />
      <ContactForm />
      <ContactClosing />
    </>
  );
}
