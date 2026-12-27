import Link from "@/components/ui/link";

export default function NotFound() {
  return (
    <div className="container-page py-20">
      <h1 className="section-heading">Page Not Found</h1>
      <p className="prose-muted mt-3 max-w-xl">
        This page is unavailable. The listing may have been removed, or the address may be incomplete.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="text-sm font-medium text-[#087F78] hover:underline">Return home</Link>
        <Link href="/clinics" className="text-sm font-medium text-[#087F78] hover:underline">Find clinics</Link>
        <Link href="/professionals" className="text-sm font-medium text-[#087F78] hover:underline">Find professionals</Link>
      </div>
    </div>
  );
}
