import { CLINIC_CATEGORIES, PRACTITIONER_CATEGORIES } from "@/lib/reputation/config";
import type {
  BookingDecision,
  MarketplaceEngagement,
  MarketplaceReview,
  ReputationDataset,
  ResponseSample,
  ReviewResponse,
} from "@/lib/reputation/types";
import type { Clinic, PractitionerProfile } from "@/types";

const CLINIC_COMMENTS = [
  "The treatment room matched the listing and the session started on time.",
  "Equipment was ready and the assistant coordinated the handover clearly.",
  "A practical space for a demonstration rental, with a few supply notes.",
  "Communication was prompt and the chair setup was straightforward.",
  "The room was clean. One promised consumable was not on the tray.",
];

const PRACTITIONER_COMMENTS = [
  "Arrived prepared and followed the clinic handover checklist.",
  "Professional with the team and careful with shared equipment.",
  "Communication was clear. Setup took a little longer than planned.",
  "Reliable cover for the booked session.",
  "Courteous collaboration with the assistant throughout the day.",
];

function daysAgo(days: number, hour = 11): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

function score(seed: number, floor: number): number {
  return Math.min(5, Math.max(1, floor + (seed % 3) - 1));
}

function addPractitionerHistory(
  clinics: Clinic[],
  practitioners: PractitionerProfile[],
  engagements: MarketplaceEngagement[],
  marketplaceReviews: MarketplaceReview[],
) {
  const targets = [
    { id: "prac-1", reviews: 6, overall: 4 },
    { id: "prac-2", reviews: 22, overall: 5 },
    { id: "prac-3", reviews: 8, overall: 4 },
  ];
  targets.forEach((target, targetIndex) => {
    const practitioner = practitioners.find((item) => item.id === target.id);
    if (!practitioner) return;
    const existing = marketplaceReviews.filter((review) => review.targetType === "practitioner" && review.targetId === practitioner.id).length;
    const needed = Math.max(0, target.reviews - existing);
    for (let n = 0; n < needed; n += 1) {
      const clinic = clinics[(targetIndex + n) % Math.min(clinics.length, 6)];
      if (!clinic) continue;
      const engagementId = `eng-history-${practitioner.id}-${n}`;
      const kind = n % 2 === 0 ? "chair_rental" : "visiting_assignment";
      const overall = target.overall === 5 && n % 8 === 0 ? 4 : target.overall;
      engagements.push({
        id: engagementId,
        kind,
        clinicId: clinic.id,
        practitionerId: practitioner.id,
        clinicOwnerUserId: clinic.ownerUserId,
        practitionerUserId: practitioner.userId,
        status: "completed",
        label: kind === "visiting_assignment" ? "Visiting specialist assignment" : "Dental chair rental",
        scheduledAt: daysAgo(70 + n),
        completedAt: daysAgo(66 + n),
        isDemo: true,
      });
      marketplaceReviews.push({
        id: `mrev-p-${engagementId}`,
        engagementId,
        reviewerUserId: practitioner.userId,
        reviewerRole: "practitioner",
        targetType: "clinic",
        targetId: clinic.id,
        categories: categories(CLINIC_CATEGORIES, n, 4, false),
        overall: clinic.id === "clinic-1" ? 5 : 4,
        wouldWorkAgain: n % 5 === 0 ? "unsure" : "yes",
        comment: CLINIC_COMMENTS[n % CLINIC_COMMENTS.length],
        improvement: "",
        tags: ["Clean environment"],
        submittedAt: daysAgo(65 + n),
        updatedAt: daysAgo(65 + n),
        edited: false,
        moderation: "visible",
        isDemo: true,
      });
      marketplaceReviews.push({
        id: `mrev-c-${engagementId}`,
        engagementId,
        reviewerUserId: clinic.ownerUserId,
        reviewerRole: "clinic",
        targetType: "practitioner",
        targetId: practitioner.id,
        categories: categories(PRACTITIONER_CATEGORIES, n + 1, target.overall === 5 ? 5 : 4, false),
        overall,
        wouldWorkAgain: overall >= 4 && n % 6 !== 0 ? "yes" : "unsure",
        comment: PRACTITIONER_COMMENTS[n % PRACTITIONER_COMMENTS.length],
        improvement: overall < 5 ? "Confirm the room setup before arrival." : "",
        tags: ["Professional conduct", "Arrived on time"],
        submittedAt: daysAgo(65 + n),
        updatedAt: daysAgo(65 + n),
        edited: false,
        moderation: "visible",
        isDemo: true,
      });
    }
  });
}

function categories(
  keys: readonly { key: string }[],
  seed: number,
  floor: number,
  allowNa: boolean,
): Record<string, number | "na"> {
  const result: Record<string, number | "na"> = {};
  keys.forEach((item, index) => {
    result[item.key] = allowNa && (seed + index) % 11 === 0 ? "na" : score(seed + index, floor);
  });
  return result;
}

