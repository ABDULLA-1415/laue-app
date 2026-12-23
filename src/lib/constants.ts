export interface CategorySeedItem {
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
}

export const DEFAULT_CATEGORIES: CategorySeedItem[] = [
  {
    slug: "infrastructure",
    name: "Infrastructure",
    description:
      "Poor roads, bridges, drainage, electricity grids, street lighting, and physical public works.",
    icon: "building-2",
    sortOrder: 1,
  },
  {
    slug: "healthcare",
    name: "Healthcare",
    description:
      "Clinic and hospital access, medicine availability, emergency wait times, and community health services.",
    icon: "heart-pulse",
    sortOrder: 2,
  },
  {
    slug: "education",
    name: "Education",
    description:
      "School facilities, classroom resources, teacher availability, connectivity, and learning access.",
    icon: "graduation-cap",
    sortOrder: 3,
  },
  {
    slug: "environment",
    name: "Environment",
    description:
      "Air and water pollution, waste management, illegal dumping, ecological degradation, and urban heat.",
    icon: "leaf",
    sortOrder: 4,
  },
  {
    slug: "transportation",
    name: "Transportation",
    description:
      "Public transit coverage, service delays, pedestrian infrastructure, road safety, and mobility barriers.",
    icon: "bus",
    sortOrder: 5,
  },
  {
    slug: "public-services",
    name: "Public Services",
    description:
      "Administrative delays, municipal services, civil documentation, and local civic responsiveness.",
    icon: "landmark",
    sortOrder: 6,
  },
  {
    slug: "employment",
    name: "Employment",
    description:
      "Local job opportunities, youth unemployment, informal work protections, and vocational access.",
    icon: "briefcase",
    sortOrder: 7,
  },
  {
    slug: "water-and-sanitation",
    name: "Water and Sanitation",
    description:
      "Drinking water shortages, irregular supply, sewage management, and community sanitation access.",
    icon: "droplets",
    sortOrder: 8,
  },
  {
    slug: "safety",
    name: "Safety",
    description:
      "Community lighting, emergency response readiness, structural hazards, and neighborhood safety.",
    icon: "shield-alert",
    sortOrder: 9,
  },
  {
    slug: "other",
    name: "Other",
    description:
      "Important community and daily-life concerns not covered by standard categories.",
    icon: "layers",
    sortOrder: 10,
  },
];

export const ORGANIZATION_TYPES = [
  { value: "government_department", label: "Government Department" },
  { value: "municipality", label: "Municipality" },
  { value: "ngo", label: "NGO" },
  { value: "research_institution", label: "Research Institution" },
  { value: "community_organization", label: "Community Organization" },
] as const;

export const OUTREACH_STATUSES = [
  { value: "drafted", label: "Drafted" },
  { value: "reviewed", label: "Reviewed" },
  { value: "approved", label: "Approved" },
  { value: "sent", label: "Sent" },
  { value: "acknowledged", label: "Acknowledged" },
] as const;

export const DATA_DISCLAIMER =
  "Data displayed on LAUE reflects user-submitted reports and AI-assisted clustering rather than verified official prevalence or validated factual investigations.";

export const MISSION_DISCLAIMER =
  "LAUE amplifies collective community voices into structured civic insights. Submitting a report brings visibility to recurring issues, though LAUE cannot guarantee that every submitted problem will be resolved.";
