/**
 * Demo fixtures (fictional people and centres). They mirror the Supabase schema
 * (organizations, profiles, classrooms, assignments, attempts) so swapping the mock
 * API for real endpoints does not change the shape the services receive.
 *
 * Every demo account uses the password: Demo1234
 */

export const DEMO_PASSWORD = "Demo1234";

export const centers = [
  { id: "c-teix", name: "Escola Teixidors del Codi", type: "school", city: "Lleida", code: "TEIX-2041" },
  { id: "c-fila", name: "Institut Fil i Agulla", type: "school", city: "Balaguer", code: "FILA-3187" },
  { id: "c-cabd", name: "Acadèmia Cabdell", type: "academy", city: "Lleida", code: "CABD-5520" },
  { id: "c-ronr", name: "Acadèmia Ronroneig", type: "academy", city: "Tàrrega", code: "RONR-7764" },
];

const user = (id, name, email, role, centerId, bio = "") => ({
  id,
  name,
  email: `${email}@knitpurrcode.com`,
  password: DEMO_PASSWORD,
  role,
  centerId,
  bio,
  joinedAt: "2026-09-12T08:00:00.000Z",
});

export const users = [
  user("t-marta", "Marta Vidal Puig", "marta.vidal", "teacher", "c-teix", "Profesora de Tecnología. Me encanta enseñar a pensar antes de programar."),
  user("t-jordi", "Jordi Serra Camps", "jordi.serra", "teacher", "c-teix", "Matemáticas y lógica. Fan de los acertijos."),
  user("t-laura", "Laura Ferrer Soler", "laura.ferrer", "teacher", "c-cabd", "Formadora en programación creativa para jóvenes."),
  user("t-pau", "Pau Roca Martí", "pau.roca", "teacher", "c-fila", "Robótica educativa y proyectos maker."),
  user("s-aina", "Aina Costa Ribas", "aina.costa", "student", "c-teix", "1º ESO A. Me gustan los gatos y los videojuegos."),
  user("s-nil", "Nil Puig Bosch", "nil.puig", "student", "c-teix"),
  user("s-julia", "Júlia Font Mas", "julia.font", "student", "c-teix"),
  user("s-eric", "Èric Mas Vilalta", "eric.mas", "student", "c-teix"),
  user("s-clara", "Clara Bosch Pons", "clara.bosch", "student", "c-teix"),
  user("s-marc", "Marc Riera Soler", "marc.riera", "student", "c-teix"),
  user("s-laia", "Laia Camps Roig", "laia.camps", "student", "c-teix"),
  user("s-hugo", "Hugo Martín Gil", "hugo.martin", "student", "c-cabd"),
  user("s-lucia", "Lucía Romero Vega", "lucia.romero", "student", "c-cabd"),
  user("s-oriol", "Oriol Pons Ferré", "oriol.pons", "student", "c-fila"),
];

