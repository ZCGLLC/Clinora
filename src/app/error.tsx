"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-page py-20">
      <h1 className="section-heading">Something Went Wrong</h1>
      <p className="prose-muted mt-3 max-w-xl">
        The page could not be loaded. Clinova may be busy or your connection may have dropped. Wait a moment, then try again.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="rounded-full bg-[#087F78] px-4 py-2 text-sm text-white">
          Try again
        </button>
        <button type="button" onClick={() => window.location.reload()} className="rounded-full border border-[#E5EAE9] px-4 py-2 text-sm text-[#102A36]">
          Reload page
        </button>
      </div>
    </div>
  );
}
