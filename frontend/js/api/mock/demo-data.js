/**
 * Demo fixtures (fictional people and centres) in Spanish, Catalan and English.
 * They mirror the Supabase schema (organizations, profiles, classrooms, assignments,
 * attempts) so swapping the mock API for real endpoints does not change the shape the
 * services receive. Relative day offsets keep the demo always "current".
 *
 * Every demo account uses the password: Demo1234
 */
export { centers } from "./centers.data.js";

export const DEMO_PASSWORD = "Demo1234";

/** Localized text helper: L("es", "ca", "en"). */
const L = (es, ca, en) => ({ es, ca, en });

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

/** schedule.days: ISO weekday numbers (1 = Monday). */
export const courses = [
  {
    id: "k-pc1", centerId: "c-teix", teacherId: "t-marta", color: "teal",
    name: L("Pensamiento computacional · 1º ESO A", "Pensament computacional · 1r ESO A", "Computational thinking · Year 7 A"),
    concept: L("Secuencias y bucles", "Seqüències i bucles", "Sequences and loops"),
    description: L(
      "Aprendemos a dar instrucciones en orden y a repetirlas sin escribirlas mil veces.",
      "Aprenem a donar instruccions en ordre i a repetir-les sense escriure-les mil vegades.",
      "We learn to give instructions in order and to repeat them without writing them a thousand times.",
    ),
    schedule: { days: [1, 3], time: "10:00" },
    studentIds: ["s-aina", "s-nil", "s-julia", "s-eric", "s-clara", "s-marc", "s-laia"],
  },
  {
    id: "k-log2", centerId: "c-teix", teacherId: "t-jordi", color: "green",
    name: L("Lógica y condiciones · 2º ESO", "Lògica i condicions · 2n ESO", "Logic and conditions · Year 8"),
    concept: L("Condicionales", "Condicionals", "Conditionals"),
    description: L(
      "Si llueve, paraguas; si no, gafas de sol. Tomamos decisiones con bloques.",
      "Si plou, paraigua; si no, ulleres de sol. Prenem decisions amb blocs.",
      "If it rains, umbrella; otherwise, sunglasses. We make decisions with blocks.",
    ),
    schedule: { days: [2], time: "12:00" },
    studentIds: ["s-aina", "s-nil", "s-julia", "s-clara"],
  },
  {
    id: "k-rob", centerId: "c-teix", teacherId: "t-marta", color: "sky",
    name: L("Robótica creativa", "Robòtica creativa", "Creative robotics"),
    concept: L("Eventos", "Esdeveniments", "Events"),
    description: L(
      "Hacemos que los personajes reaccionen a clics, teclas y mensajes.",
      "Fem que els personatges reaccionin a clics, tecles i missatges.",
      "We make characters react to clicks, keys and messages.",
    ),
    schedule: { days: [4], time: "16:30" },
    studentIds: ["s-aina", "s-eric", "s-marc", "s-laia"],
  },
  {
    id: "k-art", centerId: "c-teix", teacherId: "t-jordi", color: "peach",
    name: L("Arte con bloques", "Art amb blocs", "Art with blocks"),
    concept: L("Variables", "Variables", "Variables"),
    description: L(
      "Dibujamos patrones de colores con variables: tamaño, color y número de vueltas.",
      "Dibuixem patrons de colors amb variables: mida, color i nombre de voltes.",
      "We draw colourful patterns with variables: size, colour and number of turns.",
    ),
    schedule: { days: [5], time: "11:00" },
    studentIds: ["s-aina", "s-julia", "s-nil", "s-laia"],
  },
  {
    id: "k-ini", centerId: "c-cabd", teacherId: "t-laura", color: "mint",
    name: L("Iniciación a la programación", "Iniciació a la programació", "Introduction to programming"),
    concept: L("Variables", "Variables", "Variables"),
    description: L(
      "Guardamos datos en cajas con nombre y los usamos para contar, sumar y decidir.",
      "Guardem dades en capses amb nom i les fem servir per comptar, sumar i decidir.",
      "We store data in named boxes and use them to count, add and decide.",
    ),
    schedule: { days: [6], time: "10:00" },
    studentIds: ["s-hugo", "s-lucia"],
  },
  {
    id: "k-mak", centerId: "c-fila", teacherId: "t-pau", color: "sand",
    name: L("Taller maker · 3º ESO", "Taller maker · 3r ESO", "Maker workshop · Year 9"),
    concept: L("Depuración", "Depuració", "Debugging"),
    description: L(
      "Encontramos y arreglamos errores en programas que casi funcionan.",
      "Trobem i arreglem errors en programes que gairebé funcionen.",
      "We find and fix bugs in programs that almost work.",
    ),
    schedule: { days: [5], time: "09:00" },
    studentIds: ["s-oriol"],
  },
];

