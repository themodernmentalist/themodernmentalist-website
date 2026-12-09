"use client";

import { useState } from "react";
import styles from "./ReviewCard.module.css";

const GOOGLE_REVIEW_URL = "https://g.page/r/CXuG6qW5AL_PEBM/review";

export default function ReviewCard() {
  const [hovered, setHovered] = useState(0);

  return (
    <div className={styles.card}>
      <p className={styles.eyebrow}>A note from Edwin</p>
      <h1 className={styles.title}>Thank you.</h1>

      <div className={styles.letter}>
        <p>
          Thank you for trusting me to be a part of your event. Being invited
          into a room full of the people who matter to you is never something
          I take lightly, and I hope I left your guests with a few moments
          they’re still talking about.
        </p>
        <p>
          If you have a minute, I’d be genuinely grateful if you shared a few
          words about your experience on Google. It’s how the next host finds
          me, and I read every single one.
        </p>
      </div>

      <div
        className={styles.stars}
        role="group"
        aria-label="Share your experience on Google"
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <a
            key={n}
            href={GOOGLE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.star} ${n <= hovered ? styles.lit : ""}`}
            style={{ transitionDelay: `${(n - 1) * 30}ms` }}
            aria-label={`${n} star${n > 1 ? "s" : ""}: open Google reviews`}
            onMouseEnter={() => setHovered(n)}
            onFocus={() => setHovered(n)}
            onBlur={() => setHovered(0)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
            </svg>
          </a>
        ))}
      </div>

      <a
        href={GOOGLE_REVIEW_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.cta}
      >
        Share your experience →
      </a>
    </div>
  );
}
