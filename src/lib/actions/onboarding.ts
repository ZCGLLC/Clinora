"use server";

import { DEMO_LIMITS } from "@/lib/demo/limits";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { updateDemoStore, getDemoStore } from "@/lib/demo/store";
import { slugify } from "@/lib/utils";
import type {
  EmploymentRecord,
  PractitionerProcedure,
  Specialty,
  VerificationStatus,
  WeeklyAvailability,
} from "@/types";
import { anyOffPlatformPaymentRequest, PAYMENT_REQUEST_BLOCKED } from "@/lib/messages/safety";
import { extractEvidence } from "@/lib/verification/extract";

export type OnboardingResult = { success: boolean; error?: string; message?: string };

const emptyAvailability: WeeklyAvailability = {
  monday: [{ start: "09:00", end: "17:00" }],
  tuesday: [{ start: "09:00", end: "17:00" }],
  wednesday: [{ start: "09:00", end: "17:00" }],
  thursday: [{ start: "09:00", end: "17:00" }],
  friday: [{ start: "09:00", end: "14:00" }],
  saturday: [],
  sunday: [],
};

type PractitionerOnboardingInput = {
  legalName?: string;
  displayName?: string;
  phone?: string;
  city?: string;
  preferredLocations?: string[];
  profession?: string;
  primarySpecialty?: Specialty;
  subspecialties?: string[];
  pmdcNumber?: string;
  registrationExpiry?: string;
  education?: string;
  institution?: string;
  graduationYear?: number;
  yearsExperience?: number;
  bio?: string;
  procedures?: Array<{
    name: string;
    specialty: Specialty;
    yearsExperience: number;
    notes?: string;
  }>;
  employmentHistory?: Array<{
    organization: string;
    position: string;
    startDate: string;
    endDate?: string;
    responsibilities: string;
    proceduresPerformed: string[];
    references?: string;
  }>;
  travelRadiusKm?: number;
  hourlyRateExpectation?: number;
  willingToRentSpace?: boolean;
  willingToAcceptVisiting?: boolean;
  publicConsent?: boolean;
  availability?: WeeklyAvailability;
  submit?: boolean;
};

