"use client";

import React from "react";
import css from "./video-card.module.scss";
import { BasicCard } from "@/components/common/card";
import { ArchiveVideo, Playlist } from "@/types";
import { editionLabel } from "@/utils/editions";
import { youtubeCardThumbnail } from "@/utils/video";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);

interface Props {
  video: ArchiveVideo;
  playlist?: Playlist;
  showDescription?: boolean;
  className?: string;
  slide?: Boolean;
  horizontal?: boolean;
  canSlide?: boolean;
  vertical?: boolean;
  compact?: boolean;
  /** Where the card links instead of the video's own page (a page that keeps its own list, /my-interests). */
  href?: string;
}

export const VideoCard = (props: Props) => {
  let className = css["video-card"];

  if (props.slide) className += ` ${css["slide"]}`;
  if (props.horizontal) className = css["horizontal"];
  if (props.compact) className = css["compact"];
  if (props.className) className += ` ${props.className}`;

  function getWatchUrl() {
    let url = `/${props.video.eventId}/${props.video.id}`;

    if (props.playlist) {
      url += `?playlist=${props.playlist.title}`;
    }

    return url;
  }

  return (
    <BasicCard
      className={className}
      slide={props.canSlide}
      expandLink
      linkUrl={props.href ?? getWatchUrl()}
      allowDrag
    >
      {/* Need the wrapper so we can constrain the aspect div */}
      <div className={css["aspect-wrapper"]}>
        <div className="aspect">
          <img
            src={
              props.video.sources_youtubeId
                ? youtubeCardThumbnail(props.video.sources_youtubeId)
                : "/images/video-soon.png"
            }
            alt={`${props.video.title} preview`}
            loading="lazy"
            decoding="async"
          />

          <div className={`${css["labels"]}`}>
            <div className={`label sm black`}>{editionLabel(props.video)}</div>
            <div className={`label sm black`}>{props.video.type}</div>
            {props.video.duration > 0 && (
              <div className={`${css["duration"]} label sm black`}>
                {dayjs
                  .utc(props.video.duration * 1000)
                  .format("H:mm:ss")
                  .replace(/^0:/, "")}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={css["body"]}>
        <div className={css["top"]}>
          <p className={css["title"]}>{props.video.title}</p>
          <p className={css["description"]}>{props.video.description}</p>
          {/* {props.showDescription && <p className={css['description']}>{props.video.description}</p>} */}
        </div>

        <div className={css["bottom"]}>
          <div>
            {props.video.speakers && (
              <p className={`${css["speakers"]}`}>
                {props.video.speakers.map((speaker) => speaker.name).join(", ")}
              </p>
            )}
          </div>
        </div>
      </div>
    </BasicCard>
  );
};
