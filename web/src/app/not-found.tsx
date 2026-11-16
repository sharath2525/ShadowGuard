import Link from 'next/link';
export default function NotFound() {
  return <section className="sg-card route-state"><p className="eyebrow">PAGE NOT FOUND</p><h1>Let’s get you back to your radar.</h1><p>This page doesn’t exist. Your position lookup starts on the market radar.</p><Link href="/" className="btn-primary">Return to market radar</Link></section>;
}
