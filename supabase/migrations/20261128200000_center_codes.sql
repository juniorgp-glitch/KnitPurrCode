-- Centres: a third type (secondary "institute") and a unique identification code
-- (4 letters + "-" + 4 digits) that users type when signing up.
alter type public.organization_type add value if not exists 'institute';

alter table public.organizations
  add column if not exists code text;

alter table public.organizations
  add constraint organizations_code_format check (code is null or code ~ '^[A-Z]{4}-[0-9]{4}$');

create unique index if not exists organizations_code_key on public.organizations (code);

comment on column public.organizations.code is 'Identification code given by the centre to its members (e.g. TEIX-2041).';
