import React from "react";
import IconFilter from "@/assets/icons/filter.svg";
import { Filter, useFilter } from "@/components/common/filter";
import css from "./video-filter.module.scss";
import IconSearch from "@/assets/icons/search.svg";
import { InputForm } from "@/components/common/input-form";
import {
  CollapsedSection,
  CollapsedSectionContent,
  CollapsedSectionHeader,
} from "@/components/common/collapsed-section";
import { usePathname, useSearchParams } from "next/navigation";
import { DEVCON8_TRACKS, EDITION_TRACKS, TRACKS } from "@/utils/config";
import { EDITION_EVENT_IDS, LATEST_EDITION } from "@/utils/editions";

/** Tag filter: Devcon 8 tracks first, then the older editions' tracks, once each. */
const TAG_FILTERS = Array.from(new Set([...DEVCON8_TRACKS, ...TRACKS]));

const queryStringToFilterState = (qs: string) => {
  const params = new URLSearchParams(qs);
  const filters: Record<string, any> = {};

  for (const [key, value] of params.entries()) {
    try {
      if (value.includes(",")) {
        filters[key] = value.split(",").reduce((acc: any, tag: string) => {
          acc[tag.trim()] = true;
          return acc;
        }, {});
      } else {
        filters[key] = {
          [value.trim()]: true,
        };
      }
    } catch (e) {
      console.error("Error parsing filter:", key, value);
    }
  }

  return filters;
};

