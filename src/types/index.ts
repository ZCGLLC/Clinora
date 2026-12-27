export type UserRole = "practitioner" | "clinic_owner" | "admin";

export type ActiveDashboard = "practitioner" | "clinic" | "admin";

export type VerificationStatus =
  | "draft"
  | "pending_review"
  | "additional_info_required"
  | "verified"
  | "rejected"
  | "expired"
  | "suspended";

export type BookingStatus =
  | "requested"
  | "awaiting_deposit"
  | "approved"
  | "funded"
  | "in_progress"
  | "declined"
  | "cancelled"
  | "completed"
  | "no_show";

export type OpportunityStatus =
  | "draft"
  | "open"
  | "closed"
  | "reserved"
  | "filled"
  | "cancelled"
  | "moderated";

export type ApplicationStatus =
  | "submitted"
  | "shortlisted"
  | "accepted"
  | "declined"
  | "withdrawn";

export type InvitationStatus =
  | "sent"
  | "accepted"
  | "declined"
  | "expired"
  | "withdrawn";

export type ExperienceSource = "self_reported" | "verified";

export type CredentialCheckStatus =
  | "verified"
  | "self_reported"
  | "pending_review"
  | "expired"
  | "additional_info_required";

export type BookingMode = "instant" | "approval";

export type Specialty =
  | "Dentistry"
  | "Dermatology"
  | "Aesthetic Medicine";

export interface UserAccount {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  preferredName?: string;
  notifyByEmail?: boolean;
  phone?: string;
  emailVerified: boolean;
  roles: UserRole[];
  activeDashboard: ActiveDashboard;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  suspended?: boolean;
  isDemo?: boolean;
}

export interface PractitionerProfile {
  id: string;
  userId: string;
  legalName: string;
  displayName: string;
  email: string;
  phone: string;
  city: string;
  preferredLocations: string[];
  photoUrl?: string;
  profession: string;
  primarySpecialty: Specialty;
  subspecialties: string[];
  pmdcNumber?: string;
  registrationExpiry?: string;
  education: string;
  institution: string;
  graduationYear?: number;
  yearsExperience: number;
  bio: string;
  procedures: PractitionerProcedure[];
  employmentHistory: EmploymentRecord[];
  credentials: CredentialDocument[];
  availability: WeeklyAvailability;
  travelRadiusKm: number;
  hourlyRateExpectation?: number;
  procedureCompensation?: Record<string, number>;
  willingToRentSpace: boolean;
  willingToAcceptVisiting: boolean;
  verificationStatus: VerificationStatus;
  publicConsent: boolean;
  profileCompletion: number;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
  designation?: string;
  languages?: string[];
  latitude?: number;
  longitude?: number;
  rating?: number;
  reviewCount?: number;
  completedAssignments?: number;
  responseTimeHours?: number;
  bookingReliability?: number;
  repeatEngagements?: number;
  verificationChecks?: VerificationChecks;
}

export interface VerificationChecks {
  identity: CredentialCheckStatus;
  registration: CredentialCheckStatus;
  education: CredentialCheckStatus;
  specialty: CredentialCheckStatus;
  employment: CredentialCheckStatus;
  procedures: CredentialCheckStatus;
}

export interface PractitionerProcedure {
  id: string;
  name: string;
  specialty: Specialty;
  yearsExperience: number;
  source: ExperienceSource;
  notes?: string;
  proceduresPerformed?: number;
  lastReviewedAt?: string;
}

export interface EmploymentRecord {
  id: string;
  organization: string;
  position: string;
  startDate: string;
  endDate?: string;
  responsibilities: string;
  proceduresPerformed: string[];
  references?: string;
  verificationStatus?: CredentialCheckStatus;
}

export interface CredentialDocument {
  id: string;
  type:
    | "identity"
    | "registration"
    | "degree"
    | "certification"
    | "employment_letter"
    | "other";
  fileName: string;
  storagePath: string;
  uploadedAt: string;
  reviewNotes?: string;
  status: VerificationStatus;
}

export interface WeeklyAvailability {
  monday: DaySlot[];
  tuesday: DaySlot[];
  wednesday: DaySlot[];
  thursday: DaySlot[];
  friday: DaySlot[];
  saturday: DaySlot[];
  sunday: DaySlot[];
}

export interface DaySlot {
  start: string;
  end: string;
}

export interface Clinic {
  id: string;
  ownerUserId: string;
  name: string;
  slug: string;
  description: string;
  clinicType: string;
  specialties: Specialty[];
  address: string;
  city: string;
  area: string;
  latitude: number;
  longitude: number;
  operatingHours: Record<string, string>;
  closures?: string[];
  archived?: boolean;
  contactPhone: string;
  contactEmail: string;
  photos: ClinicPhoto[];
  coverPhotoId?: string;
  amenities: string[];
  verificationStatus: VerificationStatus;
  published: boolean;
  cancellationPolicy: string;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
  rating?: number;
  reviewCount?: number;
  parking?: boolean;
  bookingMode?: BookingMode;
  facilities?: string[];
  infectionControlNotes?: string;
  equipmentResponsibilities?: string;
}

export interface ClinicPhoto {
  id: string;
  url: string;
  alt: string;
  isCover?: boolean;
}

