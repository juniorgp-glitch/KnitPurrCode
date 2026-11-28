-- Fictional schools, institutes and academies (same list as frontend/js/api/mock/centers.data.js).
-- To add a centre: append a row with a new fixed id and a unique code.
insert into public.organizations (id, name, type, city, code) values
  ('00000000-0000-4000-a000-000000000001', 'Escola Teixidors del Codi',  'school',    'Lleida',     'TEIX-2041'),
  ('00000000-0000-4000-a000-000000000005', 'Escola El Rodet',            'school',    'Mollerussa', 'RODE-1150'),
  ('00000000-0000-4000-a000-000000000006', 'Escola Agulla de Plata',     'school',    'Cervera',    'AGUL-2290'),
  ('00000000-0000-4000-a000-000000000007', 'Escola Botons i Bits',       'school',    'Girona',     'BOTI-3305'),
  ('00000000-0000-4000-a000-000000000008', 'Escola Font del Fil',        'school',    'Tarragona',  'FONT-4417'),
  ('00000000-0000-4000-a000-000000000002', 'Institut Fil i Agulla',      'institute', 'Balaguer',   'FILA-3187'),
  ('00000000-0000-4000-a000-000000000009', 'Institut La Trama',          'institute', 'Tàrrega',    'TRAM-5126'),
  ('00000000-0000-4000-a000-000000000010', 'Institut Bucle Obert',       'institute', 'Reus',       'BUCL-6082'),
  ('00000000-0000-4000-a000-000000000011', 'Institut Teler Digital',     'institute', 'Manresa',    'TELR-6640'),
  ('00000000-0000-4000-a000-000000000012', 'Institut Punt de Creu',      'institute', 'Vic',        'PUNT-7213'),
  ('00000000-0000-4000-a000-000000000003', 'Acadèmia Cabdell',           'academy',   'Lleida',     'CABD-5520'),
  ('00000000-0000-4000-a000-000000000004', 'Acadèmia Ronroneig',         'academy',   'Tàrrega',    'RONR-7764'),
  ('00000000-0000-4000-a000-000000000013', 'Acadèmia Mixeta Code',       'academy',   'Barcelona',  'MIXA-8031'),
  ('00000000-0000-4000-a000-000000000014', 'Acadèmia Llana Lab',         'academy',   'Sabadell',   'LLAN-8456'),
  ('00000000-0000-4000-a000-000000000015', 'Acadèmia Píxel i Punt',      'academy',   'Terrassa',   'PIXE-9012'),
  ('00000000-0000-4000-a000-000000000016', 'Acadèmia Gats Programadors', 'academy',   'Figueres',   'GATS-9378')
on conflict (id) do update
  set name = excluded.name, type = excluded.type, city = excluded.city, code = excluded.code;

alter table public.organizations alter column code set not null;