export async function savePractitionerOnboarding(
  payload: PractitionerOnboardingInput,
): Promise<OnboardingResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };

  if (anyOffPlatformPaymentRequest(payload.displayName, payload.bio, payload.education, payload.institution, payload.profession, payload.subspecialties,
    ...(payload.procedures ?? []).flatMap((item) => [item.name, item.notes]),
    ...(payload.employmentHistory ?? []).flatMap((item) => [item.organization, item.position, item.responsibilities, item.references]))) {
    return { success: false, error: PAYMENT_REQUEST_BLOCKED };
  }
  const existing = (await getDemoStore()).practitioners.find((p) => p.userId === session.userId);
  if (existing?.isDemo && existing.verificationStatus === "verified") {
    return {
      success: true,
      message:
        "This demonstration profile is already verified. The published listing was left unchanged. Use Reset demo to restore the original catalogue.",
    };
  }

  const now = new Date().toISOString();
  await updateDemoStore((store) => {
    let profile = store.practitioners.find((p) => p.userId === session.userId);
    if (!profile) {
      profile = {
        id: `prac-${crypto.randomUUID()}`,
        userId: session.userId,
        legalName: session.fullName,
        displayName: session.fullName,
        email: session.email,
        phone: "",
        city: "Karachi",
        preferredLocations: [],
        profession: "Dentist",
        primarySpecialty: "Dentistry",
        subspecialties: [],
        education: "",
        institution: "",
        yearsExperience: 0,
        bio: "",
        procedures: [],
        employmentHistory: [],
        credentials: [],
        availability: emptyAvailability,
        travelRadiusKm: 15,
        willingToRentSpace: true,
        willingToAcceptVisiting: true,
        verificationStatus: "draft",
        publicConsent: false,
        profileCompletion: 20,
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      store.practitioners.push(profile);
      const user = store.users.find((u) => u.id === session.userId);
      if (user && !user.roles.includes("practitioner")) {
        user.roles.push("practitioner");
      }
    }

    // Whitelist only editable profile fields. Never accept id, userId,
    // verificationStatus, credentials, or forged verified procedure sources.
    if (payload.legalName !== undefined) profile.legalName = payload.legalName;
    if (payload.displayName !== undefined) profile.displayName = payload.displayName;
    if (payload.phone !== undefined) profile.phone = payload.phone;
    if (payload.city !== undefined) profile.city = payload.city;
    if (payload.preferredLocations !== undefined) {
      profile.preferredLocations = payload.preferredLocations;
    }
    if (payload.profession !== undefined) profile.profession = payload.profession;
    if (payload.primarySpecialty !== undefined) {
      profile.primarySpecialty = payload.primarySpecialty;
    }
    if (payload.subspecialties !== undefined) {
      profile.subspecialties = payload.subspecialties;
    }
    if (payload.pmdcNumber !== undefined) profile.pmdcNumber = payload.pmdcNumber;
    if (payload.registrationExpiry !== undefined) {
      profile.registrationExpiry = payload.registrationExpiry;
    }
    if (payload.education !== undefined) profile.education = payload.education;
    if (payload.institution !== undefined) profile.institution = payload.institution;
    if (payload.graduationYear !== undefined) {
      profile.graduationYear = payload.graduationYear;
    }
    if (payload.yearsExperience !== undefined) {
      profile.yearsExperience = payload.yearsExperience;
    }
    if (payload.bio !== undefined) profile.bio = payload.bio;
    if (payload.travelRadiusKm !== undefined) {
      profile.travelRadiusKm = payload.travelRadiusKm;
    }
    if (payload.hourlyRateExpectation !== undefined) {
      profile.hourlyRateExpectation = payload.hourlyRateExpectation;
    }
    if (payload.willingToRentSpace !== undefined) {
      profile.willingToRentSpace = payload.willingToRentSpace;
    }
    if (payload.willingToAcceptVisiting !== undefined) {
      profile.willingToAcceptVisiting = payload.willingToAcceptVisiting;
    }
    if (payload.publicConsent !== undefined) {
      profile.publicConsent = Boolean(payload.publicConsent);
    }
    if (payload.availability !== undefined) {
      profile.availability = payload.availability;
    }
    if (payload.procedures !== undefined) {
      profile.procedures = payload.procedures.map(
        (proc, index): PractitionerProcedure => ({
          id: `proc-${index}`,
          name: proc.name,
          specialty: proc.specialty,
          yearsExperience: proc.yearsExperience,
          source: "self_reported",
          notes: proc.notes,
        }),
      );
    }
    if (payload.employmentHistory !== undefined) {
      profile.employmentHistory = payload.employmentHistory.map(
        (job, index): EmploymentRecord => ({
          id: `emp-${index}`,
          organization: job.organization,
          position: job.position,
          startDate: job.startDate,
          endDate: job.endDate,
          responsibilities: job.responsibilities,
          proceduresPerformed: job.proceduresPerformed,
          references: job.references,
        }),
      );
    }

    profile.email = session.email;
    profile.userId = session.userId;
    profile.updatedAt = now;

    // Users cannot self-assign verified / rejected / suspended statuses.
    if (
      profile.verificationStatus === "verified" ||
      profile.verificationStatus === "rejected" ||
      profile.verificationStatus === "suspended" ||
      profile.verificationStatus === "expired"
    ) {
      // Leave admin-set terminal statuses alone unless submitting again from draft paths.
    } else if (!payload.submit) {
      if (
        profile.verificationStatus !== "pending_review" &&
        profile.verificationStatus !== "additional_info_required"
      ) {
        profile.verificationStatus = "draft";
      }
    }

    profile.profileCompletion = Math.min(
      100,
      [
        profile.legalName,
        profile.phone,
        profile.city,
        profile.pmdcNumber,
        profile.education,
        profile.procedures.length > 0,
        profile.employmentHistory.length > 0,
        profile.credentials.length > 0,
        profile.publicConsent,
      ].filter(Boolean).length * 11,
    );

    if (payload.submit && !(profile.isDemo && profile.verificationStatus === "verified")) {
      profile.verificationStatus = "pending_review";
      store.notifications.push({
        id: `notif-${crypto.randomUUID()}`,
        userId: "user-admin",
        title: "Practitioner submitted for review",
        body: `${profile.displayName} submitted credentials for verification.`,
        href: "/dashboard/admin/practitioners",
        read: false,
        createdAt: now,
      });
      store.auditLogs.push({
        id: `audit-${crypto.randomUUID()}`,
        actorUserId: session.userId,
        action: "practitioner.submitted",
        entityType: "practitioner",
        entityId: profile.id,
        createdAt: now,
      });
    }
  });

  revalidatePath("/onboarding/practitioner");
  revalidatePath("/dashboard/practitioner");
  return { success: true };
}