export const courses = [
  {
    id: "k-pc1",
    centerId: "c-teix",
    teacherId: "t-marta",
    name: "Pensamiento computacional · 1º ESO A",
    concept: "Secuencias y bucles",
    description: "Aprendemos a dar instrucciones en orden y a repetirlas sin escribirlas mil veces.",
    schedule: "Lunes y miércoles · 10:00",
    cover: "linear-gradient(135deg, #3b818c, #96cc8f)",
    studentIds: ["s-aina", "s-nil", "s-julia", "s-eric", "s-clara", "s-marc", "s-laia"],
  },
  {
    id: "k-log2",
    centerId: "c-teix",
    teacherId: "t-jordi",
    name: "Lógica y condiciones · 2º ESO",
    concept: "Condicionales",
    description: "Si llueve, paraguas; si no, gafas de sol. Tomamos decisiones con bloques.",
    schedule: "Martes · 12:00",
    cover: "linear-gradient(135deg, #1c8a0d, #9dd3dc)",
    studentIds: ["s-aina", "s-nil", "s-julia", "s-clara"],
  },
  {
    id: "k-rob",
    centerId: "c-teix",
    teacherId: "t-marta",
    name: "Robótica creativa",
    concept: "Eventos",
    description: "Hacemos que los personajes reaccionen a clics, teclas y mensajes.",
    schedule: "Jueves · 16:30 (extraescolar)",
    cover: "linear-gradient(135deg, #2c6b52, #9dd3dc)",
    studentIds: ["s-aina", "s-eric", "s-marc", "s-laia"],
  },
  {
    id: "k-ini",
    centerId: "c-cabd",
    teacherId: "t-laura",
    name: "Iniciación a la programación",
    concept: "Variables",
    description: "Guardamos datos en cajas con nombre y los usamos para contar, sumar y decidir.",
    schedule: "Sábados · 10:00",
    cover: "linear-gradient(135deg, #3b818c, #1c8a0d)",
    studentIds: ["s-hugo", "s-lucia"],
  },
  {
    id: "k-mak",
    centerId: "c-fila",
    teacherId: "t-pau",
    name: "Taller maker · 3º ESO",
    concept: "Depuración",
    description: "Encontramos y arreglamos errores en programas que casi funcionan.",
    schedule: "Viernes · 09:00",
    cover: "linear-gradient(135deg, #96cc8f, #3b818c)",
    studentIds: ["s-oriol"],
  },
];

/** dueInDays is relative to "today" so the demo always looks current. */
export const activities = [
  {
    id: "a-gato", courseId: "k-pc1", title: "El gato va a casa", concept: "Secuencias", difficulty: 1, dueInDays: -3,
    description: "Ordena los bloques para que MichiCode llegue a su ovillo sin saltarse ningún paso.",
    blocks: [
      { kind: "event", text: "al hacer clic en ▶" },
      { kind: "action", text: "avanzar 2 pasos" },
      { kind: "action", text: "girar a la derecha", bug: true },
      { kind: "action", text: "avanzar 3 pasos" },
    ],
  },
  {
    id: "a-bufanda", courseId: "k-pc1", title: "Teje la bufanda", concept: "Bucles", difficulty: 1, dueInDays: 2,
    description: "El programa repite el mismo punto 10 veces a mano. ¿Puedes arreglarlo con un bucle?",
    blocks: [
      { kind: "event", text: "al empezar" },
      { kind: "loop", text: "repetir", value: "10", children: [{ kind: "action", text: "tejer un punto" }] },
    ],
  },
  {
    id: "a-patron", courseId: "k-pc1", title: "Patrón de rayas", concept: "Bucles anidados", difficulty: 2, dueInDays: 6,
    description: "Una fila azul, una verde… El patrón se rompe en la tercera fila. Encuentra por qué.",
    blocks: [
      { kind: "loop", text: "repetir", value: "4", children: [
        { kind: "action", text: "cambiar color" },
        { kind: "loop", text: "repetir", value: "8", children: [{ kind: "action", text: "tejer un punto", bug: true }] },
      ] },
    ],
  },
  {
    id: "a-lana", courseId: "k-log2", title: "¿Lana roja o azul?", concept: "Condicionales", difficulty: 2, dueInDays: 1,
    description: "MichiCode elige mal el color del ovillo. Encuentra el error en la condición.",
    blocks: [
      { kind: "logic", text: "si", value: "color = rojo", children: [{ kind: "action", text: "coger ovillo azul", bug: true }] },
      { kind: "logic", text: "si no", children: [{ kind: "action", text: "coger ovillo rojo" }] },
    ],
  },
  {
    id: "a-semaforo", courseId: "k-log2", title: "El semáforo gatuno", concept: "Condiciones encadenadas", difficulty: 3, dueInDays: 9,
    description: "Tres colores, tres acciones. Lee el programa y explica qué pasa con la luz ámbar.",
    blocks: [
      { kind: "logic", text: "si", value: "luz = verde", children: [{ kind: "action", text: "cruzar" }] },
      { kind: "logic", text: "si no, si", value: "luz = roja", children: [{ kind: "action", text: "esperar" }] },
    ],
  },
  {
    id: "a-despierta", courseId: "k-rob", title: "MichiCode despierta", concept: "Eventos", difficulty: 1, dueInDays: -1,
    description: "El gato no reacciona al hacer clic. Conecta el bloque de evento correcto.",
    blocks: [
      { kind: "event", text: "al pulsar espacio", bug: true },
      { kind: "action", text: "decir «¡Miau!»" },
    ],
  },
  {
    id: "a-mensajes", courseId: "k-rob", title: "Mensajes entre gatos", concept: "Mensajes", difficulty: 2, dueInDays: 4,
    description: "Un gato avisa a otro, pero el segundo nunca responde. ¿Qué mensaje falta?",
    blocks: [
      { kind: "event", text: "al hacer clic en ▶" },
      { kind: "action", text: "enviar mensaje", value: "hola" },
    ],
  },
  {
    id: "a-cuenta", courseId: "k-ini", title: "Cuenta los ovillos", concept: "Variables", difficulty: 2, dueInDays: 3,
    description: "El contador de ovillos siempre marca 0. Descubre por qué y corrígelo.",
    blocks: [
      { kind: "action", text: "fijar ovillos a", value: "0" },
      { kind: "loop", text: "repetir", value: "5", children: [{ kind: "action", text: "fijar ovillos a", value: "0", bug: true }] },
    ],
  },
  {
    id: "a-nudo", courseId: "k-mak", title: "El nudo escondido", concept: "Depuración", difficulty: 3, dueInDays: 5,
    description: "Este programa tiene dos errores. Léelo con atención y arréglalos sin empezar de cero.",
    blocks: [
      { kind: "event", text: "al empezar" },
      { kind: "loop", text: "repetir", value: "3", children: [{ kind: "action", text: "avanzar", value: "-1", bug: true }] },
    ],
  },
];

