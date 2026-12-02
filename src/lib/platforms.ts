/** Display names and brand colours for review platforms (text badges, no third-party logos bundled). */
export const PLATFORM: Record<string, { label: string; color: string }> = {
  google_business: { label: "Google", color: "#4285F4" },
  facebook: { label: "Facebook", color: "#1877F2" },
  clutch: { label: "Clutch", color: "#FF3D2E" },
  goodfirms: { label: "GoodFirms", color: "#2D9CDB" },
  the_manifest: { label: "The Manifest", color: "#2F7A5D" },
  designrush: { label: "DesignRush", color: "#E5484D" },
  sortlist: { label: "Sortlist", color: "#5C6CFF" },
  techbehemoths: { label: "TechBehemoths", color: "#3E63DD" },
  trustpilot: { label: "Trustpilot", color: "#00B67A" },
  agency_spotter: { label: "Agency Spotter", color: "#F76B15" },
  selectedfirms: { label: "SelectedFirms", color: "#7C66DC" },
  other: { label: "Other", color: "#94A3B8" },
};
export const platformLabel = (k: string) => PLATFORM[k]?.label ?? k.replace(/_/g, " ");
