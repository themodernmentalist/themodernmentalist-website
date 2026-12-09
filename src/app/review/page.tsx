import type { Metadata } from "next";
import Nav from "@/components/Nav";
import ReviewCard from "@/components/ReviewCard";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Thank you | The Modern Mentalist",
  description:
    "Thank you for having Edwin at your event. If you have a minute, share a few words about your experience on Google.",
  alternates: {
    canonical: "/review",
  },
  // A page for sharing directly with guests and clients, not for search.
  robots: {
    index: false,
    follow: true,
  },
};

export default function ReviewPage() {
  return (
    <>
      <Nav />
      <main className={styles.page}>
        <ReviewCard />
      </main>
    </>
  );
}