export async function saveClinicOnboarding(input: {
  ownerName?: string;
  ownerPosition?: string;
  clinicName?: string;
  description?: string;
  clinicType?: string;
  specialties?: Specialty[];
  address?: string;
  city?: string;
  area?: string;
  latitude?: number;
  longitude?: number;
  contactPhone?: string;
  contactEmail?: string;
  amenities?: string[];
  resourceName?: string;
  resourceType?: string;
  hourlyPrice?: number;
  halfDayPrice?: number;
  fullDayPrice?: number;
  photoUrl?: string;
  cancellationPolicy?: string;
  submit?: boolean;
}): Promise<OnboardingResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };
  if (anyOffPlatformPaymentRequest(input.clinicName, input.description, input.cancellationPolicy, input.address, input.resourceName, input.resourceType, input.amenities)) {
    return { success: false, error: PAYMENT_REQUEST_BLOCKED };
  }

  const now = new Date().toISOString();
  await updateDemoStore((store) => {
    let clinic = store.clinics.find((c) => c.ownerUserId === session.userId);
    if (!clinic) {
      const name = input.clinicName || "Untitled Clinic";
      clinic = {
        id: `clinic-${crypto.randomUUID()}`,
        ownerUserId: session.userId,
        name,
        slug: `${slugify(name)}-${Math.floor(Math.random() * 1000)}`,
        description: input.description || "",
        clinicType: input.clinicType || "Dental clinic",
        specialties: input.specialties || ["Dentistry"],
        address: input.address || "",
        city: input.city || "Karachi",
        area: input.area || "",
        latitude: input.latitude || 24.86,
        longitude: input.longitude || 67.0,
        operatingHours: {
          monday: "09:00–20:00",
          tuesday: "09:00–20:00",
          wednesday: "09:00–20:00",
          thursday: "09:00–20:00",
          friday: "09:00–14:00",
          saturday: "10:00–18:00",
          sunday: "Closed",
        },
        contactPhone: input.contactPhone || "",
        contactEmail: input.contactEmail || session.email,
        photos: [],
        amenities: input.amenities || [],
        verificationStatus: "draft",
        published: false,
        cancellationPolicy:
          input.cancellationPolicy ||
          "Cancel at least 24 hours before the booking start time.",
        createdAt: now,
        updatedAt: now,
        isDemo: true,
      };
      store.clinics.push(clinic);
      const user = store.users.find((u) => u.id === session.userId);
      if (user && !user.roles.includes("clinic_owner")) {
        user.roles.push("clinic_owner");
        user.activeDashboard = "clinic";
      }
    } else {
      if (input.clinicName) {
        clinic.name = input.clinicName;
        clinic.slug = `${slugify(input.clinicName)}-${clinic.id.slice(-4)}`;
      }
      if (input.description !== undefined) clinic.description = input.description;
      if (input.clinicType) clinic.clinicType = input.clinicType;
      if (input.specialties) clinic.specialties = input.specialties;
      if (input.address !== undefined) clinic.address = input.address;
      if (input.city) clinic.city = input.city;
      if (input.area !== undefined) clinic.area = input.area;
      if (input.contactPhone !== undefined) clinic.contactPhone = input.contactPhone;
      if (input.contactEmail !== undefined) clinic.contactEmail = input.contactEmail;
      if (input.amenities) clinic.amenities = input.amenities;
      if (input.cancellationPolicy) clinic.cancellationPolicy = input.cancellationPolicy;
      clinic.ownerUserId = session.userId;
      clinic.updatedAt = now;
      // Never allow clients to publish or self-verify.
      if (clinic.verificationStatus === "draft" || clinic.verificationStatus === "additional_info_required") {
        clinic.published = false;
      }
    }

    if (input.photoUrl) {
      const photoId = `${clinic.id}-photo-${clinic.photos.length + 1}`;
      clinic.photos.push({
        id: photoId,
        url: input.photoUrl,
        alt: `${clinic.name} photo`,
        isCover: clinic.photos.length === 0,
      });
      if (!clinic.coverPhotoId) clinic.coverPhotoId = photoId;
    }

    if (input.resourceName && input.hourlyPrice) {
      const existing = store.resources.find(
        (r) => r.clinicId === clinic!.id && r.name === input.resourceName,
      );
      if (!existing) {
        store.resources.push({
          id: `resource-${crypto.randomUUID()}`,
          clinicId: clinic.id,
          name: input.resourceName,
          resourceType: input.resourceType || "Treatment room",
          description: "Added during clinic onboarding.",
          equipment: [],
          supportingStaff: [],
          hourlyPrice: input.hourlyPrice,
          halfDayPrice: input.halfDayPrice || input.hourlyPrice * 4,
          fullDayPrice: input.fullDayPrice || input.hourlyPrice * 7,
          includedConsumables: ["Gloves", "Masks"],
          available: true,
          createdAt: now,
        });
      }
    }

    if (input.submit) {
      clinic.verificationStatus = "pending_review";
      clinic.published = false;
      store.notifications.push({
        id: `notif-${crypto.randomUUID()}`,
        userId: "user-admin",
        title: "Clinic submitted for review",
        body: `${clinic.name} is awaiting verification.`,
        href: "/dashboard/admin/clinics",
        read: false,
        createdAt: now,
      });
    }
  });

  revalidatePath("/onboarding/clinic");
  revalidatePath("/dashboard/clinic");
  return { success: true };
}