/* ── Block snippets (localized) ── */
const B = {
  clickStart: { kind: "event", text: L("al hacer clic en ▶", "en fer clic a ▶", "when ▶ clicked") },
  start: { kind: "event", text: L("al empezar", "en començar", "when program starts") },
  forward: (n, bug) => ({ kind: "action", text: L("avanzar", "avançar", "move"), value: typeof n === "object" ? n : String(n), bug }),
  turnRight: (bug) => ({ kind: "action", text: L("girar a la derecha", "girar a la dreta", "turn right"), bug }),
  knit: (bug) => ({ kind: "action", text: L("tejer un punto", "teixir un punt", "knit a stitch"), bug }),
  color: (bug) => ({ kind: "action", text: L("cambiar de color", "canviar de color", "change colour"), bug }),
  repeat: (n, children, bug) => ({ kind: "loop", text: L("repetir", "repetir", "repeat"), value: String(n), children, bug }),
  ifThen: (cond, children, bug) => ({ kind: "logic", text: L("si", "si", "if"), value: cond, children, bug }),
  orElse: (children) => ({ kind: "logic", text: L("si no", "si no", "else"), children }),
  say: (msg, bug) => ({ kind: "action", text: L("decir", "dir", "say"), value: msg, bug }),
  setVar: (name, v, bug) => ({ kind: "action", text: L(`fijar ${name} a`, `fixar ${name} a`, `set ${name} to`), value: String(v), bug }),
  changeVar: (name, v, bug) => ({ kind: "action", text: L(`sumar a ${name}`, `sumar a ${name}`, `change ${name} by`), value: String(v), bug }),
};

/** Assignments (graded block exercises with a due date). */
export const activities = [
  {
    id: "a-gato", courseId: "k-pc1", difficulty: 1, dueInDays: -3,
    title: L("El gato va a casa", "El gat va a casa", "The cat goes home"),
    concept: L("Secuencias", "Seqüències", "Sequences"),
    description: L(
      "Ordena los bloques para que MichiCode llegue a su ovillo sin saltarse ningún paso.",
      "Ordena els blocs perquè el MichiCode arribi al seu cabdell sense saltar-se cap pas.",
      "Put the blocks in order so MichiCode reaches its yarn ball without skipping a step.",
    ),
    blocks: [B.clickStart, B.forward(2), B.turnRight(true), B.forward(3)],
  },
  {
    id: "a-bufanda", courseId: "k-pc1", difficulty: 1, dueInDays: 2,
    title: L("Teje la bufanda", "Teixeix la bufanda", "Knit the scarf"),
    concept: L("Bucles", "Bucles", "Loops"),
    description: L(
      "El programa repite el mismo punto 10 veces a mano. ¿Puedes arreglarlo con un bucle?",
      "El programa repeteix el mateix punt 10 vegades a mà. Ho pots arreglar amb un bucle?",
      "The program repeats the same stitch 10 times by hand. Can you fix it with a loop?",
    ),
    blocks: [B.start, B.repeat(10, [B.knit(), B.color(true)])],
  },
  {
    id: "a-patron", courseId: "k-pc1", difficulty: 2, dueInDays: 6,
    title: L("Patrón de rayas", "Patró de ratlles", "Striped pattern"),
    concept: L("Bucles anidados", "Bucles imbricats", "Nested loops"),
    description: L(
      "Una fila azul, una verde… El patrón se rompe en la tercera fila. Encuentra por qué.",
      "Una fila blava, una de verda… El patró es trenca a la tercera fila. Troba per què.",
      "A blue row, a green row… The pattern breaks on the third row. Find out why.",
    ),
    blocks: [B.repeat(4, [B.color(), B.repeat(8, [B.knit(true)])])],
  },
  {
    id: "a-lana", courseId: "k-log2", difficulty: 2, dueInDays: 1,
    title: L("¿Lana roja o azul?", "Llana vermella o blava?", "Red or blue yarn?"),
    concept: L("Condicionales", "Condicionals", "Conditionals"),
    description: L(
      "MichiCode elige mal el color del ovillo. Encuentra el error en la condición.",
      "El MichiCode tria malament el color del cabdell. Troba l'error a la condició.",
      "MichiCode picks the wrong yarn colour. Find the bug in the condition.",
    ),
    blocks: [B.ifThen(L("color = rojo", "color = vermell", "colour = red"), [B.say(L("¡azul!", "blau!", "blue!"), true)]), B.orElse([B.say(L("¡rojo!", "vermell!", "red!"))])],
  },
  {
    id: "a-semaforo", courseId: "k-log2", difficulty: 3, dueInDays: 9,
    title: L("El semáforo gatuno", "El semàfor gatuní", "The kitty traffic light"),
    concept: L("Condiciones encadenadas", "Condicions encadenades", "Chained conditions"),
    description: L(
      "Tres colores, tres acciones. Lee el programa y explica qué pasa con la luz ámbar.",
      "Tres colors, tres accions. Llegeix el programa i explica què passa amb la llum ambre.",
      "Three colours, three actions. Read the program and explain what happens with amber.",
    ),
    blocks: [B.ifThen(L("luz = verde", "llum = verd", "light = green"), [B.say(L("cruzar", "creuar", "cross"))]), B.ifThen(L("luz = roja", "llum = vermell", "light = red"), [B.say(L("esperar", "esperar", "wait"))])],
  },
  {
    id: "a-despierta", courseId: "k-rob", difficulty: 1, dueInDays: -1,
    title: L("MichiCode despierta", "El MichiCode es desperta", "MichiCode wakes up"),
    concept: L("Eventos", "Esdeveniments", "Events"),
    description: L(
      "El gato no reacciona al hacer clic. Conecta el bloque de evento correcto.",
      "El gat no reacciona en fer clic. Connecta el bloc d'esdeveniment correcte.",
      "The cat doesn't react when clicked. Connect the right event block.",
    ),
    blocks: [{ kind: "event", text: L("al pulsar espacio", "en prémer espai", "when space pressed"), bug: true }, B.say(L("¡Miau!", "Mèu!", "Meow!"))],
  },
  {
    id: "a-mensajes", courseId: "k-rob", difficulty: 2, dueInDays: 4,
    title: L("Mensajes entre gatos", "Missatges entre gats", "Messages between cats"),
    concept: L("Mensajes", "Missatges", "Messages"),
    description: L(
      "Un gato avisa a otro, pero el segundo nunca responde. ¿Qué mensaje falta?",
      "Un gat avisa un altre, però el segon no respon mai. Quin missatge falta?",
      "One cat calls another, but the second never answers. Which message is missing?",
    ),
    blocks: [B.clickStart, { kind: "action", text: L("enviar mensaje", "enviar missatge", "broadcast"), value: L("hola", "hola", "hello") }],
  },
  {
    id: "a-espiral", courseId: "k-art", difficulty: 2, dueInDays: 3,
    title: L("Espiral de lana", "Espiral de llana", "Yarn spiral"),
    concept: L("Variables", "Variables", "Variables"),
    description: L(
      "La espiral debería crecer en cada vuelta, pero todas las vueltas miden lo mismo.",
      "L'espiral hauria de créixer a cada volta, però totes les voltes fan el mateix.",
      "The spiral should grow every turn, but every turn has the same size.",
    ),
    blocks: [B.setVar(L("tamaño", "mida", "size"), 10), B.repeat(12, [B.forward(L("tamaño", "mida", "size")), B.turnRight(), B.changeVar(L("tamaño", "mida", "size"), 0, true)])],
  },
  {
    id: "a-mosaico", courseId: "k-art", difficulty: 1, dueInDays: 8,
    title: L("Mosaico de colores", "Mosaic de colors", "Colour mosaic"),
    concept: L("Variables", "Variables", "Variables"),
    description: L(
      "Lee el programa y predice de qué color será el último cuadrado.",
      "Llegeix el programa i prediu de quin color serà l'últim quadrat.",
      "Read the program and predict the colour of the last square.",
    ),
    blocks: [B.setVar("color", 1), B.repeat(5, [B.color(), B.changeVar("color", 1)])],
  },
  {
    id: "a-cuenta", courseId: "k-ini", difficulty: 2, dueInDays: 3,
    title: L("Cuenta los ovillos", "Compta els cabdells", "Count the yarn balls"),
    concept: L("Variables", "Variables", "Variables"),
    description: L(
      "El contador de ovillos siempre marca 0. Descubre por qué y corrígelo.",
      "El comptador de cabdells sempre marca 0. Descobreix per què i corregeix-ho.",
      "The yarn counter always shows 0. Find out why and fix it.",
    ),
    blocks: [B.setVar(L("ovillos", "cabdells", "balls"), 0), B.repeat(5, [B.setVar(L("ovillos", "cabdells", "balls"), 0, true)])],
  },
  {
    id: "a-nudo", courseId: "k-mak", difficulty: 3, dueInDays: 5,
    title: L("El nudo escondido", "El nus amagat", "The hidden knot"),
    concept: L("Depuración", "Depuració", "Debugging"),
    description: L(
      "Este programa tiene dos errores. Léelo con atención y arréglalos sin empezar de cero.",
      "Aquest programa té dos errors. Llegeix-lo amb atenció i arregla'ls sense començar de zero.",
      "This program has two bugs. Read it carefully and fix them without starting over.",
    ),
    blocks: [B.start, B.repeat(3, [B.forward(-1, true)])],
  },
];

