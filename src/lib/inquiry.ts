// Enquiry choices for the contact form and the links that pre-select one.
// Kept free of the validation library so pages that only link to the form
// (the homepage's enquiry chips) don't download it.

/**
 * Enquiry options shown on the contact form. `value` is the URL-safe key used
 * by `/contact?service=<value>` deep links (CTA chips, service pages); the
 * human-readable `label` is what gets stored on the message.
 */
export const INQUIRY_OPTIONS = [
  { value: "website", label: "Website" },
  { value: "web-application", label: "Web Application" },
  { value: "ui-ux-design", label: "UI/UX Design" },
  { value: "branding", label: "Branding" },
  { value: "photography", label: "Photography" },
  { value: "videography", label: "Videography" },
  { value: "video-editing", label: "Video Editing" },
  { value: "something-else", label: "Something Else" },
] as const;

export const PROJECT_TYPES = INQUIRY_OPTIONS.map((o) => o.label);

/** Maps service-page slugs (and legacy slugs) to an enquiry option value. */
const SERVICE_SLUG_TO_INQUIRY: Record<string, string> = {
  "website-design-development": "website",
  "web-development": "website",
  "web-applications": "web-application",
  "app-development": "web-application",
  "branding-digital-experiences": "branding",
  // AI Automation is no longer offered; old links fall back to Web Application.
  "ai-products": "web-application",
  "ai-automation": "web-application",
  "creative-technology": "something-else",
};

/** Resolve a `?service=` query value to the stored project-type label. */
export function resolveInquiryLabel(service: string | null | undefined): string | undefined {
  if (!service) return undefined;
  const key = SERVICE_SLUG_TO_INQUIRY[service] ?? service;
  return INQUIRY_OPTIONS.find((o) => o.value === key)?.label;
}

export const BUDGET_RANGES = [
  "Exploring / Not Sure Yet",
  "Under ₹50K",
  "₹50K – ₹1L",
  "₹1L – ₹3L",
  "₹3L – ₹10L",
  "₹10L+",
] as const;

export const ESTIMATED_TIMELINES = [
  "Under 1 Month",
  "1 – 3 Months",
  "3 – 6 Months",
  "6+ Months",
] as const;