export interface ClinicResource {
  id: string;
  clinicId: string;
  name: string;
  resourceType: string;
  description: string;
  equipment: string[];
  supportingStaff: string[];
  hourlyPrice: number;
  halfDayPrice: number;
  fullDayPrice: number;
  equipmentCharges?: number;
  assistantCharges?: number;
  includedConsumables: string[];
  available: boolean;
  createdAt: string;
  photoUrl?: string;
  availableHours?: string;
  additionalCharges?: { label: string; amount: number }[];
  blockedDates?: string[];
  archived?: boolean;
}

export type PublicBookingSlot = Pick<Booking, "resourceId" | "startAt" | "endAt" | "status">;

export interface Booking {
  id: string;
  clinicId: string;
  resourceId: string;
  practitionerId: string;
  startAt: string;
  endAt: string;
  status: BookingStatus;
  totalPrice: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Opportunity {
  id: string;
  clinicId: string;
  title: string;
  specialty: Specialty;
  procedureCategory: string;
  requiredQualifications: string[];
  experienceYearsRequired: number;
  startAt: string;
  endAt: string;
  durationHours: number;
  compensation: number;
  equipmentProvided: string[];
  supportingStaff: string[];
  applicationDeadline: string;
  description: string;
  status: OpportunityStatus;
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
  recurring?: boolean;
  shortNotice?: boolean;
  specialistQualification?: string;
  registrationRequirement?: string;
  clinicalReviewNote?: string;
}

export interface OpportunityApplication {
  id: string;
  opportunityId: string;
  practitionerId: string;
  proposedCompensation?: number;
  coverMessage: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Invitation {
  id: string;
  opportunityId: string;
  clinicId: string;
  practitionerId: string;
  message: string;
  status: InvitationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  subject: string;
  contextKey?: string;
  contextType?: "inquiry" | "opportunity" | "application" | "booking" | "invitation";
  contextId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageAttachment {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  href: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  readBy: string[];
  kind?: "text" | "system" | "offer" | "attachment";
  offerId?: string;
  attachment?: MessageAttachment;
}

export interface Review {
  id: string;
  fromUserId: string;
  toEntityType: "clinic" | "practitioner";
  toEntityId: string;
  rating: number;
  comment: string;
  published: boolean;
  createdAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  entityType: "clinic" | "practitioner" | "opportunity";
  entityId: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  href?: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface VerificationDecision {
  id: string;
  entityType: "practitioner" | "clinic";
  entityId: string;
  reviewerUserId: string;
  previousStatus: VerificationStatus;
  newStatus: VerificationStatus;
  notes: string;
  evidenceNotes?: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  subject: string;
  submittedBy: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  status: "open" | "reviewing" | "resolved";
  notes: string;
  createdAt: string;
}

export interface Dispute {
  id: string;
  subject: string;
  bookingId?: string;
  dealId?: string;
  status: "open" | "reviewing" | "resolved";
  notes: string;
  createdAt: string;
}

export interface PrivateEvidenceFile {
  id: string;
  ownerUserId: string;
  entityType: "practitioner" | "clinic";
  entityId: string;
  fileName: string;
  mimeType: string;
  contentBase64: string;
  extracted?: {
    name?: string;
    issuer?: string;
    registrationId?: string;
    expiresOn?: string;
    flags: string[];
  };
  createdAt: string;
}

export interface DemoStore {
  schemaVersion?: number;
  engagements?: import("@/lib/reputation/types").MarketplaceEngagement[];
  marketplaceReviews?: import("@/lib/reputation/types").MarketplaceReview[];
  reviewResponses?: import("@/lib/reputation/types").ReviewResponse[];
  reviewReports?: import("@/lib/reputation/types").ReviewReport[];
  responseSamples?: import("@/lib/reputation/types").ResponseSample[];
  bookingDecisions?: import("@/lib/reputation/types").BookingDecision[];
  users: UserAccount[];
  practitioners: PractitionerProfile[];
  clinics: Clinic[];
  resources: ClinicResource[];
  bookings: Booking[];
  opportunities: Opportunity[];
  applications: OpportunityApplication[];
  invitations: Invitation[];
  conversations: Conversation[];
  messages: Message[];
  reviews: Review[];
  favorites: Favorite[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  verificationDecisions: VerificationDecision[];
  passwordResetTokens: { email: string; token: string; expiresAt: string }[];
  emailVerificationTokens?: { email: string; token: string; expiresAt: string }[];
  localMail?: { id: string; email: string; subject: string; body: string; href: string; createdAt: string }[];
  privateFiles?: PrivateEvidenceFile[];
  complaints?: Complaint[];
  disputes?: Dispute[];
  deals?: import("@/lib/deals/types").DealRecord[];
  offers?: import("@/lib/deals/types").DealOffer[];
  dealEvents?: import("@/lib/deals/types").DealEvent[];
  ledger?: import("@/lib/deals/types").LedgerEntry[];
  paymentAttempts?: import("@/lib/deals/types").PaymentAttempt[];
  withdrawals?: import("@/lib/deals/types").WithdrawalRecord[];
  conversationSafety?: import("@/lib/deals/types").ConversationSafety[];
  processedActions?: string[];
  operations?: { key: string; userId: string; id?: string; createdAt: string }[];
  demoNowIso?: string;
}

export interface MatchResult {
  practitionerId: string;
  score: number;
  eligible: boolean;
  reasons: string[];
  blockers: string[];
}