export async function addCredentialDocument(input: {
  entityType: "practitioner" | "clinic";
  type: "identity" | "registration" | "degree" | "certification" | "employment_letter" | "other";
  fileName: string;
}): Promise<OnboardingResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };
  const store = await getDemoStore();
  const now = new Date().toISOString();

  if (input.entityType === "practitioner") {
    const profile = store.practitioners.find((p) => p.userId === session.userId);
    if (!profile) return { success: false, error: "Create your practitioner profile first." };
    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
    await updateDemoStore((s) => {
      const p = s.practitioners.find((x) => x.id === profile.id);
      if (!p) return;
      p.credentials.push({
        id: `cred-${crypto.randomUUID()}`,
        type: input.type,
        fileName: safeName,
        storagePath: `demo/credentials/${profile.id}/${safeName}`,
        uploadedAt: now,
        status: "pending_review" as VerificationStatus,
      });
      if (p.verificationStatus === "verified") {
        // Uploading new evidence does not keep an unverified self-upgrade path;
        // verified status can only be set by admin review actions.
      }
      p.updatedAt = now;
    });
  }

  revalidatePath("/onboarding/practitioner");
  revalidatePath("/dashboard/practitioner/verification");
  return { success: true };
}

const EVIDENCE_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "text/plain"]);

