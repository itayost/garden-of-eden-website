"use client";

import { useSyncExternalStore } from "react";
import { KADURGLAN360 } from "../../../../content/kadurglan360";
import { skoolLink } from "../lib/skool-link";
import styles from "./kadurglan360.module.css";

const noSubscribe = () => () => {};
const pageSearch = () => window.location.search;
const serverSearch = () => "";

/**
 * A signup button to the Skool community. The page is static, so the link is
 * rendered without the ad's parameters and gets them from the address once
 * the page is running in the browser.
 */
export function SkoolCta({
  button,
  small = false,
  children,
}: {
  /** Which button this is, appended to utm_content. */
  button: string;
  small?: boolean;
  children: React.ReactNode;
}) {
  const search = useSyncExternalStore(noSubscribe, pageSearch, serverSearch);
  const className = small ? `${styles.btn} ${styles.btnSm}` : styles.btn;
  return (
    <a className={className} href={skoolLink(KADURGLAN360.skoolUrl, search, button)}>
      {children}
    </a>
  );
}
