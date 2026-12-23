export const PRODUCT_NAME = "Where Did My Disk Space Go?";
export const PRODUCT_SHORT_NAME = "Disk Space Go";
export const PRODUCT_TAGLINE = "Find out what's eating your storage.";
export const PRODUCT_DESCRIPTION =
  "Select a folder and instantly discover which subfolders and files consume the most disk space.";

export interface Feature {
  id: string;
  title: string;
  description: string;
  icon: "chart" | "sort" | "files" | "folder" | "tree" | "shield";
}

export const FEATURES: Feature[] = [
  {
    id: "visualization",
    title: "Folder Size Visualization",
    description:
      "Understand which folders and subfolders consume the most storage through an intuitive visual representation.",
    icon: "chart",
  },
  {
    id: "sorting",
    title: "Smart Folder Sorting",
    description:
      "Automatically sort folders by size and quickly identify the largest directories.",
    icon: "sort",
  },
  {
    id: "largest-files",
    title: "Largest Files",
    description:
      "Find the biggest files occupying disk space without manually searching through folders.",
    icon: "files",
  },
  {
    id: "scanning",
    title: "Easy Folder Scanning",
    description: "Select any folder and analyze its contents.",
    icon: "folder",
  },
  {
    id: "tree",
    title: "Interactive Folder Tree",
    description:
      "Explore directory structures and drill down into individual folders.",
    icon: "tree",
  },
  {
    id: "privacy",
    title: "Privacy First",
    description:
      "Your filesystem data stays on your computer. No uploading files or folder information to external servers.",
    icon: "shield",
  },
];

export interface Step {
  title: string;
  description: string;
}

export const STEPS: Step[] = [
  {
    title: "Select a folder",
    description:
      "Point the app at any folder on your computer — a drive, your downloads, or a projects directory.",
  },
  {
    title: "Let the app analyze its contents",
    description:
      "The Rust scanner walks every subfolder, measuring files and adding up each folder's total size.",
  },
  {
    title: "Discover what's consuming your storage",
    description:
      "Sort folders by size, open the treemap, and drill into the largest files to see exactly where the space went.",
  },
];

export const PRIVACY_POINTS: string[] = [
  "Scanning happens entirely on your computer.",
  "File contents are never read for analysis and never uploaded.",
  "Folder names and file paths are never transmitted anywhere.",
  "No account is required to use the app.",
  "No cloud storage or online service is involved.",
  "No analytics or telemetry is sent from the desktop app.",
];
