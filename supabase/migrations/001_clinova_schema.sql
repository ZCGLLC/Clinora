-- Clinova V1 schema for Supabase PostgreSQL
-- Currency: PKR | Timezone: Asia/Karachi
-- Demo data must never be mixed into production tables without a demo flag.

create extension if not exists "pgcrypto";

create type public.user_role as enum ('practitioner', 'clinic_owner', 'admin');
create type public.verification_status as enum (
  'draft',
  'pending_review',
  'additional_info_required',
  'verified',
  'rejected',
  'expired',
  'suspended'
);
create type public.booking_status as enum (
  'requested',
  'approved',
  'declined',
  'cancelled',
  'completed',
  'no_show'
);
create type public.opportunity_status as enum (
  'draft',
  'open',
  'closed',
  'filled',
  'cancelled',
  'moderated'
);
create type public.application_status as enum (
  'submitted',
  'shortlisted',
  'accepted',
  'declined',
  'withdrawn'
);
create type public.invitation_status as enum (
  'sent',
  'accepted',
  'declined',
  'expired',
  'withdrawn'
);
create type public.experience_source as enum ('self_reported', 'verified');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  email_verified boolean not null default false,
  avatar_url text,
  active_dashboard text not null default 'practitioner'
    check (active_dashboard in ('practitioner', 'clinic', 'admin')),
  suspended boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.user_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- Users cannot self-assign admin. Enforce via trigger + service role only.
create or replace function public.prevent_self_admin_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'admin' and auth.uid() is not null and auth.uid() = new.user_id then
    raise exception 'Users cannot assign themselves administrative privileges';
  end if;
  if new.role = 'admin' and auth.role() <> 'service_role' then
    -- Only service role / secured admin RPC may insert admin roles
    if not exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid() and ur.role = 'admin'
    ) then
      raise exception 'Administrative role assignment denied';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_prevent_self_admin
before insert or update on public.user_roles
for each row execute function public.prevent_self_admin_assignment();

create table public.practitioner_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  legal_name text not null,
  display_name text not null,
  email text not null,
  phone text not null,
  city text not null,
  preferred_locations text[] not null default '{}',
  photo_url text,
  profession text not null,
  primary_specialty text not null,
  subspecialties text[] not null default '{}',
  pmdc_number text,
  registration_expiry date,
  education text,
  institution text,
  graduation_year int,
  years_experience int not null default 0,
  bio text not null default '',
  travel_radius_km int not null default 15,
  hourly_rate_expectation numeric(12,2),
  procedure_compensation jsonb not null default '{}'::jsonb,
  willing_to_rent_space boolean not null default false,
  willing_to_accept_visiting boolean not null default true,
  availability jsonb not null default '{}'::jsonb,
  verification_status public.verification_status not null default 'draft',
  public_consent boolean not null default false,
  profile_completion int not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.practitioner_procedures (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid not null references public.practitioner_profiles (id) on delete cascade,
  name text not null,
  specialty text not null,
  years_experience int not null default 0,
  source public.experience_source not null default 'self_reported',
  notes text,
  created_at timestamptz not null default now()
);

create table public.employment_history (
  id uuid primary key default gen_random_uuid(),
  practitioner_id uuid not null references public.practitioner_profiles (id) on delete cascade,
  organization text not null,
  position text not null,
  start_date date not null,
  end_date date,
  responsibilities text,
  procedures_performed text[] not null default '{}',
  references_text text,
  created_at timestamptz not null default now()
);

create table public.credential_documents (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles (id) on delete cascade,
  entity_type text not null check (entity_type in ('practitioner', 'clinic')),
  entity_id uuid not null,
  doc_type text not null,
  file_name text not null,
  storage_path text not null,
  status public.verification_status not null default 'pending_review',
  review_notes text,
  uploaded_at timestamptz not null default now()
);

create table public.clinics (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text not null,
  clinic_type text not null,
  specialties text[] not null default '{}',
  address text not null,
  city text not null,
  area text not null,
  latitude double precision,
  longitude double precision,
  operating_hours jsonb not null default '{}'::jsonb,
  contact_phone text not null,
  contact_email text not null,
  photos jsonb not null default '[]'::jsonb,
  cover_photo_id text,
  amenities text[] not null default '{}',
  verification_status public.verification_status not null default 'draft',
  published boolean not null default false,
  cancellation_policy text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clinic_memberships (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'manager', 'staff')),
  created_at timestamptz not null default now(),
  unique (clinic_id, user_id)
);

