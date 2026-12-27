import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { getDemoAccountPassword } from "@/lib/config";
import { AREA_COORDINATES, CITY_AREAS, DEMO_SCHEMA_VERSION, PAKISTAN_CITIES } from "@/lib/demo/constants";
import { buildReputationSeed } from "@/lib/reputation/seed";
import { sessionWithinClinicHours } from "@/lib/demo/hours";
import { slugify } from "@/lib/utils";
import type {
  Booking,
  Clinic,
  ClinicResource,
  Complaint,
  DemoStore,
  Dispute,
  Invitation,
  NotificationItem,
  Opportunity,
  OpportunityApplication,
  PractitionerProfile,
  Review,
  UserAccount,
  VerificationChecks,
  VerificationDecision,
  WeeklyAvailability,
} from "@/types";

function demoAccountPasswordHash(): string {
  const configured = getDemoAccountPassword();
  if (configured) {
    return bcrypt.hashSync(configured, 10);
  }
  return bcrypt.hashSync(randomBytes(32).toString("hex"), 10);
}

const images = {
  dental1: "/images/dental1.jpg",
  dental2: "/images/dental2.jpg",
  dental3: "/images/dental3.jpg",
  dental4: "/images/dental4.jpg",
  dental5: "/images/dental5.jpg",
  dental6: "/images/dental6.jpg",
  dental7: "/images/dental7.jpg",
  derma1: "/images/derma1.jpg",
  derma2: "/images/derma2.jpg",
  derma3: "/images/derma3.jpg",
  clinic1: "/images/clinic1.jpg",
  clinic2: "/images/clinic2.jpg",
  clinic3: "/images/clinic3.jpg",
};

const portraits = [
  "/images/portrait1.jpg",
  "/images/portrait2.jpg",
  "/images/portrait3.jpg",
  "/images/portrait4.jpg",
  "/images/portrait5.jpg",
  "/images/portrait6.jpg",
  "/images/portrait7.jpg",
  "/images/portrait8.jpg",
  "/images/portrait9.jpg",
  "/images/portrait10.jpg",
  "/images/portrait28.jpg",
  "/images/portrait29.jpg",
];

const photoAlt: Record<string, string> = {
  [images.dental1]: "Dental treatment room with chair, delivery unit and cabinetry",
  [images.dental2]: "Clinician reviewing a dental radiograph with a seated patient",
  [images.dental4]: "Dental operatory with treatment chair and overhead light",
  [images.dental7]: "Open dental clinic floor with multiple treatment chairs",
  [images.clinic1]: "Clinic reception desk and waiting lobby",
  [images.derma1]: "Dermatology facial treatment in a clinical setting",
  [images.derma2]: "Clinician examining a patient during a dermatology consultation",
};

const dentalPhotos = [
  images.dental1,
  images.dental4,
  images.dental7,
  images.clinic1,
  images.dental2,
];

const dermaPhotos = [images.clinic1, images.derma1, images.derma2];

function languagesFor(city: string, index: number): string[] {
  const regional =
    city === "Karachi" ? "Sindhi" : city === "Peshawar" ? "Pashto" : city === "Quetta" ? "Balochi" : "Punjabi";
  return index % 2 === 0 ? ["English", "Urdu"] : ["English", "Urdu", regional];
}

function karachiParts(daysFromNow: number) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [year, month, day] = today.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + daysFromNow));
  return {
    year: utc.getUTCFullYear(),
    month: String(utc.getUTCMonth() + 1).padStart(2, "0"),
    day: String(utc.getUTCDate()).padStart(2, "0"),
  };
}

function isoKarachi(daysFromNow: number, hour: number, minute = 0): string {
  const { year, month, day } = karachiParts(daysFromNow);
  return new Date(
    `${year}-${month}-${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+05:00`,
  ).toISOString();
}

function weekdayOffset(daysFromNow: number): string {
  return new Date(isoKarachi(daysFromNow, 12)).toLocaleDateString("en-US", {
    weekday: "long",
    timeZone: "Asia/Karachi",
  }).toLowerCase();
}

const defaultHours = {
  monday: "09:00–20:00",
  tuesday: "09:00–20:00",
  wednesday: "09:00–20:00",
  thursday: "09:00–20:00",
  friday: "09:00–14:00",
  saturday: "10:00–18:00",
  sunday: "Closed",
};

function availabilityFor(index: number): WeeklyAvailability {
  const morning = [{ start: "09:00", end: "13:00" }];
  const afternoon = [{ start: "13:00", end: "18:00" }];
  const full = [{ start: "09:00", end: "17:00" }];
  const friday = [{ start: "09:00", end: "14:00" }];
  return {
    monday: index % 5 === 0 ? afternoon : full,
    tuesday: index === 0 ? full : index % 4 === 0 ? morning : full,
    wednesday: full,
    thursday: index % 3 === 0 ? afternoon : full,
    friday,
    saturday: index % 2 === 0 ? [{ start: "10:00", end: "14:00" }] : [],
    sunday: [],
  };
}

const practitionerNames = [
  "Dr. Sara Ahmed",
  "Dr. Ali Raza",
  "Dr. Mehwish Khan",
  "Dr. Bilal Hussain",
  "Dr. Ayesha Siddiqui",
  "Dr. Omar Farooq",
  "Dr. Nadia Sheikh",
  "Dr. Hamza Qureshi",
  "Dr. Fatima Zahra",
  "Dr. Usman Tariq",
  "Dr. Hina Baig",
  "Dr. Zain Malik",
  "Dr. Rabia Noor",
  "Dr. Imran Shah",
  "Dr. Sana Iqbal",
  "Dr. Danish Javed",
  "Dr. Maham Rizvi",
  "Dr. Farhan Ali",
  "Dr. Kiran Latif",
  "Dr. Saad Rehman",
  "Dr. Amal Hussain",
  "Dr. Yousuf Qureshi",
  "Dr. Laiba Anwar",
  "Dr. Taha Siddiqui",
  "Dr. Maryam Shah",
  "Dr. Haris Ahmed",
  "Dr. Iqra Nadeem",
  "Dr. Shahzaib Khan",
  "Dr. Noor Fatima",
  "Dr. Abdullah Rauf",
];

