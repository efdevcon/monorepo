import React from "react";
import { Link } from "@/components/common/link";
import css from "./card.module.scss";

interface BasicCardProps {
  expandLink?: boolean;
  linkUrl?: string;
  imageUrl?: string;
  className?: string;
  slide?: boolean;
  allowDrag?: boolean;
  children?: React.ReactNode;
}

export const BasicCard = React.forwardRef((props: BasicCardProps, ref: any) => {
  let className = css["card"];

  if (props.className) className = `${className} ${props.className}`;
  if (props.slide) className = ` ${className} ${css["slide"]}`;

  if (props.expandLink && props.linkUrl) {
    return (
      <Link className={className} href={props.linkUrl}>
        {props.children}
      </Link>
    );
  }

  return (
    <div className={className} ref={ref}>
      {props.children}
    </div>
  );
});

BasicCard.displayName = "BasicCard";
