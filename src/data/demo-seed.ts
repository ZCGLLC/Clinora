import type {
  Booking,
  Clinic,
  ClinicResource,
  DemoStore,
  Invitation,
  NotificationItem,
  Opportunity,
  OpportunityApplication,
  PractitionerProfile,
  Review,
  UserAccount,
  VerificationDecision,
  WeeklyAvailability,
} from "@/types";

const defaultAvailability: WeeklyAvailability = {
  monday: [{ start: "09:00", end: "17:00" }],
  tuesday: [{ start: "09:00", end: "17:00" }],
  wednesday: [{ start: "09:00", end: "17:00" }],
  thursday: [{ start: "09:00", end: "17:00" }],
  friday: [{ start: "09:00", end: "14:00" }],
  saturday: [{ start: "10:00", end: "14:00" }],
  sunday: [],
};

/** Password for all demo accounts: Demo@12345 */
export const DEMO_PASSWORD = "Demo@12345";
export const DEMO_PASSWORD_HASH =
  "$2b$10$2Oue82OJZPCYyJRaZ9O0nuZuKUkRLnS/c9oBLsh7ei.T2Cb.wk2FO";

const unsplash = {
  dental1:
    "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1600&q=80",
  dental2:
    "https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=1600&q=80",
  dental3:
    "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=1600&q=80",
  dental4:
    "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=1600&q=80",
  dental5:
    "https://images.unsplash.com/photo-1609840114035-3c981b782dfe?auto=format&fit=crop&w=1600&q=80",
  derma1:
    "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1600&q=80",
  derma2:
    "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=1600&q=80",
  derma3:
    "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=1600&q=80",
  clinic1:
    "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1600&q=80",
  clinic2:
    "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=1600&q=80",
  portrait1:
    "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=800&q=80",
  portrait2:
    "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=800&q=80",
  portrait3:
    "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=800&q=80",
  portrait4:
    "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=800&q=80",
  portrait5:
    "https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=800&q=80",
};

const areas = [
  "Malir Cantt",
  "DHA",
  "Clifton",
  "Gulshan-e-Iqbal",
  "North Nazimabad",
  "PECHS",
  "Bahadurabad",
  "Gulistan-e-Johar",
] as const;

const dentalProcedures = [
  "General dentistry",
  "Root canal treatment",
  "Dental implants",
  "Orthodontics",
  "Veneers",
  "Smile makeovers",
  "Extractions",
  "Cosmetic dentistry",
  "Pediatric dentistry",
  "Oral surgery",
];

const dermaProcedures = [
  "General dermatology",
  "Acne treatment",
  "Laser procedures",
  "Chemical peels",
  "Hair treatments",
  "Cosmetic dermatology",
];