/** status: not_started | in_progress | stuck | completed. Missing rows mean not_started. */
export const progress = [
  ...["s-aina", "s-nil", "s-julia", "s-clara", "s-laia", "s-eric"].map((s) => ({ activityId: "a-gato", studentId: s, status: "completed" })),
  { activityId: "a-gato", studentId: "s-marc", status: "stuck" },
  { activityId: "a-bufanda", studentId: "s-aina", status: "completed" },
  { activityId: "a-bufanda", studentId: "s-nil", status: "in_progress" },
  { activityId: "a-bufanda", studentId: "s-julia", status: "stuck" },
  { activityId: "a-bufanda", studentId: "s-eric", status: "stuck" },
  { activityId: "a-bufanda", studentId: "s-clara", status: "in_progress" },
  { activityId: "a-bufanda", studentId: "s-laia", status: "completed" },
  { activityId: "a-patron", studentId: "s-aina", status: "in_progress" },
  { activityId: "a-lana", studentId: "s-aina", status: "stuck" },
  { activityId: "a-lana", studentId: "s-nil", status: "completed" },
  { activityId: "a-lana", studentId: "s-julia", status: "in_progress" },
  { activityId: "a-despierta", studentId: "s-aina", status: "completed" },
  { activityId: "a-despierta", studentId: "s-eric", status: "completed" },
  { activityId: "a-despierta", studentId: "s-marc", status: "in_progress" },
  { activityId: "a-despierta", studentId: "s-laia", status: "completed" },
  { activityId: "a-mensajes", studentId: "s-laia", status: "in_progress" },
  { activityId: "a-espiral", studentId: "s-julia", status: "completed" },
  { activityId: "a-espiral", studentId: "s-nil", status: "stuck" },
  { activityId: "a-mosaico", studentId: "s-aina", status: "completed" },
  { activityId: "a-cuenta", studentId: "s-hugo", status: "in_progress" },
  { activityId: "a-cuenta", studentId: "s-lucia", status: "stuck" },
];