export function buildReputationSeed(
  clinics: Clinic[],
  practitioners: PractitionerProfile[],
): ReputationDataset {
  const engagements: MarketplaceEngagement[] = [];
  const marketplaceReviews: MarketplaceReview[] = [];
  const reviewResponses: ReviewResponse[] = [];
  const responseSamples: ResponseSample[] = [];
  const bookingDecisions: BookingDecision[] = [];

  const publicPractitioners = practitioners.filter((item) => item.verificationStatus === "verified");

  clinics.forEach((clinic, clinicIndex) => {
    const reviewTarget = clinicIndex === 0 ? 22 : clinicIndex === 1 ? 8 : clinicIndex === 2 ? 3 : clinicIndex < 8 ? 6 : clinicIndex < 12 ? 2 : 0;
    for (let n = 0; n < reviewTarget; n += 1) {
      const practitioner = publicPractitioners[(clinicIndex * 3 + n) % publicPractitioners.length];
      if (!practitioner) continue;
      const engagementId = `eng-${clinic.id}-${n}`;
      const kind = n % 3 === 0 ? "chair_rental" : n % 3 === 1 ? "room_rental" : "visiting_assignment";
      engagements.push({
        id: engagementId,
        kind,
        clinicId: clinic.id,
        practitionerId: practitioner.id,
        clinicOwnerUserId: clinic.ownerUserId,
        practitionerUserId: practitioner.userId,
        status: "completed",
        label: kind === "visiting_assignment" ? "Visiting specialist assignment" : kind === "chair_rental" ? "Dental chair rental" : "Treatment room rental",
        scheduledAt: daysAgo(40 + n),
        completedAt: daysAgo(36 + n),
        isDemo: true,
      });

      const floor = clinicIndex === 0 ? 4 : clinicIndex % 4 === 0 ? 3 : 4;
      const practitionerOverall = clinicIndex === 0 ? (n % 7 === 0 ? 4 : 5) : score(clinicIndex + n, floor);
      const clinicOverall = practitionerOverall === 5 && n % 5 === 0 ? 4 : practitionerOverall;
      marketplaceReviews.push({
        id: `mrev-p-${engagementId}`,
        engagementId,
        reviewerUserId: practitioner.userId,
        reviewerRole: "practitioner",
        targetType: "clinic",
        targetId: clinic.id,
        categories: categories(CLINIC_CATEGORIES, clinicIndex + n, floor, true),
        overall: practitionerOverall,
        wouldWorkAgain: practitionerOverall >= 5 && n % 4 !== 0 ? "yes" : practitionerOverall <= 3 ? "no" : n % 3 === 0 ? "unsure" : "yes",
        comment: CLINIC_COMMENTS[(clinicIndex + n) % CLINIC_COMMENTS.length],
        improvement: practitionerOverall < 5 ? "Confirm supply lists before the session." : "",
        tags: practitionerOverall >= 4 ? ["Clean environment", "Professional staff"] : ["Accurate listing"],
        submittedAt: daysAgo(35 + n),
        updatedAt: daysAgo(35 + n),
        edited: false,
        moderation: "visible",
        isDemo: true,
      });
      marketplaceReviews.push({
        id: `mrev-c-${engagementId}`,
        engagementId,
        reviewerUserId: clinic.ownerUserId,
        reviewerRole: "clinic",
        targetType: "practitioner",
        targetId: practitioner.id,
        categories: categories(PRACTITIONER_CATEGORIES, clinicIndex + n + 2, floor, true),
        overall: clinicOverall,
        wouldWorkAgain: clinicOverall >= 5 && n % 5 !== 0 ? "yes" : clinicOverall <= 3 ? "no" : "unsure",
        comment: PRACTITIONER_COMMENTS[(clinicIndex + n) % PRACTITIONER_COMMENTS.length],
        improvement: clinicOverall < 5 ? "Share arrival timing earlier." : "",
        tags: ["Professional conduct", "Well prepared"],
        submittedAt: daysAgo(34 + n),
        updatedAt: daysAgo(34 + n),
        edited: false,
        moderation: "visible",
        isDemo: true,
      });
      if (n === 0 && clinicIndex < 4) {
        reviewResponses.push({
          id: `resp-${engagementId}`,
          reviewId: `mrev-p-${engagementId}`,
          authorUserId: clinic.ownerUserId,
          body: "Thank you for the demonstration feedback. We will keep the supply checklist visible at handover.",
          createdAt: daysAgo(33 + n),
          updatedAt: daysAgo(33 + n),
          edited: false,
        });
      }
    }

    for (let n = 0; n < 6; n += 1) {
      bookingDecisions.push({
        id: `decision-${clinic.id}-${n}`,
        clinicId: clinic.id,
        practitionerId: publicPractitioners[n % publicPractitioners.length]?.id || "prac-1",
        status: n === 5 ? "declined" : n === 4 ? "pending" : "accepted",
      });
      responseSamples.push({
        id: `sample-${clinic.id}-${n}`,
        entityType: "clinic",
        entityId: clinic.id,
        receivedAt: daysAgo(20 + n, 9),
        respondedAt: daysAgo(20 + n, clinicIndex === 0 ? 12 : 16),
        automated: n === 0,
      });
    }
  });

  addPractitionerHistory(clinics, practitioners, engagements, marketplaceReviews);

  publicPractitioners.slice(0, 12).forEach((practitioner, index) => {
    for (let n = 0; n < 6; n += 1) {
      responseSamples.push({
        id: `psample-${practitioner.id}-${n}`,
        entityType: "practitioner",
        entityId: practitioner.id,
        receivedAt: daysAgo(18 + n, 8),
        respondedAt: daysAgo(18 + n, 8 + (index % 4) + 1),
        automated: false,
      });
    }
  });

  const dental7 = clinics.find((clinic) => clinic.id === "clinic-1") || clinics[0];
  const sara = practitioners.find((item) => item.id === "prac-1") || practitioners[0];
  if (dental7 && sara) {
    engagements.push({
      id: "eng-dental7-sara-open",
      kind: "chair_rental",
      clinicId: dental7.id,
      practitionerId: sara.id,
      clinicOwnerUserId: dental7.ownerUserId,
      practitionerUserId: sara.userId,
      status: "completed",
      label: "Dental chair rental",
      scheduledAt: daysAgo(2, 10),
      completedAt: daysAgo(1, 16),
      isDemo: true,
    });
    engagements.push({
      id: "eng-dental7-sara-pending",
      kind: "room_rental",
      clinicId: dental7.id,
      practitionerId: sara.id,
      clinicOwnerUserId: dental7.ownerUserId,
      practitionerUserId: sara.userId,
      status: "pending",
      label: "Treatment room rental",
      scheduledAt: daysAgo(-3, 10),
      isDemo: true,
    });
    engagements.push({
      id: "eng-dental7-sara-cancelled",
      kind: "visiting_assignment",
      clinicId: dental7.id,
      practitionerId: sara.id,
      clinicOwnerUserId: dental7.ownerUserId,
      practitionerUserId: sara.userId,
      status: "cancelled",
      label: "Visiting specialist assignment",
      scheduledAt: daysAgo(8, 9),
      cancelledBy: "clinic",
      isDemo: true,
    });
  }

  // A one-sided review still inside the window stays hidden from the other party.
  const hiddenClinic = clinics[3];
  const hiddenPractitioner = publicPractitioners[4];
  if (hiddenClinic && hiddenPractitioner) {
    engagements.push({
      id: "eng-hidden-window",
      kind: "clinic_rental",
      clinicId: hiddenClinic.id,
      practitionerId: hiddenPractitioner.id,
      clinicOwnerUserId: hiddenClinic.ownerUserId,
      practitionerUserId: hiddenPractitioner.userId,
      status: "completed",
      label: "Clinic space rental",
      scheduledAt: daysAgo(3),
      completedAt: daysAgo(2),
      isDemo: true,
    });
    marketplaceReviews.push({
      id: "mrev-hidden-window",
      engagementId: "eng-hidden-window",
      reviewerUserId: hiddenPractitioner.userId,
      reviewerRole: "practitioner",
      targetType: "clinic",
      targetId: hiddenClinic.id,
      categories: categories(CLINIC_CATEGORIES, 4, 4, false),
      overall: 4,
      wouldWorkAgain: "yes",
      comment: "Demonstration review waiting for the other party.",
      improvement: "",
      tags: [],
      submittedAt: daysAgo(1),
      updatedAt: daysAgo(1),
      edited: false,
      moderation: "visible",
      isDemo: true,
    });
  }

  engagements.push({
    id: "eng-expired-single",
    kind: "professional_engagement",
    clinicId: clinics[4]?.id || "clinic-1",
    practitionerId: publicPractitioners[5]?.id || "prac-2",
    clinicOwnerUserId: clinics[4]?.ownerUserId || "user-clinic-1",
    practitionerUserId: publicPractitioners[5]?.userId || "user-prac-2",
    status: "completed",
    label: "Professional engagement",
    scheduledAt: daysAgo(24),
    completedAt: daysAgo(20),
    isDemo: true,
  });
  if (publicPractitioners[5] && clinics[4]) {
    marketplaceReviews.push({
      id: "mrev-expired-single",
      engagementId: "eng-expired-single",
      reviewerUserId: publicPractitioners[5].userId,
      reviewerRole: "practitioner",
      targetType: "clinic",
      targetId: clinics[4].id,
      categories: categories(CLINIC_CATEGORIES, 2, 3, true),
      overall: 3,
      wouldWorkAgain: "unsure",
      comment: "Published after the demonstration review window closed.",
      improvement: "Share the room setup earlier.",
      tags: [],
      submittedAt: daysAgo(19),
      updatedAt: daysAgo(19),
      edited: false,
      moderation: "visible",
      isDemo: true,
    });
  }

  const featured = marketplaceReviews.filter((review) => review.targetType === "practitioner" && review.targetId === "prac-2");
  featured.forEach((review, index) => {
    review.overall = index < 2 ? 4 : 5;
    review.categories = Object.fromEntries(Object.keys(review.categories).map((key) => [key, index < 2 ? 4 : 5]));
  });

  return {
    engagements,
    marketplaceReviews,
    reviewResponses,
    reviewReports: [],
    responseSamples,
    bookingDecisions,
  };
}