const clinicOwnerNames = [
  "Hassan Malik",
  "Amna Yousuf",
  "Tariq Mehmood",
  "Sobia Anwar",
  "Kamran Sheikh",
  "Lubna Hashmi",
  "Naveed Akhtar",
  "Shazia Parveen",
  "Asim Butt",
  "Maria Fernandes",
  "Waqas Jamil",
  "Hira Chaudhry",
  "Faraz Qureshi",
  "Nadia Rehman",
  "Owais Siddiqui",
];

type ClinicDef = {
  name: string;
  city?: (typeof PAKISTAN_CITIES)[number];
  area: string;
  specialty: "Dentistry" | "Dermatology" | "Aesthetic Medicine";
  street: string;
  parking: boolean;
  bookingMode: "instant" | "approval";
  hours?: Partial<typeof defaultHours>;
  published?: boolean;
  verificationStatus?: Clinic["verificationStatus"];
};

const clinicDefs: ClinicDef[] = [
  { name: "Dental 7 Aesthetics", area: "Malir Cantt", specialty: "Dentistry", street: "Plot 10, Street 3", parking: true, bookingMode: "approval" },
  { name: "Clifton Smile Studio", area: "Clifton", specialty: "Dentistry", street: "Block 5, Khayaban-e-Roomi", parking: true, bookingMode: "instant" },
  { name: "DHA Oral Care Centre", area: "DHA", specialty: "Dentistry", street: "Phase 6, Khayaban-e-Shahbaz", parking: true, bookingMode: "approval" },
  { name: "Gulshan Dental Hub", area: "Gulshan-e-Iqbal", specialty: "Dentistry", street: "Block 13-D, University Road", parking: false, bookingMode: "approval" },
  { name: "North Nazimabad Dental Suite", area: "North Nazimabad", specialty: "Dentistry", street: "Block H, Shahrah-e-Sher Shah Suri", parking: true, bookingMode: "instant" },
  { name: "PECHS Precision Dentistry", area: "PECHS", specialty: "Dentistry", street: "Block 2, Tariq Road", parking: false, bookingMode: "approval" },
  { name: "Bahadurabad Bright Smiles", area: "Bahadurabad", specialty: "Dentistry", street: "Char Minar, Main Boulevard", parking: true, bookingMode: "approval" },
  { name: "Johar Orthodontic Clinic", area: "Gulistan-e-Johar", specialty: "Dentistry", street: "Block 14, Rashid Minhas Road", parking: true, bookingMode: "instant" },
  { name: "Clifton Dermatology Atelier", area: "Clifton", specialty: "Dermatology", street: "Block 2, Boat Basin", parking: true, bookingMode: "approval" },
  { name: "DHA Skin & Laser Clinic", area: "DHA", specialty: "Dermatology", street: "Phase 5, Commercial Area", parking: true, bookingMode: "instant" },
  { name: "Gulshan DermaCare", area: "Gulshan-e-Iqbal", specialty: "Dermatology", street: "Block 6, Main Rashid Minhas", parking: false, bookingMode: "approval", published: false, verificationStatus: "pending_review" },
  { name: "PECHS Aesthetic Dermatology", area: "PECHS", specialty: "Aesthetic Medicine", street: "Block 6, Shahrah-e-Quaideen", parking: true, bookingMode: "approval", published: false, verificationStatus: "additional_info_required" },
  { name: "Malir Cantt Dental Lounge", area: "Malir Cantt", specialty: "Dentistry", street: "Model Colony, Street 8", parking: true, bookingMode: "approval" },
  { name: "Shahrah-e-Faisal Dental Centre", area: "Shahrah-e-Faisal", specialty: "Dentistry", street: "Nursery, Main Shahrah-e-Faisal", parking: true, bookingMode: "instant" },
  { name: "North Nazimabad Skin Clinic", area: "North Nazimabad", specialty: "Dermatology", street: "Block B, Hyderi Market Road", parking: false, bookingMode: "approval" },
  { name: "F-7 Dental Studio", city: "Islamabad", area: "F-7", specialty: "Dentistry", street: "Jinnah Super Market, Street 12", parking: true, bookingMode: "instant" },
  { name: "Blue Area Skin Clinic", city: "Islamabad", area: "Blue Area", specialty: "Dermatology", street: "Jinnah Avenue, Block B", parking: true, bookingMode: "approval" },
  { name: "Gulberg Dental Care", city: "Lahore", area: "Gulberg", specialty: "Dentistry", street: "Main Boulevard, Block C", parking: true, bookingMode: "approval" },
  { name: "Johar Town Dermatology", city: "Lahore", area: "Johar Town", specialty: "Dermatology", street: "Block G, College Road", parking: false, bookingMode: "instant" },
  { name: "Hayatabad Dental Centre", city: "Peshawar", area: "Hayatabad", specialty: "Dentistry", street: "Phase 3, Jamrud Road", parking: true, bookingMode: "approval" },
  { name: "University Town Skin Clinic", city: "Peshawar", area: "University Town", specialty: "Dermatology", street: "Circular Road, Sector B", parking: true, bookingMode: "approval" },
  { name: "Jinnah Town Dental Clinic", city: "Quetta", area: "Jinnah Town", specialty: "Dentistry", street: "Shahrah-e-Iqbal", parking: true, bookingMode: "instant" },
  { name: "Satellite Town Dermatology", city: "Quetta", area: "Satellite Town", specialty: "Dermatology", street: "Samungli Road crossing", parking: false, bookingMode: "approval" },
];