/** status: not_started | in_progress | stuck | completed. Missing rows mean not_started. */
export const progress = [
  // El gato va a casa
  ...["s-aina", "s-nil", "s-julia", "s-clara", "s-laia"].map((s) => ({ activityId: "a-gato", studentId: s, status: "completed" })),
  { activityId: "a-gato", studentId: "s-eric", status: "completed" },
  { activityId: "a-gato", studentId: "s-marc", status: "stuck" },
  // Teje la bufanda
  { activityId: "a-bufanda", studentId: "s-aina", status: "completed" },
  { activityId: "a-bufanda", studentId: "s-nil", status: "in_progress" },
  { activityId: "a-bufanda", studentId: "s-julia", status: "stuck" },
  { activityId: "a-bufanda", studentId: "s-eric", status: "stuck" },
  { activityId: "a-bufanda", studentId: "s-clara", status: "in_progress" },
  { activityId: "a-bufanda", studentId: "s-laia", status: "completed" },
  // Patrón de rayas
  { activityId: "a-patron", studentId: "s-aina", status: "in_progress" },
  // ¿Lana roja o azul?
  { activityId: "a-lana", studentId: "s-aina", status: "stuck" },
  { activityId: "a-lana", studentId: "s-nil", status: "completed" },
  { activityId: "a-lana", studentId: "s-julia", status: "in_progress" },
  // Robótica
  { activityId: "a-despierta", studentId: "s-aina", status: "completed" },
  { activityId: "a-despierta", studentId: "s-eric", status: "completed" },
  { activityId: "a-despierta", studentId: "s-marc", status: "in_progress" },
  { activityId: "a-despierta", studentId: "s-laia", status: "completed" },
  { activityId: "a-mensajes", studentId: "s-laia", status: "in_progress" },
  // Cabdell
  { activityId: "a-cuenta", studentId: "s-hugo", status: "in_progress" },
  { activityId: "a-cuenta", studentId: "s-lucia", status: "stuck" },
];