/* ── Course content: units and lessons ── */
const lesson = (id, type, minutes, title) => ({ id, type, minutes, title });

export const units = [
  {
    id: "u-pc1-1", courseId: "k-pc1",
    title: L("Unidad 1 · Instrucciones en orden", "Unitat 1 · Instruccions en ordre", "Unit 1 · Instructions in order"),
    lessons: [
      lesson("l-pc1-1", "reading", 8, L("¿Qué es un algoritmo?", "Què és un algorisme?", "What is an algorithm?")),
      lesson("l-pc1-2", "example", 6, L("Receta de una bufanda paso a paso", "Recepta d'una bufanda pas a pas", "A step-by-step scarf recipe")),
      lesson("l-pc1-3", "video", 5, L("El orden importa", "L'ordre importa", "Order matters")),
    ],
  },
  {
    id: "u-pc1-2", courseId: "k-pc1",
    title: L("Unidad 2 · Repetir sin repetirse", "Unitat 2 · Repetir sense repetir-se", "Unit 2 · Repeat without repeating yourself"),
    lessons: [
      lesson("l-pc1-4", "reading", 10, L("El bloque «repetir»", "El bloc «repetir»", "The «repeat» block")),
      lesson("l-pc1-5", "example", 7, L("De 10 bloques a 1 bucle", "De 10 blocs a 1 bucle", "From 10 blocks to 1 loop")),
    ],
  },
  {
    id: "u-pc1-3", courseId: "k-pc1",
    title: L("Unidad 3 · Bucles dentro de bucles", "Unitat 3 · Bucles dins de bucles", "Unit 3 · Loops inside loops"),
    lessons: [
      lesson("l-pc1-6", "video", 6, L("Filas y columnas de puntos", "Files i columnes de punts", "Rows and columns of stitches")),
      lesson("l-pc1-7", "reading", 9, L("Cómo leer un bucle anidado", "Com llegir un bucle imbricat", "How to read a nested loop")),
    ],
  },
  {
    id: "u-log2-1", courseId: "k-log2",
    title: L("Unidad 1 · Verdadero o falso", "Unitat 1 · Cert o fals", "Unit 1 · True or false"),
    lessons: [
      lesson("l-log2-1", "reading", 8, L("Preguntas que solo tienen dos respuestas", "Preguntes que només tenen dues respostes", "Questions with only two answers")),
      lesson("l-log2-2", "example", 6, L("Si llueve… paraguas", "Si plou… paraigua", "If it rains… umbrella")),
    ],
  },
  {
    id: "u-log2-2", courseId: "k-log2",
    title: L("Unidad 2 · Si no, entonces…", "Unitat 2 · Si no, aleshores…", "Unit 2 · Else, then…"),
    lessons: [
      lesson("l-log2-3", "video", 7, L("El bloque «si no»", "El bloc «si no»", "The «else» block")),
      lesson("l-log2-4", "reading", 10, L("Condiciones encadenadas", "Condicions encadenades", "Chained conditions")),
    ],
  },
  {
    id: "u-rob-1", courseId: "k-rob",
    title: L("Unidad 1 · Cuando pasa algo…", "Unitat 1 · Quan passa alguna cosa…", "Unit 1 · When something happens…"),
    lessons: [
      lesson("l-rob-1", "reading", 7, L("¿Qué es un evento?", "Què és un esdeveniment?", "What is an event?")),
      lesson("l-rob-2", "example", 6, L("Clics, teclas y temporizadores", "Clics, tecles i temporitzadors", "Clicks, keys and timers")),
    ],
  },
  {
    id: "u-rob-2", courseId: "k-rob",
    title: L("Unidad 2 · Personajes que hablan", "Unitat 2 · Personatges que parlen", "Unit 2 · Characters that talk"),
    lessons: [lesson("l-rob-3", "video", 8, L("Enviar y recibir mensajes", "Enviar i rebre missatges", "Sending and receiving messages"))],
  },
  {
    id: "u-art-1", courseId: "k-art",
    title: L("Unidad 1 · Cajas con nombre", "Unitat 1 · Capses amb nom", "Unit 1 · Named boxes"),
    lessons: [
      lesson("l-art-1", "reading", 8, L("¿Qué es una variable?", "Què és una variable?", "What is a variable?")),
      lesson("l-art-2", "example", 9, L("Una espiral que crece", "Una espiral que creix", "A growing spiral")),
    ],
  },
  {
    id: "u-ini-1", courseId: "k-ini",
    title: L("Unidad 1 · Contar con variables", "Unitat 1 · Comptar amb variables", "Unit 1 · Counting with variables"),
    lessons: [lesson("l-ini-1", "reading", 8, L("Fijar y sumar", "Fixar i sumar", "Set and change"))],
  },
  {
    id: "u-mak-1", courseId: "k-mak",
    title: L("Unidad 1 · Detective de errores", "Unitat 1 · Detectiu d'errors", "Unit 1 · Bug detective"),
    lessons: [lesson("l-mak-1", "reading", 10, L("Leer antes de tocar", "Llegir abans de tocar", "Read before you touch"))],
  },
];

