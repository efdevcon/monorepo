import React from "react";
import css from "./horizontal-scroller.module.scss";
import ChevronRight from "@/assets/icons/chevron_right.svg";
import ChevronLeft from "@/assets/icons/chevron_left.svg";

/**
 * A row that scrolls sideways (touch, trackpad, shift + wheel) when it's wider
 * than its container. Chevrons show there's more, and scroll to it on click.
 */
export const HorizontalScroller = ({ children }: { children: React.ReactNode }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const [more, setMore] = React.useState({ left: false, right: false });

  const sync = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setMore({
      left: el.scrollLeft > 0,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  }, []);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, [sync]);

  const scroll = (direction: 1 | -1) =>
    ref.current?.scrollBy({ left: direction * ref.current.clientWidth, behavior: "smooth" });

  return (
    <div className={css["container"]}>
      {more.left && (
        <button type="button" aria-label="Scroll left" className={`plain ${css["left"]}`} onClick={() => scroll(-1)}>
          <ChevronLeft />
        </button>
      )}
      <div ref={ref} className={css["horizontal-scroller"]} onScroll={sync}>
        {children}
      </div>
      {more.right && (
        <button type="button" aria-label="Scroll right" className={`plain ${css["right"]}`} onClick={() => scroll(1)}>
          <ChevronRight />
        </button>
      )}
    </div>
  );
};