function amenitiesFor(def: ClinicDef, index: number): string[] {
  const shared = ["Waiting area", "Sterilization equipment"];
  if (def.parking) shared.push("Parking");
  if (def.specialty === "Dentistry") {
    const dental = [
      ["Dental chair", "Digital X-ray", "Dental assistant", "Intraoral camera"],
      ["Dental chair", "Sterilization equipment", "Consultation room"],
      ["Dental chair", "Digital X-ray", "Dental assistant"],
      ["Dental chair", "Intraoral camera", "Laser equipment"],
    ][index % 4];
    return [...new Set([...shared, ...dental])];
  }
  const derma = [
    ["Consultation room", "Treatment bed", "Laser equipment"],
    ["Consultation room", "Treatment bed"],
    ["Consultation room", "Laser equipment", "Treatment bed"],
  ][index % 3];
  return [...new Set([...shared, ...derma])];
}

function makeUsers(): UserAccount[] {
  const now = new Date().toISOString();
  const passwordHash = demoAccountPasswordHash();
  const users: UserAccount[] = [
    {
      id: "user-admin",
      email: "admin@clinova.demo",
      // Administrator sign-in checks ADMIN_PASSWORD and never uses this stored hash.
      passwordHash: bcrypt.hashSync(randomBytes(32).toString("hex"), 10),
      fullName: "Clinova Admin",
      phone: "+92 300 0000001",
      emailVerified: true,
      roles: ["admin"],
      activeDashboard: "admin",
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    },
    {
      id: "user-prac-1",
      email: "sara.ahmed@clinova.demo",
      passwordHash,
      fullName: "Dr. Sara Ahmed",
      phone: "+92 300 1111101",
      emailVerified: true,
      roles: ["practitioner"],
      activeDashboard: "practitioner",
      avatarUrl: portraits[0],
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    },
    {
      id: "user-clinic-1",
      email: "owner@dental7.demo",
      passwordHash,
      fullName: "Hassan Malik",
      phone: "+92 300 2222201",
      emailVerified: true,
      roles: ["clinic_owner", "practitioner"],
      activeDashboard: "clinic",
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    },
  ];

  for (let i = 2; i <= 30; i++) {
    users.push({
      id: `user-prac-${i}`,
      email: `practitioner${i}@clinova.demo`,
      passwordHash,
      fullName: practitionerNames[i - 1],
      phone: `+92 300 1111${String(i).padStart(3, "0")}`,
      emailVerified: true,
      roles: ["practitioner"],
      activeDashboard: "practitioner",
      avatarUrl: portraits[i - 1],
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    });
  }

  for (let i = 2; i <= 15; i++) {
    users.push({
      id: `user-clinic-${i}`,
      email: `clinic${i}@clinova.demo`,
      passwordHash,
      fullName: clinicOwnerNames[i - 1],
      phone: `+92 300 2222${String(i).padStart(3, "0")}`,
      emailVerified: true,
      roles: ["clinic_owner"],
      activeDashboard: "clinic",
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    });
  }

  return users;
}

