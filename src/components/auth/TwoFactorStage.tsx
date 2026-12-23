import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./two-factor.module.css";

/**
 * The still picture of the sign-in stage (src/features/auth-flow) that the
 * second factor's form stands on: the same ground, plates and logo, without
 * the stage's motion.
 */
export function TwoFactorStage({ children }: { children: ReactNode }) {
  return (
    <main id="main-content" tabIndex={-1} className={styles.stage}>
      <div aria-hidden className={`${styles.plate} ${styles.plateDeep}`} />
      <div aria-hidden className={`${styles.plate} ${styles.plateTrim}`} />
      <div aria-hidden className={`${styles.plate} ${styles.platePaper}`} />
      <Link href="/" className={styles.logo}>
        <Image src="/auth/logo-light.webp" alt="Garden of Eden" fill sizes="92px" priority />
      </Link>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>אקדמיית הכדורגל של הגארדן</p>
        <h1 className={styles.title}>קוד האימות</h1>
        <span aria-hidden className={styles.rule} />
      </header>
      <div className={styles.slot}>{children}</div>
    </main>
  );
}

export function TwoFactorLoading() {
  return (
    <p role="status" className={styles.loading}>
      טוען...
    </p>
  );
}
