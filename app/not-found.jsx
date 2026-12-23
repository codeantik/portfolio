import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <section className="grid min-h-[80svh] place-content-center justify-items-center py-20 text-center">
      <svg aria-hidden="true" viewBox="0 0 200 200" className="w-44">
        <circle cx="100" cy="100" r="80" className="fill-blood" />
        <path d="M30 104Q100 128 170 104" fill="none" strokeWidth="6" className="stroke-ink" />
      </svg>
      <h1 className="mt-8 text-6xl leading-none lg:text-8xl">Nothing here is watching</h1>
      <p className="mt-4 text-xl">This page does not exist, or it vanished.</p>
      <Link href="/" className="btn mt-8">Back to the portfolio</Link>
    </section>
  );
}