export async function uploadPrivateEvidence(formData: FormData): Promise<OnboardingResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };
  const entityType = formData.get("entityType") === "clinic" ? "clinic" : "practitioner";
  const requestedType = String(formData.get("type") || "registration");
  const type = (["identity", "registration", "degree", "certification", "employment_letter", "other"].includes(requestedType)
    ? requestedType
    : "other") as "identity" | "registration" | "degree" | "certification" | "employment_letter" | "other";
  const store = await getDemoStore();
  const practitioner = store.practitioners.find((item) => item.userId === session.userId);
  const clinic = store.clinics.find((item) => item.ownerUserId === session.userId);
  if (entityType === "practitioner" && !practitioner) return { success: false, error: "Create your practitioner profile first." };
  if (entityType === "clinic" && !clinic) return { success: false, error: "Create your clinic profile first." };

  const uploaded = formData.get("file");
  let fileName = "synthetic-registration.txt";
  let mimeType = "text/plain";
  let text = `Name: ${entityType === "clinic" ? clinic?.name : practitioner?.legalName}\nIssuer: Demonstration council\nRegistration: DEMO-1001\n2027-12-31\nSynthetic evidence only.`;
  let bytes = Buffer.from(text, "utf8");
  if (uploaded instanceof File && uploaded.size > 0) {
    if (!EVIDENCE_TYPES.has(uploaded.type)) return { success: false, error: "Use a PDF, PNG, JPEG, or plain text file." };
    if (uploaded.size > 1_000_000) return { success: false, error: "Keep evidence files under 1 MB." };
    fileName = uploaded.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
    mimeType = uploaded.type;
    bytes = Buffer.from(await uploaded.arrayBuffer());
    text = mimeType === "text/plain" || mimeType === "application/pdf" ? bytes.toString("utf8") : "";
  }
  const contentBase64 = bytes.toString("base64");
  const evidenceError = (files: NonNullable<typeof store.privateFiles>) => {
    if (files.filter((file) => file.ownerUserId === session.userId).length >= DEMO_LIMITS.evidencePerUser) {
      return `Keep at most ${DEMO_LIMITS.evidencePerUser} evidence files. Remove one before adding another.`;
    }
    const used = files.reduce((sum, file) => sum + file.contentBase64.length, 0);
    if (used + contentBase64.length > DEMO_LIMITS.evidenceTotalChars) {
      return "Evidence storage for this preview is full. Use the synthetic example or a smaller file.";
    }
    return "";
  };
  const limitError = evidenceError(store.privateFiles || []);
  if (limitError) return { success: false, error: limitError };
  const expectedName = entityType === "clinic" ? clinic?.name : practitioner?.legalName;
  const extracted = text ? extractEvidence(text, expectedName) : { flags: ["Image evidence needs a reviewer to read the original file."], source: "manual" as const };
  const fileId = `file-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  let saveError = "";
  await updateDemoStore((current) => {
    current.privateFiles = current.privateFiles || [];
    saveError = evidenceError(current.privateFiles);
    if (saveError) return;
    current.privateFiles.push({
      id: fileId,
      ownerUserId: session.userId,
      entityType,
      entityId: entityType === "clinic" ? clinic!.id : practitioner!.id,
      fileName,
      mimeType,
      contentBase64,
      extracted,
      createdAt: now,
    });
    if (entityType === "practitioner") {
      const profile = current.practitioners.find((item) => item.id === practitioner!.id);
      profile?.credentials.push({
        id: `cred-${crypto.randomUUID()}`,
        type,
        fileName,
        storagePath: fileId,
        uploadedAt: now,
        status: "pending_review",
        reviewNotes: extracted.flags.join(" "),
      });
    } else if (clinic) {
      const row = current.clinics.find((item) => item.id === clinic.id);
      if (row && row.verificationStatus === "draft") row.verificationStatus = "pending_review";
    }
  });
  if (saveError) return { success: false, error: saveError };
  revalidatePath("/dashboard/practitioner/verification");
  revalidatePath("/dashboard/clinic/verification");
  return { success: true, message: extracted.flags.length ? extracted.flags.join(" ") : "Evidence saved for review. It is not approved yet." };
}

export async function submitVerification(entityType: "practitioner" | "clinic"): Promise<OnboardingResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };
  const store = await getDemoStore();
  if (entityType === "practitioner") {
    const profile = store.practitioners.find((item) => item.userId === session.userId);
    if (!profile) return { success: false, error: "Create your practitioner profile first." };
    if (profile.credentials.length === 0) return { success: false, error: "Upload identity or registration evidence before submitting." };
  } else {
    const clinic = store.clinics.find((item) => item.ownerUserId === session.userId);
    if (!clinic) return { success: false, error: "Create your clinic profile first." };
    const files = (store.privateFiles || []).filter((item) => item.entityId === clinic.id);
    if (files.length === 0) return { success: false, error: "Upload clinic registration evidence before submitting." };
  }
  await updateDemoStore((current) => {
    if (entityType === "practitioner") {
      const profile = current.practitioners.find((item) => item.userId === session.userId);
      if (profile && profile.verificationStatus !== "verified") profile.verificationStatus = "pending_review";
    } else {
      const clinic = current.clinics.find((item) => item.ownerUserId === session.userId);
      if (clinic && clinic.verificationStatus !== "verified") clinic.verificationStatus = "pending_review";
    }
  });
  revalidatePath("/dashboard/practitioner/verification");
  revalidatePath("/dashboard/clinic/verification");
  revalidatePath("/dashboard/admin/credentials");
  return { success: true, message: "Submitted for review. Approval is a separate reviewer decision." };
}

export async function removePrivateEvidence(fileId: string): Promise<OnboardingResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };
  await updateDemoStore((store) => {
    const file = (store.privateFiles || []).find((item) => item.id === fileId);
    if (!file || file.ownerUserId !== session.userId) return;
    store.privateFiles = (store.privateFiles || []).filter((item) => item.id !== fileId);
    const profile = store.practitioners.find((item) => item.userId === session.userId);
    if (profile) profile.credentials = profile.credentials.filter((item) => item.storagePath !== fileId);
  });
  revalidatePath("/dashboard/practitioner/verification");
  revalidatePath("/dashboard/clinic/verification");
  return { success: true };
}
