import { useQuery } from "@tanstack/react-query";
import { FilterParams } from "@/types/filter";
import { CONFIG, TRACK_ALIASES } from "@/utils/config";
import { EDITION_EVENT_IDS } from "@/utils/editions";

/** Adds the API's other spellings of the selected tracks (see TRACK_ALIASES). */
function withTrackAliases(qs: string): string {
  const params = new URLSearchParams(qs);
  const tags = params.getAll("tags");
  const extra = tags.flatMap((tag) => TRACK_ALIASES[tag] ?? []).filter((alias) => !tags.includes(alias));
  if (extra.length === 0) return qs;
  extra.forEach((alias) => params.append("tags", alias));
  return `?${params.toString()}`;
}

export const useArchiveSearch = (qs: string, params?: FilterParams) => {
  let uri = `${CONFIG.API_BASE_URL}/sessions${withTrackAliases(qs)}`;
  if (!qs) uri += "?";
  if (params?.q) uri += `&q=${params.q}`;
  if (params?.from) uri += `&from=${params.from}`;
  if (params?.size) uri += `&size=${params.size}`;
  if (params?.sort) uri += `&sort=${params.sort}`;
  if (params?.order) uri += `&order=${params.order}`;
  if (!uri.includes("event="))
    uri +=
      EDITION_EVENT_IDS.map((id) => `&event=${id}`).join("") +
      "&event=devconnect-arg";
  // Recorded sessions only: Devcon 8 talks appear as their videos are published.
  uri += "&video=true";

  return useQuery({
    queryKey: ["search", uri],
    queryFn: async () => {
      const response = await fetch(uri);
      if (!response.ok) {
        throw new Error("Failed to fetch archive data");
      }

      const body = await response.json();
      return body.data;
    },
  });
};