function makeClinics(): { clinics: Clinic[]; resources: ClinicResource[] } {
  const now = new Date().toISOString();
  const clinics: Clinic[] = [];
  const resources: ClinicResource[] = [];

  clinicDefs.forEach((def, index) => {
    const id = `clinic-${index + 1}`;
    const isDental = def.specialty === "Dentistry";
    const photos = (isDental ? dentalPhotos : dermaPhotos);
    const cover = photos[index % photos.length];
    const secondary = photos[(index + 2) % photos.length];
    const tertiary = photos[(index + 4) % photos.length];
    const coords = AREA_COORDINATES[def.area] || { lat: 24.86, lng: 67.01 };
    const amenities = amenitiesFor(def, index);
    const verificationStatus = def.verificationStatus || "verified";
    const published = def.published ?? true;

    clinics.push({
      id,
      ownerUserId: `user-clinic-${index + 1}`,
      name: def.name,
      slug: slugify(def.name),
      description:
        def.name === "Dental 7 Aesthetics"
          ? "Fictional demonstration clinic listing near Malir Cantt. This profile is illustrative product data and is not affiliated with, or a representation of, any real clinic."
          : `A ${def.specialty.toLowerCase()} facility in ${def.area}, ${def.city || "Karachi"} offering equipped rooms for independent practitioners. Demonstration listing for Clinova.`,
      clinicType: isDental ? "Dental clinic" : "Dermatology clinic",
      specialties: def.specialty === "Aesthetic Medicine" ? ["Dermatology", "Aesthetic Medicine"] : [def.specialty],
      address: def.street,
      city: def.city || "Karachi",
      area: def.area,
      latitude: coords.lat + (index % 3) * 0.004,
      longitude: coords.lng + (index % 2) * 0.003,
      operatingHours: { ...defaultHours, ...def.hours },
      contactPhone: `+92 21 3456${String(1000 + index)}`,
      contactEmail: `front.desk@${slugify(def.name)}.demo`,
      photos: [
        { id: `${id}-photo-1`, url: cover, alt: photoAlt[cover] || `${def.name} clinic photograph`, isCover: true },
        { id: `${id}-photo-2`, url: secondary, alt: photoAlt[secondary] || `${def.name} supporting photograph` },
        { id: `${id}-photo-3`, url: tertiary, alt: photoAlt[tertiary] || `${def.name} supporting photograph` },
      ],
      coverPhotoId: `${id}-photo-1`,
      amenities,
      verificationStatus,
      published,
      cancellationPolicy:
        "Cancel at least 24 hours before the session start time. Same-day cancellations may incur a fee equal to one hour of the selected resource.",
      createdAt: now,
      updatedAt: now,
      isDemo: true,
      rating: published ? 4.2 + (index % 7) * 0.1 : undefined,
      reviewCount: published ? 6 + index * 2 : 0,
      parking: def.parking,
      bookingMode: def.bookingMode,
      facilities: amenities,
      infectionControlNotes:
        "Demonstration infection-control notes: surfaces are disinfected between sessions and single-use items are replaced. This is illustrative operational copy.",
      equipmentResponsibilities:
        "Practitioners are responsible for careful use of listed equipment and for reporting faults before leaving the session.",
    });

    if (def.name === "Dental 7 Aesthetics") {
      resources.push(
        {
          id: "resource-1-1",
          clinicId: id,
          name: "Dental Chair Suite A",
          resourceType: "Dental chair",
          description: "Primary dental chair with digital imaging access and assistant support.",
          equipment: ["Dental chair", "Digital X-ray", "LED curing light", "Scaler"],
          supportingStaff: ["Dental assistant"],
          hourlyPrice: 3500,
          halfDayPrice: 14000,
          fullDayPrice: 24500,
          equipmentCharges: 500,
          assistantCharges: 1500,
          includedConsumables: ["Gloves", "Masks", "Basic disposables"],
          additionalCharges: [{ label: "Optional consumable pack", amount: 400 }],
          available: true,
          createdAt: now,
          photoUrl: images.dental1,
          availableHours: "Monday–Thursday 09:00–20:00, Friday 09:00–14:00, Saturday 10:00–18:00. Closed Sunday.",
        },
        {
          id: "resource-1-2",
          clinicId: id,
          name: "Treatment Room B",
          resourceType: "Treatment room",
          description: "Secondary treatment room with a dental chair and intraoral camera.",
          equipment: ["Dental chair", "Intraoral camera", "Sterilization equipment"],
          supportingStaff: [],
          hourlyPrice: 3100,
          halfDayPrice: 12400,
          fullDayPrice: 21700,
          includedConsumables: ["Gloves", "Masks"],
          available: true,
          createdAt: now,
          photoUrl: images.dental4,
          availableHours: "Monday–Thursday 09:00–20:00, Friday 09:00–14:00, Saturday 10:00–18:00. Closed Sunday.",
        },
      );
      return;
    }

    const baseHourly = isDental ? 3200 + index * 150 : 3800 + index * 180;
    resources.push({
      id: `resource-${index + 1}-1`,
      clinicId: id,
      name: isDental ? "Dental Chair Suite A" : "Consultation Room 1",
      resourceType: isDental ? "Dental chair" : "Consultation room",
      description: `Primary bookable ${isDental ? "dental chair" : "consultation room"} with supporting infrastructure.`,
      equipment: isDental
        ? ["Dental chair", amenities.includes("Digital X-ray") ? "Digital X-ray" : "Intraoral camera", "Sterilization equipment"]
        : ["Treatment bed", amenities.includes("Laser equipment") ? "Laser equipment" : "Dermatoscope", "Procedure lamp"],
      supportingStaff: amenities.includes("Dental assistant") ? ["Dental assistant"] : isDental ? [] : ["Clinic nurse"],
      hourlyPrice: baseHourly,
      halfDayPrice: baseHourly * 4,
      fullDayPrice: baseHourly * 7,
      equipmentCharges: index % 2 === 0 ? 600 : undefined,
      assistantCharges: amenities.includes("Dental assistant") ? 1400 : undefined,
      includedConsumables: ["Gloves", "Masks"],
      available: true,
      createdAt: now,
      photoUrl: cover,
      availableHours: "See clinic operating hours.",
    });

    if (index % 2 === 0) {
      resources.push({
        id: `resource-${index + 1}-2`,
        clinicId: id,
        name: isDental ? "Treatment Room B" : "Procedure Bay",
        resourceType: "Treatment room",
        description: "Secondary bookable clinical space.",
        equipment: isDental ? ["Dental chair", "Intraoral camera"] : ["Treatment bed", "Laser equipment"],
        supportingStaff: [],
        hourlyPrice: baseHourly - 300,
        halfDayPrice: (baseHourly - 300) * 4,
        fullDayPrice: (baseHourly - 300) * 7,
        includedConsumables: ["Gloves", "Masks"],
        available: true,
        createdAt: now,
        photoUrl: secondary,
        availableHours: "See clinic operating hours.",
      });
    }
  });

  return { clinics, resources };
}

function checksFor(status: PractitionerProfile["verificationStatus"], verifiedProcedures: boolean): VerificationChecks {
  if (status === "verified") {
    return {
      identity: "verified",
      registration: "verified",
      education: "verified",
      specialty: "verified",
      employment: "verified",
      procedures: verifiedProcedures ? "verified" : "self_reported",
    };
  }
  if (status === "pending_review") {
    return {
      identity: "pending_review",
      registration: "pending_review",
      education: "pending_review",
      specialty: "self_reported",
      employment: "pending_review",
      procedures: "self_reported",
    };
  }
  if (status === "additional_info_required") {
    return {
      identity: "additional_info_required",
      registration: "verified",
      education: "additional_info_required",
      specialty: "self_reported",
      employment: "pending_review",
      procedures: "self_reported",
    };
  }
  if (status === "expired") {
    return {
      identity: "verified",
      registration: "expired",
      education: "verified",
      specialty: "expired",
      employment: "verified",
      procedures: "self_reported",
    };
  }
  return {
    identity: "self_reported",
    registration: "self_reported",
    education: "self_reported",
    specialty: "self_reported",
    employment: "self_reported",
    procedures: "self_reported",
  };
}

