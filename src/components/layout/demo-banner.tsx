import { isDemoMode } from "@/lib/config";
import { resetDemoAction } from "@/lib/auth/actions";

export function DemoBanner() {
  if (!isDemoMode()) return null;

  return (
    <div className="demo-banner flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center">
      <span>
        You&apos;re exploring Clinora&apos;s interactive demo. All listings and
        transactions are illustrative.
      </span>
      <form action={resetDemoAction}>
        <button
          type="submit"
          className="underline decoration-white/40 underline-offset-2 hover:decoration-white"
        >
          Reset demo
        </button>
      </form>
    </div>
  );
}