export const lessonsDone = [
  ...["l-pc1-1", "l-pc1-2", "l-pc1-3", "l-pc1-4"].map((lessonId) => ({ lessonId, userId: "s-aina" })),
  { lessonId: "l-log2-1", userId: "s-aina" },
  { lessonId: "l-rob-1", userId: "s-aina" },
];

/* ── Practice (ungraded) ── */
export const practice = [
  {
    id: "p-pc1-1", courseId: "k-pc1", difficulty: 1, minutes: 5,
    title: L("Calentamiento: tres pasos", "Escalfament: tres passos", "Warm-up: three steps"),
    concept: L("Secuencias", "Seqüències", "Sequences"),
    description: L("¿Llega MichiCode al ovillo? Predice antes de ejecutar.", "Arriba el MichiCode al cabdell? Prediu-ho abans d'executar.", "Does MichiCode reach the yarn? Predict before running."),
    blocks: [B.clickStart, B.forward(1), B.forward(1), B.forward(1)],
  },
  {
    id: "p-pc1-2", courseId: "k-pc1", difficulty: 2, minutes: 8,
    title: L("¿Cuántos puntos?", "Quants punts?", "How many stitches?"),
    concept: L("Bucles", "Bucles", "Loops"),
    description: L("Cuenta cuántas veces se teje un punto en este programa.", "Compta quantes vegades es teixeix un punt en aquest programa.", "Count how many times a stitch is knitted in this program."),
    blocks: [B.repeat(3, [B.knit(), B.knit()])],
  },
  {
    id: "p-pc1-3", courseId: "k-pc1", difficulty: 3, minutes: 10,
    title: L("El bucle que no acaba", "El bucle que no s'acaba", "The never-ending loop"),
    concept: L("Bucles", "Bucles", "Loops"),
    description: L("Algo hace que este bucle sea infinito. ¿Lo encuentras?", "Alguna cosa fa que aquest bucle sigui infinit. El trobes?", "Something makes this loop infinite. Can you spot it?"),
    blocks: [B.repeat("∞", [B.knit()], true)],
  },
  {
    id: "p-log2-1", courseId: "k-log2", difficulty: 1, minutes: 6,
    title: L("¿Paraguas o gafas?", "Paraigua o ulleres?", "Umbrella or sunglasses?"),
    concept: L("Condicionales", "Condicionals", "Conditionals"),
    description: L("Si hoy llueve, ¿qué dirá el gato?", "Si avui plou, què dirà el gat?", "If it rains today, what will the cat say?"),
    blocks: [B.ifThen(L("llueve", "plou", "raining"), [B.say(L("paraguas", "paraigua", "umbrella"))]), B.orElse([B.say(L("gafas de sol", "ulleres de sol", "sunglasses"))])],
  },
  {
    id: "p-rob-1", courseId: "k-rob", difficulty: 1, minutes: 5,
    title: L("¿Qué tecla lo activa?", "Quina tecla l'activa?", "Which key triggers it?"),
    concept: L("Eventos", "Esdeveniments", "Events"),
    description: L("Lee el evento y di qué hay que pulsar.", "Llegeix l'esdeveniment i digues què cal prémer.", "Read the event and say what to press."),
    blocks: [{ kind: "event", text: L("al pulsar flecha arriba", "en prémer fletxa amunt", "when up arrow pressed") }, B.forward(2)],
  },
  {
    id: "p-art-1", courseId: "k-art", difficulty: 2, minutes: 7,
    title: L("La variable traviesa", "La variable entremaliada", "The naughty variable"),
    concept: L("Variables", "Variables", "Variables"),
    description: L("¿Qué valor tiene «tamaño» al terminar?", "Quin valor té «mida» en acabar?", "What is the value of «size» at the end?"),
    blocks: [B.setVar(L("tamaño", "mida", "size"), 5), B.repeat(3, [B.changeVar(L("tamaño", "mida", "size"), 2)])],
  },
  {
    id: "p-ini-1", courseId: "k-ini", difficulty: 1, minutes: 5,
    title: L("Cuenta hasta tres", "Compta fins a tres", "Count to three"),
    concept: L("Variables", "Variables", "Variables"),
    description: L("¿Cuánto vale el contador al final?", "Quant val el comptador al final?", "What is the counter worth at the end?"),
    blocks: [B.setVar("n", 0), B.repeat(3, [B.changeVar("n", 1)])],
  },
  {
    id: "p-mak-1", courseId: "k-mak", difficulty: 2, minutes: 8,
    title: L("Dos errores, un programa", "Dos errors, un programa", "Two bugs, one program"),
    concept: L("Depuración", "Depuració", "Debugging"),
    description: L("Marca mentalmente los dos bloques sospechosos.", "Marca mentalment els dos blocs sospitosos.", "Spot the two suspicious blocks."),
    blocks: [B.start, B.forward(-2, true), B.turnRight(true)],
  },
];

/* ── Exam practice (self-check quizzes) ── */
const q = (id, prompt, options, answer, explanation, blocks) => ({ id, prompt, options, answer, explanation, blocks });

