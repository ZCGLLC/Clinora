import Link from "@/components/ui/link";
import { Building2, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Get Started" };

export default async function GetStartedPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const params = await searchParams;
  void params;

  return (
    <div className="container-page py-16 md:py-24">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Create your account</p>
        <h1 className="section-heading mt-3">How Will You Use Clinova?</h1>
        <p className="prose-muted mt-4">
          You can hold both roles under one account and switch dashboards later.
        </p>
      </div>
      <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
        <Link
          href="/register?role=practitioner"
          className="group rounded-[1.5rem] border border-[#E5EAE9] bg-white p-8 shadow-sm transition hover:-translate-y-0.5 hover:border-[#087F78]/40 hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DDF3EE] text-[#087F78]">
            <Stethoscope className="h-5 w-5" />
          </div>
          <h2 className="mt-6 text-2xl font-semibold text-[#102A36]">
            I Am A Healthcare Professional
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
            Find clinical space, discover opportunities and grow your professional practice.
          </p>
          <span className="mt-6 inline-flex text-sm font-medium text-[#087F78] group-hover:underline">
            Continue as practitioner
          </span>
        </Link>
        <Link
          href="/register?role=clinic"
          className="group rounded-[1.5rem] border border-[#E5EAE9] bg-white p-8 shadow-sm transition hover:-translate-y-0.5 hover:border-[#087F78]/40 hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#102A36] text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <h2 className="mt-6 text-2xl font-semibold text-[#102A36]">
            I Own Or Manage A Clinic
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
            List your facilities, find qualified professionals and manage your clinical operations.
          </p>
          <span className="mt-6 inline-flex text-sm font-medium text-[#087F78] group-hover:underline">
            Continue as clinic owner
          </span>
        </Link>
      </div>
      <p className="mt-8 text-center text-sm text-[#64748B]">
        Want to review the numbers first?{" "}
        <Link href="/earnings-calculator" className="font-medium text-[#087F78] hover:underline">
          Open the earnings calculator
        </Link>
      </p>
      <p className="mt-10 text-center text-sm text-[#64748B]">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-[#087F78] hover:underline">
          Log in
        </Link>
      </p>
      <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-dashed border-[#E5EAE9] bg-[#FAFBFA] p-5 text-center text-sm text-[#64748B]">
        Demo shortcut:{" "}
        <Button asChild variant="link" className="h-auto p-0">
          <Link href="/login">Sign in with a demonstration account</Link>
        </Button>
      </div>
    </div>
  );
}
