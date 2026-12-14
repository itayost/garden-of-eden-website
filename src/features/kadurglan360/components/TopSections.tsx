import Image from "next/image";
import { KADURGLAN360 } from "../../../../content/kadurglan360";
import { HERO_ID } from "../lib/section-ids";
import { SkoolCta } from "./SkoolCta";
import styles from "./kadurglan360.module.css";

const { hero, problem, studio } = KADURGLAN360;

function TitleLines({ lines }: { lines: readonly string[] }) {
  return (
    <h2>
      {lines.map((line, i) => (
        <span key={line}>
          {i > 0 && <br />}
          {line}
        </span>
      ))}
    </h2>
  );
}

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.wrap}>
        <a className={styles.brand} href="#main-content" aria-label="גארדן אוף עדן">
          <Image src={KADURGLAN360.logo} alt="" width={42} height={42} priority />
          <span>כדורגלן 360</span>
        </a>
        <SkoolCta button="header" small>
          {KADURGLAN360.trialCta}
        </SkoolCta>
      </div>
    </header>
  );
}

export function Hero() {
  return (
    <section id={HERO_ID} className={`${styles.hero} ${styles.onDark}`}>
      <div className={styles.wrap}>
        <div>
          <span className={styles.eyebrow}>{hero.eyebrow}</span>
          <h1>
            {hero.titleStart}
            <br />
            <em>{hero.titleAccent}</em>
          </h1>
          <p className={styles.lead}>{hero.lead}</p>
          <SkoolCta button="hero">{KADURGLAN360.startCta}</SkoolCta>
          <p className={styles.priceNote}>{KADURGLAN360.priceNote}</p>
          <ul className={styles.heroTags}>
            {hero.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        </div>
        <div className={styles.video}>
          <iframe
            src={KADURGLAN360.videoEmbed}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            title={hero.videoTitle}
          />
        </div>
      </div>
    </section>
  );
}

export function Problem() {
  return (
    <section className={styles.mist}>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>{problem.eyebrow}</span>
        <TitleLines lines={problem.titleLines} />
        <div className={styles.problemGrid}>
          {problem.cards.map((card) => (
            <div key={card.title} className={styles.problemCard}>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </div>
          ))}
        </div>
        <p className={styles.problemClose}>{problem.close}</p>
      </div>
    </section>
  );
}

export function Studio() {
  return (
    <section>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>{studio.eyebrow}</span>
        <TitleLines lines={studio.titleLines} />
        <p className={styles.lead} style={{ marginTop: 16 }}>
          {studio.lead}
        </p>
        <div className={styles.studioGrid}>
          {studio.photos.map((photo, i) => (
            <figure key={photo.src} className={i === 0 ? styles.wide : undefined}>
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes={i === 0 ? "(min-width: 760px) 520px, 100vw" : "(min-width: 760px) 260px, 50vw"}
              />
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
