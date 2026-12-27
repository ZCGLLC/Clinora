import { Button } from "@/components/ui/button";

export function ExploreDemoButtons() {
  return (
    <div className="rounded-xl bg-[#F3F6F5] p-4 text-left">
      <p className="font-medium text-[#102A36]">Explore demo</p>
      <p className="mt-1 text-xs leading-relaxed">
        Sign in with a fictional practitioner or clinic account. The password is the demonstration password configured for this preview. Administrative access requires signing in.
      </p>
      <div className="mt-3 grid gap-2">
        <Button asChild variant="outline">
          <a href="/login?email=sara.ahmed%40clinova.demo">Sign in as a Practitioner</a>
        </Button>
        <Button asChild variant="outline">
          <a href="/login?email=owner%40dental7.demo">Sign in as a Clinic Owner</a>
        </Button>
      </div>
    </div>
  );
}
