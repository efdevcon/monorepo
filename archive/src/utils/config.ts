export const CONFIG = {
  NODE_ENV: process.env.NODE_ENV || "development",

  API_BASE_URL:
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.devcon.org",
};

export const TRACKS = [
  "Cryptoeconomics",
  "Devcon",
  "Developer Experience",
  "Coordination",
  "Core Protocol",
  "Layer 2s",
  "Real World Ethereum",
  "Cypherpunk & Privacy",
  "Security",
  "Applied Cryptography",
  "Usability",
];

/** Devcon 8 tracks, spelled as the API carries them (badges in public/images/tracks/devcon8). */
export const DEVCON8_TRACKS = [
  "Core Protocol",
  "Privacy & Consent",
  "Security",
  "Futures Worth Building",
  "Rights, Freedoms, and Governance",
  "Permissionless Networks",
  "Users, Builders, and Agents",
  "Applied Cryptography",
  "Open & Verifiable Stack",
];

/**
 * Tracks that have recorded talks, per edition (API event id), so the Categories
 * filter only offers tracks the selected editions can match. Past editions are
 * frozen; add the next edition's tracks here when it goes into the archive.
 * Events missing here (Devconnect) have no curated tracks.
 */
export const EDITION_TRACKS: Record<string, string[]> = {
  devcon8: DEVCON8_TRACKS,
  "devcon-7": ["Core Protocol", "Cryptoeconomics", "Developer Experience", "Coordination", "Layer 2s", "Real World Ethereum", "Cypherpunk & Privacy", "Security", "Applied Cryptography", "Usability"],
  "devcon-6": ["Cryptoeconomics", "Devcon", "Developer Experience", "Coordination", "Core Protocol", "Layer 2s", "Real World Ethereum", "Cypherpunk & Privacy", "Security", "Applied Cryptography", "Usability"],
  "devcon-5": ["Cryptoeconomics", "Devcon", "Developer Experience", "Coordination", "Core Protocol", "Layer 2s", "Cypherpunk & Privacy", "Security", "Usability"],
  "devcon-4": ["Cryptoeconomics", "Devcon", "Developer Experience", "Coordination", "Layer 2s", "Cypherpunk & Privacy", "Security", "Usability"],
  "devcon-3": ["Cryptoeconomics", "Devcon", "Developer Experience", "Coordination", "Core Protocol", "Layer 2s", "Cypherpunk & Privacy", "Security", "Usability"],
  "devcon-2": ["Devcon", "Developer Experience", "Coordination", "Layer 2s", "Cypherpunk & Privacy", "Security"],
  "devcon-1": ["Cryptoeconomics", "Developer Experience", "Coordination", "Core Protocol", "Layer 2s", "Security", "Usability"],
  "devcon-0": ["Developer Experience", "Coordination", "Layer 2s", "Security"],
};

/**
 * Other spellings of a filter track in the API data, sent along with it
 * (repeated `tags` params are OR'ed). Devcon 7 calls the track "Layer 2".
 */
export const TRACK_ALIASES: Record<string, string[]> = {
  "Layer 2s": ["Layer 2"],
};

export function getTrackColor(track?: string) {
  if (track === "Core Protocol") return "bg-[#F6F2FF]";
  if (track === "Cypherpunk & Privacy") return "bg-[#FFF4FF]";
  if (track === "Usability") return "bg-[#FFF4F4]";
  if (track === "Real World Ethereum") return "bg-[#FFEDDF]";
  if (track === "Applied Cryptography") return "bg-[#FFFEF4]";
  if (track === "Cryptoeconomics") return "bg-[#F9FFDF]";
  if (track === "Coordination") return "bg-[#E9FFD7]";
  if (track === "Developer Experience") return "bg-[#E8FDFF]";
  if (track === "Security") return "bg-[#E4EEFF]";
  if (track === "Layer 2s") return "bg-[#F0F1FF]";
  if (track === "Entertainment") return "bg-[#FFF0F2]";
  // Devcon 8 (the website's social-card canvas colors)
  if (track === "Privacy & Consent") return "bg-[#E6E3E8]";
  if (track === "Futures Worth Building") return "bg-[#FFF9D1]";
  if (track === "Rights, Freedoms, and Governance") return "bg-[#E9E5F6]";
  if (track === "Permissionless Networks") return "bg-[#E6EBFF]";
  if (track === "Users, Builders, and Agents") return "bg-[#FFE5E6]";
  if (track === "Open & Verifiable Stack") return "bg-[#DBFFF8]";

  return "bg-[#FFEDDF]";
}

/**
 * Editions whose videos show an IPFS tab (API event ids). Empty for now: none
 * of the archive's IPFS copies are reachable on the network, so the tab only
 * showed a failing player. Add an edition once its content is pinned somewhere
 * reachable (and check a few of its videos actually play).
 */
export const IPFS_EDITIONS: string[] = [];
