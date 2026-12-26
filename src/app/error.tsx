"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-page py-20">
      <h1 className="section-heading">Something Went Wrong</h1>
      <p className="prose-muted mt-3 max-w-xl">
        The page could not be loaded. You can try again or return to search.
      </p>
      <button type="button" onClick={reset} className="mt-6 rounded-full bg-[#087F78] px-4 py-2 text-sm text-white">
        Try again
      </button>
    </div>
  );
}
