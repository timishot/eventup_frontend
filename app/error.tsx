"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page lost"><h1>That didn&apos;t load</h1><p>We couldn&apos;t reach the events just now. Nothing of yours is lost.</p><button className="button" onClick={reset}>Try again</button></div>
  );
}
