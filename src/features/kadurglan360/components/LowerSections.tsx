import Image from "next/image";
import { KADURGLAN360 } from "../../../../content/kadurglan360";
import { FINAL_ID } from "../lib/section-ids";
import { SkoolCta } from "./SkoolCta";
import styles from "./kadurglan360.module.css";

const { inside, steps, team, faq, final } = KADURGLAN360;

const CARD_SIZES = "(min-width: 760px) 520px, 100vw";

export function Inside() {
  return (
    <section>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>{inside.eyebrow}</span>
        <h2>{inside.title}</h2>
        <div className={styles.chapters}>
          {inside.chapters.map((chapter) => (
            <article key={chapter.title} className={styles.chapter}>
              <Image src={chapter.src} alt={chapter.alt} width={900} height={464} sizes={CARD_SIZES} />
              <div className={styles.cardBody}>
                <h3>{chapter.title}</h3>
                <p>{chapter.text}</p>
                {chapter.with && <span className={styles.with}>{chapter.with}</span>}
              </div>
            </article>
          ))}
        </div>
        <div className={styles.ongoing}>
          {inside.ongoing.map((card) => (
            <div key={card.title} className={styles.ongoingCard}>
              <Image
                src={card.src}
                alt={card.alt}
                width={card.isPhoto ? 420 : 900}
                height={card.isPhoto ? 420 : 464}
                sizes="(min-width: 760px) 350px, 100vw"
                className={card.isPhoto ? styles.photo : undefined}
              />
              <div className={styles.cardBody}>
                <span className={card.tagTone === "green" ? `${styles.tag} ${styles.tagGreen}` : styles.tag}>
                  {card.tag}
                </span>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Steps() {
  return (
    <section className={styles.mist}>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>{steps.eyebrow}</span>
        <h2>{steps.title}</h2>
        <ol className={styles.steps}>
          {steps.items.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Team() {
  return (
    <section>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>{team.eyebrow}</span>
        <h2>{team.title}</h2>
        <div className={styles.team}>
          {team.people.map((person) => (
            <div key={person.name} className={styles.person}>
              <div className={styles.avatar}>
                <Image src={person.src} alt={person.name} fill sizes="(min-width: 760px) 250px, 50vw" />
              </div>
              <h3>{person.name}</h3>
              <p>{person.role}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section className={styles.mist}>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>{faq.eyebrow}</span>
        <h2>{faq.title}</h2>
        <div className={styles.faqList}>
          {faq.items.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Final() {
  return (
    <section
      id={FINAL_ID}
      className={`${styles.final} ${styles.onDark}`}
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(11,26,20,.82), rgba(11,26,20,.94)), url(${KADURGLAN360.finalBackground})`,
      }}
    >
      <div className={styles.wrap}>
        <h2>{final.title}</h2>
        <p className={styles.lead}>{final.lead}</p>
        <SkoolCta button="final">{KADURGLAN360.startCta}</SkoolCta>
        <p className={styles.priceNote}>{KADURGLAN360.priceNote}</p>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.wrap}>{KADURGLAN360.footer}</div>
    </footer>
  );
}

export function WhatsAppButton() {
  const href = `https://wa.me/${KADURGLAN360.whatsapp}?text=${encodeURIComponent(KADURGLAN360.whatsappText)}`;
  return (
    <a className={styles.wa} href={href} target="_blank" rel="noopener noreferrer" aria-label="וואטסאפ">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3z" />
      </svg>
    </a>
  );
}