create table public.clinic_resources (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  name text not null,
  resource_type text not null,
  description text,
  equipment text[] not null default '{}',
  supporting_staff text[] not null default '{}',
  hourly_price numeric(12,2) not null,
  half_day_price numeric(12,2) not null,
  full_day_price numeric(12,2) not null,
  equipment_charges numeric(12,2) default 0,
  assistant_charges numeric(12,2) default 0,
  included_consumables text[] not null default '{}',
  available boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.resource_availability (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.clinic_resources (id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  is_blocked boolean not null default false,
  check (end_at > start_at)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  resource_id uuid not null references public.clinic_resources (id) on delete cascade,
  practitioner_id uuid not null references public.practitioner_profiles (id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status public.booking_status not null default 'requested',
  total_price numeric(12,2) not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);

-- Prevent overlapping confirmed bookings for the same resource
create index bookings_resource_time_idx on public.bookings (resource_id, start_at, end_at)
  where status = 'approved';

create or replace function public.prevent_booking_overlap()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'approved' then
    if exists (
      select 1 from public.bookings b
      where b.resource_id = new.resource_id
        and b.status = 'approved'
        and b.id is distinct from new.id
        and b.start_at < new.end_at
        and new.start_at < b.end_at
    ) then
      raise exception 'Booking conflicts with an existing approved booking for this resource';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_booking_overlap
before insert or update on public.bookings
for each row execute function public.prevent_booking_overlap();

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  title text not null,
  specialty text not null,
  procedure_category text not null,
  required_qualifications text[] not null default '{}',
  experience_years_required int not null default 0,
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_hours numeric(6,2) not null,
  compensation numeric(12,2) not null,
  equipment_provided text[] not null default '{}',
  supporting_staff text[] not null default '{}',
  application_deadline timestamptz not null,
  description text not null,
  status public.opportunity_status not null default 'draft',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.opportunity_applications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  practitioner_id uuid not null references public.practitioner_profiles (id) on delete cascade,
  proposed_compensation numeric(12,2),
  cover_message text not null,
  status public.application_status not null default 'submitted',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (opportunity_id, practitioner_id)
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  practitioner_id uuid not null references public.practitioner_profiles (id) on delete cascade,
  message text not null,
  status public.invitation_status not null default 'sent',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.message_reads (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles (id) on delete cascade,
  to_entity_type text not null check (to_entity_type in ('clinic', 'practitioner')),
  to_entity_id uuid not null,
  rating int not null check (rating between 1 and 5),
  comment text not null,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  entity_type text not null check (entity_type in ('clinic', 'practitioner', 'opportunity')),
  entity_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, entity_type, entity_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null,
  href text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.verification_decisions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('practitioner', 'clinic')),
  entity_id uuid not null,
  reviewer_user_id uuid not null references public.profiles (id),
  previous_status public.verification_status not null,
  new_status public.verification_status not null,
  notes text not null,
  evidence_notes text,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles (id),
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_clinics_city_area on public.clinics (city, area);
create index idx_practitioners_specialty on public.practitioner_profiles (primary_specialty);
create index idx_opportunities_status_start on public.opportunities (status, start_at);
create index idx_notifications_user_read on public.notifications (user_id, read);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.practitioner_profiles enable row level security;
alter table public.practitioner_procedures enable row level security;
alter table public.employment_history enable row level security;
alter table public.credential_documents enable row level security;
alter table public.clinics enable row level security;
alter table public.clinic_memberships enable row level security;
alter table public.clinic_resources enable row level security;
alter table public.resource_availability enable row level security;
alter table public.bookings enable row level security;
alter table public.opportunities enable row level security;
alter table public.opportunity_applications enable row level security;
alter table public.invitations enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.message_reads enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.notifications enable row level security;
alter table public.verification_decisions enable row level security;
alter table public.audit_logs enable row level security;

-- Public discovery policies (approved content only)
create policy "Public can view published verified clinics"
  on public.clinics for select
  using (published = true and verification_status = 'verified' and is_demo = false or is_demo = true);

create policy "Public can view consented verified practitioners"
  on public.practitioner_profiles for select
  using (verification_status = 'verified' and public_consent = true);

create policy "Public can view open opportunities"
  on public.opportunities for select
  using (status = 'open');

create policy "Users manage own profile"
  on public.profiles for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users read own roles"
  on public.user_roles for select
  using (auth.uid() = user_id);

create policy "Owners manage own clinics"
  on public.clinics for all
  using (auth.uid() = owner_user_id)
  with check (auth.uid() = owner_user_id);

create policy "Practitioners manage own profile"
  on public.practitioner_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Credential docs private to owner and admins"
  on public.credential_documents for select
  using (
    auth.uid() = owner_user_id
    or exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid() and ur.role = 'admin'
    )
  );

create policy "Users read own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Audit logs admin only"
  on public.audit_logs for select
  using (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid() and ur.role = 'admin'
    )
  );

-- Private credential storage bucket guidance (create in Supabase dashboard):
-- bucket: credentials (private)
-- allowed mime: application/pdf, image/jpeg, image/png
-- max file size: 10MB