function makePractitioners(): PractitionerProfile[] {
  const now = new Date().toISOString();
  return practitionerNames.map((name, index) => {
    const isDental = index % 3 !== 2;
    const specialty = isDental ? ("Dentistry" as const) : index % 6 === 2 ? ("Aesthetic Medicine" as const) : ("Dermatology" as const);
    const yearsExperience = index === 1 ? 5 : 3 + (index % 16);
    const statusPool = ["verified", "verified", "verified", "pending_review", "additional_info_required", "draft"] as const;
    let verificationStatus: PractitionerProfile["verificationStatus"] = statusPool[index % statusPool.length];
    if (index < 18) verificationStatus = "verified";
    const city = PAKISTAN_CITIES[index % PAKISTAN_CITIES.length];
    const localAreas = CITY_AREAS[city];
    const cityArea = localAreas[index % localAreas.length];
    const coords = AREA_COORDINATES[cityArea];
    const dentalSet = [
      { name: "Root canal treatment", years: Math.min(5, yearsExperience), count: 80 + index * 12 },
      { name: "Dental implants", years: Math.min(3, yearsExperience), count: 20 + index * 4 },
      { name: "Veneers", years: Math.min(2, yearsExperience), count: 15 + index * 3 },
      { name: "General dentistry", years: yearsExperience, count: 200 + index * 20 },
    ];
    const dermaSet = [
      { name: "Acne treatment", years: Math.min(4, yearsExperience), count: 90 + index * 8 },
      { name: "Laser procedures", years: Math.min(3, yearsExperience), count: 30 + index * 3 },
      { name: "Chemical peels", years: Math.min(2, yearsExperience), count: 25 + index * 2 },
      { name: "General dermatology", years: yearsExperience, count: 180 + index * 10 },
    ];
    const procs = (isDental ? dentalSet : dermaSet).map((proc, pIndex) => ({
      id: `prac-${index + 1}-proc-${pIndex}`,
      name: proc.name,
      specialty: specialty === "Aesthetic Medicine" ? ("Dermatology" as const) : specialty,
      yearsExperience: proc.years,
      source: (pIndex < 2 && verificationStatus === "verified" ? "verified" : "self_reported") as "verified" | "self_reported",
      proceduresPerformed: proc.count,
      lastReviewedAt: pIndex < 2 && verificationStatus === "verified" ? isoKarachi(-20 - index, 11) : undefined,
    }));

    const photoUrl = portraits[index];

    return {
      id: `prac-${index + 1}`,
      userId: `user-prac-${index + 1}`,
      legalName: name.replace("Dr. ", ""),
      displayName: name,
      email: index === 0 ? "sara.ahmed@clinova.demo" : `practitioner${index + 1}@clinova.demo`,
      phone: `+92 300 1111${String(index + 1).padStart(3, "0")}`,
      city,
      preferredLocations: [cityArea, localAreas[(index + 2) % localAreas.length]],
      photoUrl,
      profession: isDental ? "Dentist" : "Dermatologist",
      primarySpecialty: specialty === "Aesthetic Medicine" ? "Dermatology" : specialty,
      subspecialties: isDental
        ? index === 0 || index % 4 === 0
          ? ["Endodontics", "Cosmetic dentistry"]
          : ["General dentistry"]
        : ["Cosmetic dermatology"],
      pmdcNumber: verificationStatus === "draft" ? undefined : `DEMO-PMDC-${1000 + index}`,
      registrationExpiry: "2027-12-31",
      education: isDental ? (index % 5 === 0 ? "BDS, MDS" : "BDS") : "MBBS, FCPS Dermatology",
      institution: ["Dow University", "Aga Khan University", "Jinnah Sindh Medical University"][index % 3],
      graduationYear: 2026 - yearsExperience - 1,
      yearsExperience,
      bio: `${name} is an independent ${isDental ? "dental" : "dermatology"} practitioner based in ${cityArea}, ${city}. Profile details are fictional demonstration content.`,
      procedures: procs,
      employmentHistory: [
        {
          id: `prac-${index + 1}-emp-1`,
          organization: ["City Dental Hospital", "Skin Health Centre", "Private Practice"][index % 3],
          position: isDental ? "Associate Dentist" : "Consultant Dermatologist",
          startDate: `${2026 - Math.min(yearsExperience, 8)}-01-01`,
          endDate: index % 4 === 0 ? undefined : "2024-06-30",
          responsibilities: "Clinical care within specialty scope. Demonstration employment record.",
          proceduresPerformed: procs.slice(0, 3).map((proc) => proc.name),
          references: "Available upon verification request.",
          verificationStatus: verificationStatus === "verified" ? "verified" : "pending_review",
        },
      ],
      credentials:
        verificationStatus === "draft"
          ? []
          : [
              {
                id: `prac-${index + 1}-cred-1`,
                type: "registration",
                fileName: "registration-demo.pdf",
                storagePath: `demo/credentials/prac-${index + 1}/registration.pdf`,
                uploadedAt: now,
                status: verificationStatus,
              },
              {
                id: `prac-${index + 1}-cred-2`,
                type: "degree",
                fileName: "degree-demo.pdf",
                storagePath: `demo/credentials/prac-${index + 1}/degree.pdf`,
                uploadedAt: now,
                status: verificationStatus,
              },
            ],
      availability: availabilityFor(index),
      travelRadiusKm: 8 + (index % 6) * 4,
      hourlyRateExpectation: 3500 + index * 180,
      procedureCompensation: {
        [procs[0].name]: 8000 + index * 250,
        [procs[1].name]: 12000 + index * 200,
      },
      willingToRentSpace: index % 2 === 0,
      willingToAcceptVisiting: true,
      verificationStatus,
      publicConsent: verificationStatus === "verified",
      profileCompletion: verificationStatus === "draft" ? 45 : verificationStatus === "verified" ? 100 : 78,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
      designation: isDental
        ? index % 5 === 0
          ? "Endodontist"
          : "General Dentist"
        : "Consultant Dermatologist",
      languages: languagesFor(city, index),
      latitude: coords.lat,
      longitude: coords.lng,
      rating: verificationStatus === "verified" ? 4.1 + (index % 8) * 0.1 : undefined,
      reviewCount: verificationStatus === "verified" ? 4 + index : 0,
      completedAssignments: verificationStatus === "verified" ? 2 + (index % 11) : 0,
      responseTimeHours: 2 + (index % 10),
      bookingReliability: 86 + (index % 13),
      repeatEngagements: index % 5,
      verificationChecks: checksFor(verificationStatus, verificationStatus === "verified"),
    };
  });
}

