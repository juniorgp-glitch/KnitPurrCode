-- Demo data: fictional schools and academies + a shared exercise library.
-- Users (teachers/students) are created through Supabase Auth, not here.

insert into public.organizations (id, name, type, city) values
  ('00000000-0000-4000-a000-000000000001', 'Escola Teixidors del Codi', 'school',  'Lleida'),
  ('00000000-0000-4000-a000-000000000002', 'Institut Fil i Agulla',      'school',  'Balaguer'),
  ('00000000-0000-4000-a000-000000000003', 'Acadèmia Cabdell',           'academy', 'Lleida'),
  ('00000000-0000-4000-a000-000000000004', 'Acadèmia Ronroneig',         'academy', 'Tàrrega')
on conflict (id) do nothing;

-- Shared library (organization_id null): one exercise per core concept.
-- starter_blocks stay empty until the block format of the editor is defined.
insert into public.exercises (id, organization_id, title, concept, description, difficulty) values
  ('00000000-0000-4000-b000-000000000001', null, 'El gato va a casa',      'sequences',
   'Ordena los bloques para que el gato llegue a su ovillo sin saltarse ningún paso.', 1),
  ('00000000-0000-4000-b000-000000000002', null, 'Teje la bufanda',        'loops',
   'El programa repite el mismo punto 10 veces a mano. ¿Puedes arreglarlo con un bucle?', 1),
  ('00000000-0000-4000-b000-000000000003', null, '¿Lana roja o azul?',     'conditionals',
   'El gato elige mal el color del ovillo. Encuentra el error en la condición.', 2),
  ('00000000-0000-4000-b000-000000000004', null, 'Cuenta los ovillos',     'variables',
   'El contador de ovillos siempre marca 0. Descubre por qué y corrígelo.', 2),
  ('00000000-0000-4000-b000-000000000005', null, 'El gato despierta',      'events',
   'El gato no reacciona al hacer clic. Conecta el bloque de evento correcto.', 1),
  ('00000000-0000-4000-b000-000000000006', null, 'El nudo escondido',      'debugging',
   'Este programa tiene dos errores. Léelo con atención y arréglalos sin empezar de cero.', 3)
on conflict (id) do nothing;