export const exams = [
  {
    id: "e-pc1", courseId: "k-pc1", minutes: 10,
    title: L("Simulacro · Secuencias y bucles", "Simulacre · Seqüències i bucles", "Mock exam · Sequences and loops"),
    description: L("4 preguntas para comprobar que entiendes los bucles antes del examen.", "4 preguntes per comprovar que entens els bucles abans de l'examen.", "4 questions to check you understand loops before the exam."),
    questions: [
      q("q1", L("¿Cuántas veces se teje un punto?", "Quantes vegades es teixeix un punt?", "How many times is a stitch knitted?"),
        [L("3", "3", "3"), L("6", "6", "6"), L("9", "9", "9"), L("2", "2", "2")], 1,
        L("El bucle se repite 3 veces y dentro hay 2 bloques de tejer: 3 × 2 = 6.", "El bucle es repeteix 3 vegades i a dins hi ha 2 blocs de teixir: 3 × 2 = 6.", "The loop runs 3 times with 2 knit blocks inside: 3 × 2 = 6."),
        [B.repeat(3, [B.knit(), B.knit()])]),
      q("q2", L("¿Qué bloque sobra para que el gato vaya recto?", "Quin bloc sobra perquè el gat vagi recte?", "Which block must go so the cat walks straight?"),
        [L("avanzar 2", "avançar 2", "move 2"), L("girar a la derecha", "girar a la dreta", "turn right"), L("avanzar 3", "avançar 3", "move 3"), L("Ninguno", "Cap", "None")], 1,
        L("Si el gato gira, ya no avanza recto. El giro es el bloque que sobra.", "Si el gat gira, ja no avança recte. El gir és el bloc que sobra.", "If the cat turns, it no longer walks straight. The turn is the extra block."),
        [B.forward(2), B.turnRight(), B.forward(3)]),
      q("q3", L("¿Para qué sirve un bucle?", "Per a què serveix un bucle?", "What is a loop for?"),
        [L("Para decidir entre dos caminos", "Per decidir entre dos camins", "To choose between two paths"), L("Para repetir instrucciones", "Per repetir instruccions", "To repeat instructions"), L("Para guardar un número", "Per guardar un nombre", "To store a number"), L("Para empezar el programa", "Per començar el programa", "To start the program")], 1,
        L("Un bucle repite las instrucciones que tiene dentro.", "Un bucle repeteix les instruccions que té a dins.", "A loop repeats the instructions inside it."), null),
      q("q4", L("En un bucle anidado 4 × 8, ¿cuántos puntos se tejen?", "En un bucle imbricat 4 × 8, quants punts es teixeixen?", "In a 4 × 8 nested loop, how many stitches are knitted?"),
        [L("12", "12", "12"), L("24", "24", "24"), L("32", "32", "32"), L("48", "48", "48")], 2,
        L("El bucle interior (8) se ejecuta en cada vuelta del exterior (4): 4 × 8 = 32.", "El bucle interior (8) s'executa a cada volta de l'exterior (4): 4 × 8 = 32.", "The inner loop (8) runs on every turn of the outer one (4): 4 × 8 = 32."),
        [B.repeat(4, [B.repeat(8, [B.knit()])])]),
    ],
  },
  {
    id: "e-log2", courseId: "k-log2", minutes: 8,
    title: L("Simulacro · Condicionales", "Simulacre · Condicionals", "Mock exam · Conditionals"),
    description: L("3 preguntas sobre «si» y «si no».", "3 preguntes sobre «si» i «si no».", "3 questions about «if» and «else»."),
    questions: [
      q("q1", L("Si NO llueve, ¿qué dice el gato?", "Si NO plou, què diu el gat?", "If it is NOT raining, what does the cat say?"),
        [L("paraguas", "paraigua", "umbrella"), L("gafas de sol", "ulleres de sol", "sunglasses"), L("nada", "res", "nothing"), L("las dos cosas", "les dues coses", "both")], 1,
        L("Cuando la condición es falsa se ejecuta la rama «si no».", "Quan la condició és falsa s'executa la branca «si no».", "When the condition is false, the «else» branch runs."),
        [B.ifThen(L("llueve", "plou", "raining"), [B.say(L("paraguas", "paraigua", "umbrella"))]), B.orElse([B.say(L("gafas de sol", "ulleres de sol", "sunglasses"))])]),
      q("q2", L("¿Cuántas respuestas puede tener una condición?", "Quantes respostes pot tenir una condició?", "How many answers can a condition have?"),
        [L("Una", "Una", "One"), L("Dos", "Dues", "Two"), L("Tres", "Tres", "Three"), L("Infinitas", "Infinites", "Infinite")], 1,
        L("Una condición solo puede ser verdadera o falsa.", "Una condició només pot ser certa o falsa.", "A condition can only be true or false."), null),
      q("q3", L("Con la luz ámbar, ¿qué hace este programa?", "Amb la llum ambre, què fa aquest programa?", "With an amber light, what does this program do?"),
        [L("Cruzar", "Creuar", "Cross"), L("Esperar", "Esperar", "Wait"), L("Nada", "Res", "Nothing"), L("Da error", "Dona error", "It crashes")], 2,
        L("Ninguna condición es verdadera con ámbar, así que no se ejecuta nada.", "Cap condició és certa amb ambre, així que no s'executa res.", "No condition is true for amber, so nothing runs."),
        [B.ifThen(L("luz = verde", "llum = verd", "light = green"), [B.say(L("cruzar", "creuar", "cross"))]), B.ifThen(L("luz = roja", "llum = vermell", "light = red"), [B.say(L("esperar", "esperar", "wait"))])]),
    ],
  },
  {
    id: "e-rob", courseId: "k-rob", minutes: 6,
    title: L("Simulacro · Eventos", "Simulacre · Esdeveniments", "Mock exam · Events"),
    description: L("2 preguntas rápidas sobre eventos.", "2 preguntes ràpides sobre esdeveniments.", "2 quick questions about events."),
    questions: [
      q("q1", L("¿Cuándo dice «¡Miau!» el gato?", "Quan diu «Mèu!» el gat?", "When does the cat say «Meow!»?"),
        [L("Al hacer clic", "En fer clic", "When clicked"), L("Al pulsar espacio", "En prémer espai", "When space is pressed"), L("Siempre", "Sempre", "Always"), L("Nunca", "Mai", "Never")], 1,
        L("El bloque de evento indica cuándo empieza: al pulsar espacio.", "El bloc d'esdeveniment indica quan comença: en prémer espai.", "The event block says when it starts: when space is pressed."),
        [{ kind: "event", text: L("al pulsar espacio", "en prémer espai", "when space pressed") }, B.say(L("¡Miau!", "Mèu!", "Meow!"))]),
      q("q2", L("¿Qué necesita un gato para responder a un mensaje?", "Què necessita un gat per respondre a un missatge?", "What does a cat need to answer a message?"),
        [L("Un bucle", "Un bucle", "A loop"), L("Un bloque «al recibir»", "Un bloc «en rebre»", "A «when I receive» block"), L("Una variable", "Una variable", "A variable"), L("Nada", "Res", "Nothing")], 1,
        L("Solo reacciona quien tiene un evento «al recibir» ese mensaje.", "Només reacciona qui té un esdeveniment «en rebre» aquest missatge.", "Only a sprite with a «when I receive» event reacts."), null),
    ],
  },
  {
    id: "e-art", courseId: "k-art", minutes: 6,
    title: L("Simulacro · Variables", "Simulacre · Variables", "Mock exam · Variables"),
    description: L("2 preguntas sobre variables.", "2 preguntes sobre variables.", "2 questions about variables."),
    questions: [
      q("q1", L("¿Cuánto vale «tamaño» al terminar?", "Quant val «mida» en acabar?", "What is «size» at the end?"),
        [L("5", "5", "5"), L("7", "7", "7"), L("11", "11", "11"), L("6", "6", "6")], 2,
        L("Empieza en 5 y suma 2 tres veces: 5 + 6 = 11.", "Comença en 5 i suma 2 tres vegades: 5 + 6 = 11.", "It starts at 5 and adds 2 three times: 5 + 6 = 11."),
        [B.setVar(L("tamaño", "mida", "size"), 5), B.repeat(3, [B.changeVar(L("tamaño", "mida", "size"), 2)])]),
      q("q2", L("¿Qué es una variable?", "Què és una variable?", "What is a variable?"),
        [L("Una caja con nombre que guarda un valor", "Una capsa amb nom que guarda un valor", "A named box that stores a value"), L("Un tipo de bucle", "Un tipus de bucle", "A kind of loop"), L("Un error", "Un error", "A bug"), L("Un evento", "Un esdeveniment", "An event")], 0,
        L("Una variable guarda un valor que puede cambiar.", "Una variable guarda un valor que pot canviar.", "A variable stores a value that can change."), null),
    ],
  },
];