function nextOpenDay(clinic: Clinic, startOffset: number): number {
  for (let offset = startOffset; offset < startOffset + 21; offset++) {
    const weekday = weekdayOffset(offset);
    const hours = clinic.operatingHours[weekday];
    if (hours && !/closed/i.test(hours)) return offset;
  }
  return startOffset;
}

function makeOpportunities(clinics: Clinic[]): Opportunity[] {
  const now = new Date().toISOString();
  const defs = [
    { title: "Visiting Endodontist Required", clinicId: "clinic-1", specialty: "Dentistry" as const, procedure: "Root canal treatment", compensation: 15000, hours: 2, specialist: "MDS Endodontics or equivalent specialist training preferred", experience: 3 },
    { title: "Implant Placement Session Coverage", clinicId: "clinic-2", specialty: "Dentistry" as const, procedure: "Dental implants", compensation: 25000, hours: 3, experience: 5 },
    { title: "Orthodontic Review Clinic", clinicId: "clinic-3", specialty: "Dentistry" as const, procedure: "Orthodontics", compensation: 18000, hours: 4, experience: 3 },
    { title: "Cosmetic Veneer Case Support", clinicId: "clinic-4", specialty: "Dentistry" as const, procedure: "Veneers", compensation: 22000, hours: 3, experience: 3 },
    { title: "Pediatric Dentistry Afternoon", clinicId: "clinic-5", specialty: "Dentistry" as const, procedure: "Pediatric dentistry", compensation: 14000, hours: 3, experience: 2 },
    { title: "Oral Surgery Assist Day", clinicId: "clinic-6", specialty: "Dentistry" as const, procedure: "Oral surgery", compensation: 28000, hours: 3, experience: 6 },
    { title: "General Dentistry Locum Cover", clinicId: "clinic-7", specialty: "Dentistry" as const, procedure: "General dentistry", compensation: 12000, hours: 4, experience: 2 },
    { title: "Smile Makeover Consultation Block", clinicId: "clinic-8", specialty: "Dentistry" as const, procedure: "Smile makeovers", compensation: 16000, hours: 2, experience: 3 },
    { title: "Acne Clinic Locum Dermatologist", clinicId: "clinic-9", specialty: "Dermatology" as const, procedure: "Acne treatment", compensation: 18000, hours: 3, experience: 3 },
    { title: "Laser Procedure Session", clinicId: "clinic-10", specialty: "Dermatology" as const, procedure: "Laser procedures", compensation: 24000, hours: 3, experience: 4 },
    { title: "Chemical Peel Treatment Day", clinicId: "clinic-15", specialty: "Dermatology" as const, procedure: "Chemical peels", compensation: 15000, hours: 3, experience: 2 },
    { title: "Hair Treatment Specialist Needed", clinicId: "clinic-9", specialty: "Dermatology" as const, procedure: "Hair treatments", compensation: 20000, hours: 3, experience: 3 },
    { title: "Cosmetic Dermatology Evening Clinic", clinicId: "clinic-10", specialty: "Aesthetic Medicine" as const, procedure: "Cosmetic dermatology", compensation: 26000, hours: 3, experience: 4 },
    { title: "Extraction Session Coverage", clinicId: "clinic-1", specialty: "Dentistry" as const, procedure: "Extractions", compensation: 10000, hours: 2, experience: 2 },
    { title: "General Dermatology Walk-in Cover", clinicId: "clinic-15", specialty: "Dermatology" as const, procedure: "General dermatology", compensation: 17000, hours: 4, experience: 3 },
    { title: "Malir Cantt Root Canal Cover", clinicId: "clinic-13", specialty: "Dentistry" as const, procedure: "Root canal treatment", compensation: 16000, hours: 2, specialist: "Endodontic experience required", experience: 3 },
    { title: "Shahrah-e-Faisal Chair Coverage", clinicId: "clinic-14", specialty: "Dentistry" as const, procedure: "General dentistry", compensation: 13000, hours: 4, experience: 2 },
    { title: "DHA Implant Review Session", clinicId: "clinic-3", specialty: "Dentistry" as const, procedure: "Dental implants", compensation: 27000, hours: 3, experience: 5 },
    { title: "Clifton Laser Follow-up Clinic", clinicId: "clinic-9", specialty: "Dermatology" as const, procedure: "Laser procedures", compensation: 21000, hours: 2, experience: 3 },
    { title: "Recurring Saturday Dental Cover", clinicId: "clinic-2", specialty: "Dentistry" as const, procedure: "General dentistry", compensation: 14000, hours: 3, experience: 2, recurring: true },
    { title: "Short-notice Endodontic Session", clinicId: "clinic-13", specialty: "Dentistry" as const, procedure: "Root canal treatment", compensation: 17500, hours: 2, specialist: "MDS Endodontics preferred", experience: 4, shortNotice: true },
    { title: "North Nazimabad Skin Review", clinicId: "clinic-15", specialty: "Dermatology" as const, procedure: "General dermatology", compensation: 15500, hours: 3, experience: 2 },
    { title: "Islamabad Visiting Endodontist", clinicId: "clinic-16", specialty: "Dentistry" as const, procedure: "Root canal treatment", compensation: 17000, hours: 2, experience: 4 },
    { title: "Lahore Acne Clinic Cover", clinicId: "clinic-19", specialty: "Dermatology" as const, procedure: "Acne treatment", compensation: 18000, hours: 3, experience: 3 },
    { title: "Peshawar General Dentistry Locum", clinicId: "clinic-20", specialty: "Dentistry" as const, procedure: "General dentistry", compensation: 14000, hours: 4, experience: 2 },
    { title: "Quetta Laser Session Cover", clinicId: "clinic-23", specialty: "Dermatology" as const, procedure: "Laser procedures", compensation: 20000, hours: 3, experience: 3 },
  ];

  return defs.map((item, index) => {
    const clinic = clinics.find((row) => row.id === item.clinicId)!;
    let offset = nextOpenDay(clinic, 2 + (index % 12));
    let startHour = 10;
    let startAt = isoKarachi(offset, startHour);
    let endAt = isoKarachi(offset, startHour + item.hours);
    if (!sessionWithinClinicHours(clinic, startAt, endAt).ok) {
      const weekday = weekdayOffset(offset);
      const friday = weekday === "friday";
      startHour = friday ? 9 : 10;
      const hours = friday ? Math.min(item.hours, 4) : item.hours;
      startAt = isoKarachi(offset, startHour);
      endAt = isoKarachi(offset, startHour + hours);
      if (!sessionWithinClinicHours(clinic, startAt, endAt).ok) {
        offset = nextOpenDay(clinic, offset + 1);
        startAt = isoKarachi(offset, 10);
        endAt = isoKarachi(offset, 10 + Math.min(item.hours, 4));
      }
    }

    const isDental = item.specialty === "Dentistry";
    return {
      id: `opp-${index + 1}`,
      clinicId: item.clinicId,
      title: item.title,
      specialty: item.specialty,
      procedureCategory: item.procedure,
      requiredQualifications: isDental ? ["BDS", "Valid PM&DC dental registration"] : ["MBBS", "Dermatology qualification"],
      experienceYearsRequired: item.experience,
      startAt,
      endAt,
      durationHours: Math.round((new Date(endAt).getTime() - new Date(startAt).getTime()) / 3600000),
      compensation: item.compensation,
      equipmentProvided: isDental ? ["Dental chair", "Sterile kit", "Assistant support"] : ["Procedure room", "Laser access where applicable", "Nursing support"],
      supportingStaff: ["Reception", isDental ? "Dental assistant" : "Clinic nurse"],
      applicationDeadline: isoKarachi(Math.max(1, offset - 1), 18),
      description: `Demonstration assignment at ${clinic.name}, ${clinic.area}. No patient information is included. Compensation figures are fictional.`,
      status: "open" as const,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
      recurring: Boolean(item.recurring),
      shortNotice: Boolean(item.shortNotice),
      specialistQualification: item.specialist,
      registrationRequirement: isDental
        ? "General dental registration is required. Specialist credentials, where requested, are listed separately."
        : "Medical registration is required. Specialty qualifications are listed separately.",
      clinicalReviewNote: item.specialist
        ? "Demonstration requirement flagged for future clinical review. Specialist qualification is distinct from general registration."
        : undefined,
    };
  }).concat(
    (() => {
      const sourceClinic = clinics.find((row) => row.id === "clinic-1")!;
      const offset = nextOpenDay(sourceClinic, 8);
      const startAt = isoKarachi(offset, 10);
      const endAt = isoKarachi(offset, 12);
      return [
        {
          id: "opp-ineligible",
          clinicId: "clinic-1",
          title: "Senior Endodontic Cover",
          specialty: "Dentistry" as const,
          procedureCategory: "Root canal treatment",
          requiredQualifications: ["BDS", "Valid PM&DC dental registration"],
          experienceYearsRequired: 4,
          startAt,
          endAt,
          durationHours: 2,
          compensation: 18000,
          equipmentProvided: ["Dental chair", "Sterile kit"],
          supportingStaff: ["Dental assistant"],
          applicationDeadline: isoKarachi(Math.max(1, offset - 1), 18),
          description: "Demonstration listing with a hard four-year minimum. No patient information is included.",
          status: "open" as const,
          createdAt: now,
          updatedAt: now,
          isDemo: true,
          recurring: false,
          shortNotice: false,
          specialistQualification: undefined,
          clinicalReviewNote: undefined,
          registrationRequirement: "General dental registration is required.",
        },
      ];
    })(),
  );
}

