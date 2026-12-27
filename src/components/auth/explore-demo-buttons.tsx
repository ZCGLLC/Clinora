import { Button } from "@/components/ui/button";

export function ExploreDemoButtons() {
  return (
    <div className="rounded-xl bg-[#F3F6F5] p-4 text-left">
      <p className="font-medium text-[#102A36]">Explore demo</p>
      <p className="mt-1 text-xs leading-relaxed">
        Open a private fictional workspace as a practitioner or clinic owner. A signed-in Clinova account stays separate. Administrative access requires signing in.
      </p>
      <div className="mt-3 grid gap-2">
        <Button asChild variant="outline">
          <a href="/demo/enter?role=practitioner">Explore as a Practitioner</a>
        </Button>
        <Button asChild variant="outline">
          <a href="/demo/enter?role=clinic">Explore as a Clinic Owner</a>
        </Button>
      </div>
    </div>
  );
}