function isoDaysFromNow(days: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function makeUsers(): UserAccount[] {
  const now = new Date().toISOString();
  const users: UserAccount[] = [
    {
      id: "user-admin",
      email: "admin@clinora.demo",
      passwordHash: DEMO_PASSWORD_HASH,
      fullName: "Clinora Admin",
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
      email: "sara.ahmed@clinora.demo",
      passwordHash: DEMO_PASSWORD_HASH,
      fullName: "Dr. Sara Ahmed",
      phone: "+92 300 1111101",
      emailVerified: true,
      roles: ["practitioner"],
      activeDashboard: "practitioner",
      avatarUrl: unsplash.portrait1,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    },
    {
      id: "user-clinic-1",
      email: "owner@dental7.demo",
      passwordHash: DEMO_PASSWORD_HASH,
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

  for (let i = 2; i <= 20; i++) {
    users.push({
      id: `user-prac-${i}`,
      email: `practitioner${i}@clinora.demo`,
      passwordHash: DEMO_PASSWORD_HASH,
      fullName: practitionerNames[i - 1],
      phone: `+92 300 1111${String(i).padStart(3, "0")}`,
      emailVerified: true,
      roles: ["practitioner"],
      activeDashboard: "practitioner",
      avatarUrl:
        [unsplash.portrait1, unsplash.portrait2, unsplash.portrait3, unsplash.portrait4, unsplash.portrait5][
          i % 5
        ],
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    });
  }

  for (let i = 2; i <= 12; i++) {
    users.push({
      id: `user-clinic-${i}`,
      email: `clinic${i}@clinora.demo`,
      passwordHash: DEMO_PASSWORD_HASH,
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
];

const clinicDefs = [
  {
    name: "Dental 7 Aesthetics",
    area: "Malir Cantt",
    specialty: "Dentistry" as const,
    photo: unsplash.dental1,
    lat: 24.8934,
    lng: 67.2071,
  },
  {
    name: "Clifton Smile Studio",
    area: "Clifton",
    specialty: "Dentistry" as const,
    photo: unsplash.dental2,
    lat: 24.8138,
    lng: 67.0299,
  },
  {
    name: "DHA Oral Care Centre",
    area: "DHA",
    specialty: "Dentistry" as const,
    photo: unsplash.dental3,
    lat: 24.8131,
    lng: 67.067,
  },
  {
    name: "Gulshan Dental Hub",
    area: "Gulshan-e-Iqbal",
    specialty: "Dentistry" as const,
    photo: unsplash.dental4,
    lat: 24.918,
    lng: 67.097,
  },
  {
    name: "North Nazimabad Dental Suite",
    area: "North Nazimabad",
    specialty: "Dentistry" as const,
    photo: unsplash.dental5,
    lat: 24.934,
    lng: 67.037,
  },
  {
    name: "PECHS Precision Dentistry",
    area: "PECHS",
    specialty: "Dentistry" as const,
    photo: unsplash.clinic1,
    lat: 24.873,
    lng: 67.06,
  },
  {
    name: "Bahadurabad Bright Smiles",
    area: "Bahadurabad",
    specialty: "Dentistry" as const,
    photo: unsplash.dental2,
    lat: 24.882,
    lng: 67.068,
  },
  {
    name: "Johar Orthodontic Clinic",
    area: "Gulistan-e-Johar",
    specialty: "Dentistry" as const,
    photo: unsplash.dental3,
    lat: 24.925,
    lng: 67.137,
  },
  {
    name: "Clifton Dermatology Atelier",
    area: "Clifton",
    specialty: "Dermatology" as const,
    photo: unsplash.derma1,
    lat: 24.809,
    lng: 67.025,
  },
  {
    name: "DHA Skin & Laser Clinic",
    area: "DHA",
    specialty: "Dermatology" as const,
    photo: unsplash.derma2,
    lat: 24.82,
    lng: 67.075,
  },
  {
    name: "Gulshan DermaCare",
    area: "Gulshan-e-Iqbal",
    specialty: "Dermatology" as const,
    photo: unsplash.derma3,
    lat: 24.91,
    lng: 67.09,
  },
  {
    name: "PECHS Aesthetic Dermatology",
    area: "PECHS",
    specialty: "Aesthetic Medicine" as const,
    photo: unsplash.clinic2,
    lat: 24.87,
    lng: 67.055,
  },
];

function makeClinics(): { clinics: Clinic[]; resources: ClinicResource[] } {
  const now = new Date().toISOString();
  const clinics: Clinic[] = [];
  const resources: ClinicResource[] = [];

  clinicDefs.forEach((def, index) => {
    const id = `clinic-${index + 1}`;
    const ownerUserId = `user-clinic-${index + 1}`;
    const isDental = def.specialty === "Dentistry";
    clinics.push({
      id,
      ownerUserId,
      name: def.name,
      slug: def.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description:
        def.name === "Dental 7 Aesthetics"
          ? "Demonstration clinic listing near Malir Cantt, Karachi. This is fictional demonstration data for product exploration and is not affiliated with any real clinic."
          : `Modern ${def.specialty.toLowerCase()} facility in ${def.area}, Karachi with fully equipped treatment rooms available for qualified independent practitioners. Demonstration listing for Clinora product exploration.`,
      clinicType: isDental ? "Dental clinic" : "Dermatology clinic",
      specialties:
        def.specialty === "Aesthetic Medicine"
          ? ["Dermatology", "Aesthetic Medicine"]
          : [def.specialty],
      address: `Plot ${10 + index}, Street ${index + 3}, ${def.area}`,
      city: "Karachi",
      area: def.area,
      latitude: def.lat,
      longitude: def.lng,
      operatingHours: {
        monday: "09:00–20:00",
        tuesday: "09:00–20:00",
        wednesday: "09:00–20:00",
        thursday: "09:00–20:00",
        friday: "09:00–14:00",
        saturday: "10:00–18:00",
        sunday: "Closed",
      },
      contactPhone: `+92 21 3456${String(1000 + index)}`,
      contactEmail: `front.desk@${def.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.demo`,
      photos: [
        {
          id: `${id}-photo-1`,
          url: def.photo,
          alt: `${def.name} treatment space`,
          isCover: true,
        },
        {
          id: `${id}-photo-2`,
          url: isDental ? unsplash.dental4 : unsplash.derma2,
          alt: `${def.name} reception area`,
        },
      ],
      coverPhotoId: `${id}-photo-1`,
      amenities: [
        "Air conditioning",
        "Backup electricity",
        "Internet access",
        "Parking",
        "Waiting area",
        "Sterilization equipment",
        ...(isDental ? ["Dental X-ray", "Dental assistants available"] : ["Laser suite", "Nursing assistance"]),
      ],
      verificationStatus: index < 10 ? "verified" : index === 10 ? "pending_review" : "additional_info_required",
      published: index < 10,
      cancellationPolicy:
        "Cancel at least 24 hours before the booking start time. Same-day cancellations may incur a fee equal to one hour of rental.",
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    });

    const baseHourly = isDental ? 3500 + index * 200 : 4000 + index * 250;
    resources.push({
      id: `resource-${index + 1}-1`,
      clinicId: id,
      name: isDental ? "Dental Chair Suite A" : "Consultation Room 1",
      resourceType: isDental ? "Dental chair" : "Consultation room",
      description: `Fully equipped ${isDental ? "dental chair" : "consultation room"} with supporting infrastructure.`,
      equipment: isDental
        ? ["Dental chair", "LED curing light", "Scaler", "Autoclave access"]
        : ["Examination couch", "Dermatoscope", "Procedure lamp"],
      supportingStaff: isDental ? ["Dental assistant"] : ["Clinic nurse"],
      hourlyPrice: baseHourly,
      halfDayPrice: baseHourly * 4,
      fullDayPrice: baseHourly * 7,
      equipmentCharges: 500,
      assistantCharges: 1500,
      includedConsumables: isDental
        ? ["Gloves", "Masks", "Basic disposables"]
        : ["Gloves", "Masks", "Couch covers"],
      available: true,
      createdAt: now,
    });

    if (index % 2 === 0) {
      resources.push({
        id: `resource-${index + 1}-2`,
        clinicId: id,
        name: isDental ? "Treatment Room B" : "Laser Treatment Bay",
        resourceType: isDental ? "Treatment room" : "Treatment room",
        description: "Secondary bookable clinical space.",
        equipment: isDental
          ? ["Dental chair", "Intraoral camera"]
          : ["Laser device access", "Cooling system"],
        supportingStaff: [],
        hourlyPrice: baseHourly - 400,
        halfDayPrice: (baseHourly - 400) * 4,
        fullDayPrice: (baseHourly - 400) * 7,
        includedConsumables: ["Gloves", "Masks"],
        available: true,
        createdAt: now,
      });
    }
  });

  return { clinics, resources };
}

function makePractitioners(): PractitionerProfile[] {
  const now = new Date().toISOString();
  return practitionerNames.map((name, index) => {
    const isDental = index % 3 !== 2;
    const specialty = isDental
      ? ("Dentistry" as const)
      : index % 6 === 2
        ? ("Aesthetic Medicine" as const)
        : ("Dermatology" as const);
    const procs = isDental ? dentalProcedures : dermaProcedures;
    const statusPool = [
      "verified",
      "verified",
      "verified",
      "pending_review",
      "additional_info_required",
      "draft",
    ] as const;
    const verificationStatus = statusPool[index % statusPool.length];
    const cityArea = areas[index % areas.length];

    return {
      id: `prac-${index + 1}`,
      userId: `user-prac-${index + 1}`,
      legalName: name.replace("Dr. ", ""),
      displayName: name,
      email:
        index === 0
          ? "sara.ahmed@clinora.demo"
          : `practitioner${index + 1}@clinora.demo`,
      phone: `+92 300 1111${String(index + 1).padStart(3, "0")}`,
      city: "Karachi",
      preferredLocations: [cityArea, areas[(index + 2) % areas.length]],
      photoUrl:
        [unsplash.portrait1, unsplash.portrait2, unsplash.portrait3, unsplash.portrait4, unsplash.portrait5][
          index % 5
        ],
      profession: isDental ? "Dentist" : "Dermatologist",
      primarySpecialty: specialty === "Aesthetic Medicine" ? "Dermatology" : specialty,
      subspecialties:
        specialty === "Dentistry"
          ? ["Endodontics", "Cosmetic dentistry"].slice(0, (index % 2) + 1)
          : ["Cosmetic dermatology", "Laser procedures"].slice(0, (index % 2) + 1),
      pmdcNumber: verificationStatus === "draft" ? undefined : `DEMO-PMDC-${1000 + index}`,
      registrationExpiry: "2027-12-31",
      education: isDental ? "BDS" : "MBBS, FCPS Dermatology",
      institution: ["Dow University", "Aga Khan University", "Jinnah Sindh Medical University"][
        index % 3
      ],
      graduationYear: 2010 + (index % 12),
      yearsExperience: 4 + (index % 15),
      bio: `${name} is a demonstration professional profile for Clinora. Credentials shown are fictional and for product exploration only.`,
      procedures: procs.slice(0, 4 + (index % 4)).map((proc, pIndex) => ({
        id: `prac-${index + 1}-proc-${pIndex}`,
        name: proc,
        specialty: specialty === "Aesthetic Medicine" ? "Dermatology" : specialty,
        yearsExperience: 2 + ((index + pIndex) % 8),
        source: pIndex < 2 && verificationStatus === "verified" ? "verified" : "self_reported",
        notes: pIndex < 2 ? "Reviewed by Clinora verification team (demo)." : undefined,
      })),
      employmentHistory: [
        {
          id: `prac-${index + 1}-emp-1`,
          organization: ["City Dental Hospital", "Skin Health Centre", "Private Practice"][
            index % 3
          ],
          position: isDental ? "Associate Dentist" : "Consultant Dermatologist",
          startDate: "2018-01-01",
          endDate: index % 4 === 0 ? undefined : "2023-06-30",
          responsibilities: "Clinical care within specialty scope. Demonstration employment record.",
          proceduresPerformed: procs.slice(0, 3),
          references: "Available upon verification request (demo).",
        },
      ],
      credentials:
        verificationStatus === "draft"
          ? []
          : [
              {
                id: `prac-${index + 1}-cred-1`,
                type: "registration",
                fileName: "pmdc-registration-demo.pdf",
                storagePath: `demo/credentials/prac-${index + 1}/pmdc.pdf`,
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
      availability: defaultAvailability,
      travelRadiusKm: 10 + (index % 5) * 5,
      hourlyRateExpectation: 4000 + index * 250,
      procedureCompensation: {
        [procs[0]]: 8000 + index * 500,
        [procs[1]]: 12000 + index * 400,
      },
      willingToRentSpace: index % 2 === 0,
      willingToAcceptVisiting: true,
      verificationStatus,
      publicConsent: verificationStatus === "verified",
      profileCompletion:
        verificationStatus === "draft" ? 45 : verificationStatus === "verified" ? 100 : 78,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
  });
}

function makeOpportunities(): Opportunity[] {
  const now = new Date().toISOString();
  const titles = [
    {
      title: "Visiting Endodontist Required",
      clinicId: "clinic-1",
      specialty: "Dentistry" as const,
      procedure: "Root Canal Treatment",
      compensation: 15000,
      hours: 2,
    },
    {
      title: "Implant Placement Session Coverage",
      clinicId: "clinic-2",
      specialty: "Dentistry" as const,
      procedure: "Dental implants",
      compensation: 25000,
      hours: 3,
    },
    {
      title: "Orthodontic Review Clinic",
      clinicId: "clinic-3",
      specialty: "Dentistry" as const,
      procedure: "Orthodontics",
      compensation: 18000,
      hours: 4,
    },
    {
      title: "Cosmetic Veneer Case Support",
      clinicId: "clinic-4",
      specialty: "Dentistry" as const,
      procedure: "Veneers",
      compensation: 22000,
      hours: 3,
    },
    {
      title: "Pediatric Dentistry Afternoon",
      clinicId: "clinic-5",
      specialty: "Dentistry" as const,
      procedure: "Pediatric dentistry",
      compensation: 14000,
      hours: 3,
    },
    {
      title: "Oral Surgery Assist Day",
      clinicId: "clinic-6",
      specialty: "Dentistry" as const,
      procedure: "Oral surgery",
      compensation: 28000,
      hours: 4,
    },
    {
      title: "General Dentistry Locum Cover",
      clinicId: "clinic-7",
      specialty: "Dentistry" as const,
      procedure: "General dentistry",
      compensation: 12000,
      hours: 6,
    },
    {
      title: "Smile Makeover Consultation Block",
      clinicId: "clinic-8",
      specialty: "Dentistry" as const,
      procedure: "Smile makeovers",
      compensation: 16000,
      hours: 2,
    },
    {
      title: "Acne Clinic Locum Dermatologist",
      clinicId: "clinic-9",
      specialty: "Dermatology" as const,
      procedure: "Acne treatment",
      compensation: 18000,
      hours: 3,
    },
    {
      title: "Laser Procedure Session",
      clinicId: "clinic-10",
      specialty: "Dermatology" as const,
      procedure: "Laser procedures",
      compensation: 24000,
      hours: 3,
    },
    {
      title: "Chemical Peel Treatment Day",
      clinicId: "clinic-11",
      specialty: "Dermatology" as const,
      procedure: "Chemical peels",
      compensation: 15000,
      hours: 4,
    },
    {
      title: "Hair Treatment Specialist Needed",
      clinicId: "clinic-12",
      specialty: "Dermatology" as const,
      procedure: "Hair treatments",
      compensation: 20000,
      hours: 3,
    },
    {
      title: "Cosmetic Dermatology Evening Clinic",
      clinicId: "clinic-9",
      specialty: "Aesthetic Medicine" as const,
      procedure: "Cosmetic dermatology",
      compensation: 26000,
      hours: 3,
    },
    {
      title: "Extraction Session Coverage",
      clinicId: "clinic-1",
      specialty: "Dentistry" as const,
      procedure: "Extractions",
      compensation: 10000,
      hours: 2,
    },
    {
      title: "General Dermatology Walk-in Cover",
      clinicId: "clinic-10",
      specialty: "Dermatology" as const,
      procedure: "General dermatology",
      compensation: 17000,
      hours: 5,
    },
  ];

  return titles.map((item, index) => {
    const startAt = isoDaysFromNow(3 + index, 10 + (index % 4));
    const end = new Date(startAt);
    end.setHours(end.getHours() + item.hours);
    return {
      id: `opp-${index + 1}`,
      clinicId: item.clinicId,
      title: item.title,
      specialty: item.specialty,
      procedureCategory: item.procedure,
      requiredQualifications:
        item.specialty === "Dentistry" ? ["BDS", "Valid PM&DC registration"] : ["MBBS", "Dermatology qualification"],
      experienceYearsRequired: 2 + (index % 5),
      startAt,
      endAt: end.toISOString(),
      durationHours: item.hours,
      compensation: item.compensation,
      equipmentProvided:
        item.specialty === "Dentistry"
          ? ["Dental chair", "Sterile kit", "Assistant support"]
          : ["Procedure room", "Laser access where applicable", "Nursing support"],
      supportingStaff: ["Reception", item.specialty === "Dentistry" ? "Dental assistant" : "Clinic nurse"],
      applicationDeadline: isoDaysFromNow(1 + (index % 3), 18),
      description:
        "Demonstration opportunity for Clinora product exploration. No real patient information is included. Compensation figures are fictional.",
      status: index === 14 ? "filled" : index === 13 ? "closed" : "open",
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
  });
}

export function createDemoSeed(): DemoStore {
  const now = new Date().toISOString();
  const users = makeUsers();
  const practitioners = makePractitioners();
  const { clinics, resources } = makeClinics();
  const opportunities = makeOpportunities();

  const bookings: Booking[] = [
    {
      id: "booking-1",
      clinicId: "clinic-1",
      resourceId: "resource-1-1",
      practitionerId: "prac-1",
      startAt: isoDaysFromNow(2, 10),
      endAt: isoDaysFromNow(2, 14),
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
      startAt: isoDaysFromNow(1, 9),
      endAt: isoDaysFromNow(1, 13),
      status: "requested",
      totalPrice: 14800,
      notes: "Pending clinic approval.",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "booking-3",
      clinicId: "clinic-1",
      resourceId: "resource-1-1",
      practitionerId: "prac-3",
      startAt: isoDaysFromNow(5, 11),
      endAt: isoDaysFromNow(5, 15),
      status: "requested",
      totalPrice: 14000,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "booking-4",
      clinicId: "clinic-9",
      resourceId: "resource-9-1",
      practitionerId: "prac-3",
      startAt: isoDaysFromNow(-3, 10),
      endAt: isoDaysFromNow(-3, 14),
      status: "completed",
      totalPrice: 16000,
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
      practitionerId: "prac-4",
      proposedCompensation: 16000,
      coverMessage: "Available with proposed compensation adjustment.",
      status: "shortlisted",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "app-3",
      opportunityId: "opp-9",
      practitionerId: "prac-3",
      proposedCompensation: 18000,
      coverMessage: "Dermatology coverage application (demo).",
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
      message: "We would like to invite you to cover this implant session. Demonstration invitation.",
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
  ];

  const notifications: NotificationItem[] = [
    {
      id: "notif-1",
      userId: "user-prac-1",
      title: "New invitation",
      body: "Dental 7 Aesthetics invited you to an implant placement opportunity.",
      href: "/dashboard/practitioner/invitations",
      read: false,
      createdAt: now,
    },
    {
      id: "notif-2",
      userId: "user-clinic-1",
      title: "New booking request",
      body: "A practitioner requested Dental Chair Suite A.",
      href: "/dashboard/clinic/bookings",
      read: false,
      createdAt: now,
    },
    {
      id: "notif-3",
      userId: "user-admin",
      title: "Verification queue",
      body: "Two practitioner profiles await review.",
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
      evidenceNotes: "Registration and degree documents reviewed (demo files).",
      createdAt: now,
    },
  ];

  return {
    users,
    practitioners,
    clinics,
    resources,
    bookings,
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
        body: "Hello, confirming arrival time for the approved booking.",
        createdAt: now,
        readBy: ["user-prac-1"],
      },
      {
        id: "msg-2",
        conversationId: "conv-1",
        senderId: "user-clinic-1",
        body: "Please arrive 15 minutes early for orientation. Demonstration message.",
        createdAt: now,
        readBy: ["user-clinic-1", "user-prac-1"],
      },
    ],
    reviews,
    favorites: [
      {
        id: "fav-1",
        userId: "user-prac-1",
        entityType: "clinic",
        entityId: "clinic-1",
        createdAt: now,
      },
      {
        id: "fav-2",
        userId: "user-prac-1",
        entityType: "opportunity",
        entityId: "opp-1",
        createdAt: now,
      },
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
  };
}