export function createDemoSeed(): DemoStore {
  const now = new Date().toISOString();
  const users = makeUsers();
  const practitioners = makePractitioners();
  const { clinics, resources } = makeClinics();
  const opportunities = makeOpportunities(clinics);

  const bookings: Booking[] = [
    {
      id: "booking-1",
      clinicId: "clinic-1",
      resourceId: "resource-1-1",
      practitionerId: "prac-1",
      startAt: isoKarachi(nextOpenDay(clinics[0], 9), 10),
      endAt: isoKarachi(nextOpenDay(clinics[0], 9), 14),
      status: "approved",
      totalPrice: 14000,
      notes: "Demonstration approved booking.",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "booking-2",
      clinicId: "clinic-2",
      resourceId: "resource-2-1",
      practitionerId: "prac-2",
      startAt: isoKarachi(nextOpenDay(clinics[1], 1), 9),
      endAt: isoKarachi(nextOpenDay(clinics[1], 1), 13),
      status: "requested",
      totalPrice: 14800,
      notes: "Pending clinic approval.",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "booking-3",
      clinicId: "clinic-1",
      resourceId: "resource-1-2",
      practitionerId: "prac-3",
      startAt: isoKarachi(nextOpenDay(clinics[0], 5), 11),
      endAt: isoKarachi(nextOpenDay(clinics[0], 5), 14),
      status: "requested",
      totalPrice: 9300,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "booking-4",
      clinicId: "clinic-9",
      resourceId: "resource-9-1",
      practitionerId: "prac-3",
      startAt: isoKarachi(-3, 10),
      endAt: isoKarachi(-3, 14),
      status: "completed",
      totalPrice: 16000,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "booking-5",
      clinicId: "clinic-1",
      resourceId: "resource-1-1",
      practitionerId: "prac-4",
      startAt: isoKarachi(-8, 10),
      endAt: isoKarachi(-8, 12),
      status: "cancelled",
      totalPrice: 7000,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const applications: OpportunityApplication[] = [
    {
      id: "app-1",
      opportunityId: "opp-1",
      practitionerId: "prac-1",
      proposedCompensation: 15000,
      coverMessage: "I have verified endodontic experience and am available for this session.",
      status: "submitted",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "app-2",
      opportunityId: "opp-1",
      practitionerId: "prac-5",
      proposedCompensation: 16000,
      coverMessage: "Available with a proposed compensation adjustment.",
      status: "shortlisted",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "app-3",
      opportunityId: "opp-9",
      practitionerId: "prac-3",
      proposedCompensation: 18000,
      coverMessage: "Dermatology coverage application.",
      status: "submitted",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const invitations: Invitation[] = [
    {
      id: "inv-1",
      opportunityId: "opp-2",
      clinicId: "clinic-2",
      practitionerId: "prac-1",
      message: "We would like to invite you to cover this implant session.",
      status: "sent",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const reviews: Review[] = [
    {
      id: "review-1",
      fromUserId: "user-prac-1",
      toEntityType: "clinic",
      toEntityId: "clinic-1",
      rating: 5,
      comment: "Well-equipped demonstration clinic space with clear coordination.",
      published: true,
      createdAt: now,
    },
    {
      id: "review-2",
      fromUserId: "user-clinic-1",
      toEntityType: "practitioner",
      toEntityId: "prac-1",
      rating: 5,
      comment: "Professional and punctual. Demonstration review only.",
      published: true,
      createdAt: now,
    },
    {
      id: "review-3",
      fromUserId: "user-prac-2",
      toEntityType: "clinic",
      toEntityId: "clinic-2",
      rating: 4,
      comment: "Clear booking process and a well-kept treatment room.",
      published: true,
      createdAt: now,
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: "notif-1",
      userId: "user-prac-1",
      title: "New invitation",
      body: "A clinic invited you to an implant placement opportunity.",
      href: "/dashboard/practitioner/invitations",
      read: false,
      createdAt: now,
    },
    {
      id: "notif-2",
      userId: "user-clinic-1",
      title: "New booking request",
      body: "A practitioner requested Treatment Room B.",
      href: "/dashboard/clinic/bookings",
      read: false,
      createdAt: now,
    },
    {
      id: "notif-3",
      userId: "user-admin",
      title: "Verification queue",
      body: "Practitioner and clinic profiles await review.",
      href: "/dashboard/admin/practitioners",
      read: false,
      createdAt: now,
    },
  ];

  const verificationDecisions: VerificationDecision[] = [
    {
      id: "vd-1",
      entityType: "practitioner",
      entityId: "prac-1",
      reviewerUserId: "user-admin",
      previousStatus: "pending_review",
      newStatus: "verified",
      notes: "Manual review completed for demonstration profile.",
      evidenceNotes: "Registration and degree documents reviewed.",
      createdAt: now,
    },
  ];

  const complaints: Complaint[] = [
    {
      id: "complaint-1",
      subject: "Late session start",
      submittedBy: "Dr. Sara Ahmed",
      relatedEntityType: "booking",
      relatedEntityId: "booking-1",
      status: "reviewing",
      notes: "Demonstration complaint for administrative preview.",
      createdAt: now,
    },
  ];

  const disputes: Dispute[] = [
    {
      id: "dispute-1",
      subject: "Cancelled session fee",
      bookingId: "booking-5",
      status: "open",
      notes: "Demonstration dispute. No payment has been collected.",
      createdAt: now,
    },
  ];

  const reputation = buildReputationSeed(clinics, practitioners);

  return {
    schemaVersion: DEMO_SCHEMA_VERSION,
    users,
    practitioners,
    clinics,
    resources,
    bookings,
    engagements: reputation.engagements,
    marketplaceReviews: reputation.marketplaceReviews,
    reviewResponses: reputation.reviewResponses,
    reviewReports: reputation.reviewReports,
    responseSamples: reputation.responseSamples,
    bookingDecisions: reputation.bookingDecisions,
    opportunities,
    applications,
    invitations,
    conversations: [
      {
        id: "conv-1",
        participantIds: ["user-prac-1", "user-clinic-1"],
        subject: "Booking coordination — Dental Chair Suite A",
        createdAt: now,
        updatedAt: now,
      },
    ],
    messages: [
      {
        id: "msg-1",
        conversationId: "conv-1",
        senderId: "user-prac-1",
        body: "Confirming arrival time for the approved booking.",
        createdAt: now,
        readBy: ["user-prac-1"],
      },
      {
        id: "msg-2",
        conversationId: "conv-1",
        senderId: "user-clinic-1",
        body: "Please arrive 15 minutes early for orientation.",
        createdAt: now,
        readBy: ["user-clinic-1", "user-prac-1"],
      },
    ],
    reviews,
    favorites: [
      { id: "fav-1", userId: "user-prac-1", entityType: "clinic", entityId: "clinic-1", createdAt: now },
      { id: "fav-2", userId: "user-prac-1", entityType: "opportunity", entityId: "opp-1", createdAt: now },
    ],
    notifications,
    auditLogs: [
      {
        id: "audit-1",
        actorUserId: "user-admin",
        action: "practitioner.verified",
        entityType: "practitioner",
        entityId: "prac-1",
        metadata: { demo: true },
        createdAt: now,
      },
    ],
    verificationDecisions,
    passwordResetTokens: [],
    complaints,
    disputes,
  };
}
