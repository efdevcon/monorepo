"use client";

import React from "react";
import css from "./footer.module.scss";
import IconArrowUpward from "@/assets/icons/arrow_upward.svg";
import IconGithub from "@/assets/icons/github.svg";
import IconTwitter from "@/assets/icons/twitter.svg";
import IconFarcaster from "@/assets/icons/farcaster.svg";
import IconYoutube from "@/assets/icons/youtube.svg";
import EfLogo from "@/assets/images/ef-logo.svg";
import ArchiveLogo from "@/assets/logos/archive.svg";
import { Newsletter } from "@/components/common/newsletter";
import { Link } from "@/components/common/link";
import {
  BLOG_URL,
  DEVCON_URL,
  DEVCONNECT_URL,
  FORUM_URL,
  FOUNDATION_URL,
  SOCIAL_EMAIL,
  SOCIAL_FARCASTER,
  VIDEO_LICENSE,
  VIDEO_LICENSE_URL,
} from "@/utils/site";

type SocialMediaProps = {
  className?: string;
};

export const SocialMedia = ({
  className: extraClassName,
}: SocialMediaProps) => {
  let className = css["social-media"];

  if (extraClassName) className += ` ${extraClassName}`;

  return (
    <div className={className}>
      <Link href="https://twitter.com/efdevcon">
        <IconTwitter style={{ cursor: "pointer" }} />
      </Link>
      <Link href={`https://warpcast.com/~/channel/${SOCIAL_FARCASTER}`}>
        <IconFarcaster />
      </Link>
      <Link href="https://github.com/efdevcon">
        <IconGithub style={{ cursor: "pointer" }} />
      </Link>
      <Link href="https://www.youtube.com/c/EthereumFoundation/search?query=devcon">
        <IconYoutube style={{ cursor: "pointer" }} />
      </Link>
    </div>
  );
};

export const Footer = () => {
  return (
    <footer className={`footer ${css["container"]} ${css["archive"]}`}>
      <div className={css["top-section"]}>
        <div className={css["content"]}>
          <div className={css["col-1"]}>
            <Link
              href={`/`}
              style={{ maxWidth: "200px", minWidth: "130px", display: "block" }}
            >
              <ArchiveLogo style={{ fill: "#30354b" }} />
            </Link>

            <SocialMedia />
          </div>

          <div className={css["col-2"]}>
            <div>
              <p className="bold">About Devcon —</p>
              <p>
                Devcon is the Ethereum conference for developers, researchers,
                thinkers, and makers.
              </p>
              <p>
                An intensive introduction for new Ethereum explorers, a global
                family reunion for those already a part of our ecosystem, and a
                source of energy and creativity for all.
              </p>
            </div>
          </div>

          <div className={css["col-3"]}>
            <ul className={css["list"]}>
              <li className="bold">
                <Link href="/watch" className="plain hover-underline">
                  Watch
                </Link>
              </li>
              <li className="bold">
                <Link href={DEVCON_URL}>Devcon</Link>
              </li>
              <li className="bold">
                <Link href={DEVCONNECT_URL}>Devconnect</Link>
              </li>
              <li className="bold">
                <Link href={FORUM_URL}>Forum</Link>
              </li>
              <li className="bold">
                <Link href={BLOG_URL}>Blog</Link>
              </li>
            </ul>
          </div>

          <div className={css["col-4"]}>
            <div className={css["contact"]}>
              <p className="bold">Get in touch</p>
              <p className={css["email-1"]}>{SOCIAL_EMAIL}</p>

              <div className={css["newsletter"]}>
                <Newsletter id="footer_newsletter_email" />
              </div>
            </div>
          </div>

          <div className={css["col-5"]}>
            <div className={css["scroll-up"]}>
              <IconArrowUpward
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                style={{ cursor: "pointer" }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className={css["bottom-section"]}>
        <div className={css["content"]}>
          <div className={css["col-1"]}>
            <div className="font-xs">
              <p>
                © {new Date().getFullYear()} — Ethereum Foundation. All Rights
                Reserved.
              </p>
              <p>
                Videos licensed under{" "}
                <Link href={VIDEO_LICENSE_URL} className="hover-underline">
                  {VIDEO_LICENSE}
                </Link>
                .
              </p>
            </div>
          </div>

          <div className={css["col-3"]}>
            <Link className={css["small-logo"]} href={FOUNDATION_URL}>
              <EfLogo width={120} />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
