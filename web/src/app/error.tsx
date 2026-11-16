'use client';
import Link from 'next/link';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="sg-card route-state" role="alert"><p className="eyebrow">DATA UNAVAILABLE</p><h1>We couldn’t load this view.</h1><p>The data request did not complete. Try again or review the project’s security information.</p><div className="product-intro__actions"><button type="button" className="btn-primary" onClick={reset}>Try again</button><Link href="/security" className="btn-secondary">Security & evidence</Link></div></section>;
}
