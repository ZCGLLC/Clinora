export const metadata = { title: "Cookies" };

export default function Page() {
  return (
    <div className="container-narrow py-16">
      <p className="eyebrow">Legal</p>
      <h1 className="section-heading mt-3">Cookies</h1>
      <div className="prose-muted mt-8 space-y-4 text-sm">
        <p>
          This cookies policy is a placeholder for Clinova&apos;s commercial launch documentation.
          It explains how the platform handles account data for healthcare professionals and clinics.
        </p>
        <p>
          Clinova is a business-to-business marketplace. This version does not create patient accounts
          or process identifiable patient medical records as marketplace content.
        </p>
        <p>
          Credential documents uploaded for verification are treated as sensitive and stored privately.
          Demonstration mode uses fictional data only.
        </p>
      </div>
    </div>
  );
}