export const useVideoFilter = () => {
  const path = usePathname();
  const searchParams = useSearchParams();

  const editionFilters = [
    ...EDITION_EVENT_IDS.map((id, i) => ({
      text: String(LATEST_EDITION - i),
      value: id,
    })),
    { text: "Devconnect ARG", value: "devconnect-arg" },
  ];
  const [_, editionFilterState] = useFilter({
    tags: true,
    multiSelect: true,
    filters: editionFilters,
    filterFunction: () => [],
  });

  const [_____, typeFilterState] = useFilter({
    tags: true,
    multiSelect: true,
    filters: [
      {
        text: "Talk",
        value: "Talk",
      },
      {
        text: "Panel",
        value: "Panel",
      },
      {
        text: "Workshop",
        value: "Workshop",
      },
      {
        text: "Lightning Talk",
        value: "Lightning Talk",
      },
      {
        text: "Breakout",
        value: "Breakout",
      },
      {
        text: "Other",
        value: "Other",
      },
    ],
    filterFunction: () => [],
  });

  const [__, expertiseFilterState] = useFilter({
    tags: true,
    multiSelect: true,
    filters: [
      {
        text: "Beginner",
        value: "Beginner",
      },
      {
        text: "Intermediate",
        value: "Intermediate",
      },
      {
        text: "Expert",
        value: "Expert",
      },
    ],
    filterFunction: () => [],
  });

  const [___, tagsFilterState] = useFilter({
    tags: true,
    multiSelect: true,
    filters: TAG_FILTERS.map((tag: string) => {
      return {
        text: tag,
        value: tag,
      };
    }),
    filterFunction: () => [],
  });

  const [____, searchFilterState] = useFilter({
    tags: false,
    multiSelect: false,
    filters: [],
    filterFunction: () => [],
  });

  const queryString = searchParams.toString();

  React.useEffect(() => {
    const initialFilters = queryStringToFilterState(queryString);

    if (initialFilters.event)
      editionFilterState?.setActiveFilter(initialFilters.event);
    if (initialFilters.q) searchFilterState?.setActiveFilter(initialFilters.q);
    if (initialFilters.tags)
      tagsFilterState?.setActiveFilter(initialFilters.tags);
    if (initialFilters.expertise)
      expertiseFilterState?.setActiveFilter(initialFilters.expertise);
    if (initialFilters.type)
      typeFilterState?.setActiveFilter(initialFilters.type);
    // Only on mount: restores the filters from the URL once; re-running it would undo the user's changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const editionFilter =
    editionFilterState && Object.keys(editionFilterState.activeFilter);
  const expertiseFilter =
    expertiseFilterState && Object.keys(expertiseFilterState.activeFilter);
  const tagsFilter =
    tagsFilterState && Object.keys(tagsFilterState.activeFilter);
  const typeFilter =
    typeFilterState && Object.keys(typeFilterState.activeFilter);

  // Only offer the tracks the selected editions have videos in, otherwise most
  // chips lead to "no results". No edition selected: every track.
  const editionKey = (editionFilter ?? []).join(",");
  const visibleTags = React.useMemo(() => {
    const editions = editionKey ? editionKey.split(",") : [];
    if (editions.length === 0) return TAG_FILTERS;
    const available = new Set(editions.flatMap((id) => EDITION_TRACKS[id] ?? []));
    return TAG_FILTERS.filter((tag) => available.has(tag));
  }, [editionKey]);

  // Drop selected tracks that the new edition selection no longer offers.
  React.useEffect(() => {
    if (!tagsFilterState) return;
    const active = tagsFilterState.activeFilter as unknown as Record<string, boolean>;
    const kept = Object.keys(active).filter((tag) => visibleTags.includes(tag));
    if (kept.length === Object.keys(active).length) return;
    const setExact = tagsFilterState.setActiveFilter as unknown as (value: Record<string, boolean>, setExact: boolean) => void;
    setExact(Object.fromEntries(kept.map((tag) => [tag, true])), true);
    // Runs on edition changes only; the tag state object is recreated every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleTags]);

  const visibleTagsFilterState = tagsFilterState && {
    ...tagsFilterState,
    options: {
      ...tagsFilterState.options,
      filters: visibleTags.map((tag) => ({ text: tag, value: tag })),
    },
  };

  const clearFilters = () => {
    editionFilterState?.clearFilter();
    expertiseFilterState?.clearFilter();
    tagsFilterState?.clearFilter();
    searchFilterState?.clearFilter();
    typeFilterState?.clearFilter();
  };

  const combinedFilter = (() => {
    // Finish this one later - the combined filter will change depending on the filtering solution (e.g. inline JS vs query a search service)
    // For now just doing a boolean to test the clear all functionality
    const filtersActive = [
      editionFilter,
      expertiseFilter,
      tagsFilter,
      typeFilter,
    ].some((filter) => filter && filter.length > 0);
    const searchActive = !!searchFilterState?.activeFilter;

    return filtersActive || searchActive;
  })();

  return {
    clearFilters,
    combinedFilter,
    editionFilterState,
    expertiseFilterState,
    tagsFilterState: visibleTagsFilterState,
    searchFilterState,
    typeFilterState,
  };
};

const Filters = (props: any) => {
  const {
    clearFilters,
    combinedFilter,
    editionFilterState,
    expertiseFilterState,
    tagsFilterState,
    searchFilterState,
    typeFilterState,
  } = props;
  const initialSearchFilter = (): string => {
    if (typeof searchFilterState.activeFilter === "string") {
      return searchFilterState.activeFilter;
    }

    if (typeof searchFilterState.activeFilter === "object") {
      const keys = Object.keys(searchFilterState.activeFilter);
      return keys[0];
    }

    return "";
  };

  const MobileWrapper = ({ openInitially, children }: any) => {
    const [open, setOpen] = React.useState(openInitially);

    if (props.mobile) {
      return (
        <CollapsedSection
          className={css["collapsible-header"]}
          open={open}
          setOpen={() => setOpen(!open)}
        >
          <CollapsedSectionHeader>{children[0]}</CollapsedSectionHeader>
          <CollapsedSectionContent>{children[1]}</CollapsedSectionContent>
        </CollapsedSection>
      );
    }

    return children;
  };

  return (
    <>
      <div className={css["search"]}>
        <InputForm
          id="input-form_search_filter"
          className={css["input-form"]}
          placeholder="Search"
          icon={IconSearch}
          defaultValue={initialSearchFilter()}
          onChange={(value) => searchFilterState.setActiveFilter(value)}
          timeout={300}
        />
      </div>

      {tagsFilterState?.options.filters.length > 0 && (
      <div className={css["categories"]}>
        <MobileWrapper
          openInitially={
            tagsFilterState &&
            Object.keys(tagsFilterState.activeFilter).length > 0
          }
        >
          <p className="bold font-xs text-uppercase">Categories:</p>
          <Filter {...tagsFilterState} />
        </MobileWrapper>
      </div>
      )}

      <div className={css["devcon"]}>
        <MobileWrapper
          openInitially={
            editionFilterState &&
            Object.keys(editionFilterState.activeFilter).length > 0
          }
        >
          <p className="bold font-xs text-uppercase">Devcon/nect:</p>
          <Filter {...editionFilterState} />
        </MobileWrapper>
      </div>

      <div className={css["expertise"]}>
        <MobileWrapper
          openInitially={
            typeFilterState &&
            Object.keys(typeFilterState.activeFilter).length > 0
          }
        >
          <p className="bold font-xs text-uppercase">Type:</p>
          <Filter {...typeFilterState} />
        </MobileWrapper>
      </div>

      <div className={css["expertise"]}>
        <MobileWrapper
          openInitially={
            expertiseFilterState &&
            Object.keys(expertiseFilterState.activeFilter).length > 0
          }
        >
          <p className="bold font-xs text-uppercase">Expertise:</p>
          <Filter {...expertiseFilterState} />
        </MobileWrapper>

        <div className={css["clear-container"]}>
          {combinedFilter && (
            <p
              className={`${css["open"]} ${css["clear"]} bold text-underline`}
              onClick={clearFilters}
            >
              Clear all
            </p>
          )}
        </div>
      </div>
    </>
  );
};

export const VideoFilter = (props: any) => {
  return (
    <div className={css["filter"]}>
      <Filters {...props} />
    </div>
  );
};

export const VideoFilterMobile = (props: any) => {
  const [open, setOpen] = React.useState(props.combinedFilter);

  let className = `${css["mobile-filter"]} section`;

  if (open || true) className += ` ${css["open"]}`;

  return (
    <div className={className}>
      <div>
        <div className={css["header"]}>
          <p className="title">Filter</p>
          <IconFilter className={`icon`} style={{ fontSize: "1.2em" }} />
        </div>

        <div className={css["filter-container"]}>
          <Filters mobile setOpen={setOpen} {...props} />
        </div>
      </div>
    </div>
  );
};