/** Previous self-check results (teacher summary). score = correct answers. */
export const examAttempts = [
  { examId: "e-pc1", userId: "s-nil", score: 3, total: 4 },
  { examId: "e-pc1", userId: "s-julia", score: 2, total: 4 },
  { examId: "e-pc1", userId: "s-laia", score: 4, total: 4 },
  { examId: "e-pc1", userId: "s-eric", score: 2, total: 4 },
  { examId: "e-log2", userId: "s-nil", score: 3, total: 3 },
];

/* ── Discussion forum ── */
export const threads = [
  {
    id: "t-pc1-1", courseId: "k-pc1", authorId: "t-marta", daysAgo: 6, pinned: true,
    title: L("Bienvenida al foro 🧶", "Benvinguda al fòrum 🧶", "Welcome to the forum 🧶"),
    body: L(
      "Aquí podéis preguntar dudas y ayudaros entre vosotros. Recordad: dad pistas, no soluciones.",
      "Aquí podeu preguntar dubtes i ajudar-vos entre vosaltres. Recordeu: doneu pistes, no solucions.",
      "Ask questions and help each other here. Remember: give hints, not solutions.",
    ),
    replies: [{ authorId: "s-laia", daysAgo: 5, body: L("¡Gracias, profe!", "Gràcies, profe!", "Thanks, Miss!") }],
  },
  {
    id: "t-pc1-2", courseId: "k-pc1", authorId: "s-julia", daysAgo: 2, pinned: false,
    title: L("¿Dónde va el cambio de color en la bufanda?", "On va el canvi de color a la bufanda?", "Where does the colour change go in the scarf?"),
    body: L(
      "Mi bufanda cambia de color en cada punto y no sé por qué.",
      "La meva bufanda canvia de color a cada punt i no sé per què.",
      "My scarf changes colour on every stitch and I don't know why.",
    ),
    replies: [
      { authorId: "s-nil", daysAgo: 2, body: L("Mira qué bloques están dentro del bucle y cuáles fuera 😉", "Mira quins blocs són dins del bucle i quins fora 😉", "Check which blocks are inside the loop and which are outside 😉") },
      { authorId: "t-marta", daysAgo: 1, body: L("¡Buena pista, Nil! Julia, prueba a leerlo en voz alta vuelta a vuelta.", "Bona pista, Nil! Júlia, prova de llegir-lo en veu alta volta a volta.", "Great hint, Nil! Júlia, try reading it aloud turn by turn.") },
    ],
  },
  {
    id: "t-log2-1", courseId: "k-log2", authorId: "s-aina", daysAgo: 1, pinned: false,
    title: L("¿«si no» siempre va después de «si»?", "«si no» sempre va després de «si»?", "Does «else» always come after «if»?"),
    body: L("No entiendo cuándo hace falta el «si no».", "No entenc quan cal el «si no».", "I don't get when «else» is needed."),
    replies: [{ authorId: "t-jordi", daysAgo: 0, body: L("Pregúntate: ¿quiero que pase algo cuando la condición es falsa?", "Pregunta't: vull que passi alguna cosa quan la condició és falsa?", "Ask yourself: do I want something to happen when the condition is false?") }],
  },
  {
    id: "t-rob-1", courseId: "k-rob", authorId: "s-eric", daysAgo: 3, pinned: false,
    title: L("Mi gato no responde al mensaje", "El meu gat no respon al missatge", "My cat ignores the message"),
    body: L("Envío «hola» pero el otro gato no hace nada.", "Envio «hola» però l'altre gat no fa res.", "I broadcast «hello» but the other cat does nothing."),
    replies: [],
  },
  {
    id: "t-art-1", courseId: "k-art", authorId: "t-jordi", daysAgo: 4, pinned: true,
    title: L("Comparte tu espiral", "Comparteix la teva espiral", "Share your spiral"),
    body: L("Cuando la tengáis, contad qué variable cambiasteis.", "Quan la tingueu, expliqueu quina variable vau canviar.", "Once you have it, tell us which variable you changed."),
    replies: [{ authorId: "s-julia", daysAgo: 2, body: L("¡Yo sumé 3 en cada vuelta y queda enorme!", "Jo vaig sumar 3 a cada volta i queda enorme!", "I added 3 each turn and it's huge!") }],
  },
];

/* ── Projects (free creations) ── */
export const projects = [
  { id: "pr-1", courseId: "k-pc1", ownerId: "s-aina", color: "sky", updatedDaysAgo: 1, title: L("Bufanda arcoíris", "Bufanda arc de Sant Martí", "Rainbow scarf"), description: L("Una bufanda con 7 colores usando un solo bucle.", "Una bufanda de 7 colors amb un sol bucle.", "A 7-colour scarf using a single loop.") },
  { id: "pr-2", courseId: "k-pc1", ownerId: "s-aina", color: "mint", updatedDaysAgo: 4, title: L("Laberinto de MichiCode", "Laberint del MichiCode", "MichiCode's maze"), description: L("MichiCode recorre un laberinto hasta su ovillo.", "El MichiCode recorre un laberint fins al seu cabdell.", "MichiCode walks a maze to its yarn ball.") },
  { id: "pr-3", courseId: "k-pc1", ownerId: "s-nil", color: "peach", updatedDaysAgo: 2, title: L("Baile de gatos", "Ball de gats", "Cat dance"), description: L("Tres gatos bailan en bucle.", "Tres gats ballen en bucle.", "Three cats dancing in a loop.") },
  { id: "pr-4", courseId: "k-pc1", ownerId: "s-julia", color: "sand", updatedDaysAgo: 3, title: L("Manta de cuadros", "Manta de quadres", "Checkered blanket"), description: L("Un patrón de cuadros con bucles anidados.", "Un patró de quadres amb bucles imbricats.", "A checkered pattern with nested loops.") },
  { id: "pr-5", courseId: "k-pc1", ownerId: "t-marta", color: "teal", updatedDaysAgo: 7, title: L("Ejemplo: guirnalda", "Exemple: garlanda", "Example: garland"), description: L("Proyecto de ejemplo de la profesora.", "Projecte d'exemple de la professora.", "The teacher's example project.") },
  { id: "pr-6", courseId: "k-log2", ownerId: "s-aina", color: "green", updatedDaysAgo: 5, title: L("El gato meteorólogo", "El gat meteoròleg", "The weather cat"), description: L("Dice qué ponerse según el tiempo.", "Diu què posar-se segons el temps.", "Says what to wear depending on the weather.") },
  { id: "pr-7", courseId: "k-rob", ownerId: "s-laia", color: "sky", updatedDaysAgo: 1, title: L("Gato despertador", "Gat despertador", "Alarm cat"), description: L("Maúlla cuando pulsas una tecla.", "Miola quan prems una tecla.", "Meows when you press a key.") },
  { id: "pr-8", courseId: "k-art", ownerId: "s-aina", color: "peach", updatedDaysAgo: 2, title: L("Flor de lana", "Flor de llana", "Yarn flower"), description: L("Pétalos que crecen con una variable.", "Pètals que creixen amb una variable.", "Petals that grow with a variable.") },
];
