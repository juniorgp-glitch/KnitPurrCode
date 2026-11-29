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
  user("t-nuria", "Núria Soler Vidal", "nuria.soler", "teacher", "c-teix", "Informática en 4º de ESO. Me gusta que mis alumnos se equivoquen y lo arreglen solos."),
  user("s-pol", "Pol Roca Font", "pol.roca", "student", "c-teix", "4º ESO B. Fan de los videojuegos retro."),
];

/** schedule.days: ISO weekday numbers (1 = Monday). language: "c" | "cpp" (block editor + compiler). */
export const courses = [
  {
    id: "k-pc1", centerId: "c-teix", teacherId: "t-marta", color: "teal", language: "c",
    name: L("Fundamentos de C · 1º Bachillerato TIC", "Fonaments de C · 1r Batxillerat TIC", "C fundamentals · Year 12 ICT"),
    concept: L("Salida, variables y entrada", "Sortida, variables i entrada", "Output, variables and input"),
    description: L(
      "Primeros programas en C: mostrar texto con printf, guardar datos en variables, leerlos con scanf y calcular con ellos.",
      "Primers programes en C: mostrar text amb printf, desar dades en variables, llegir-les amb scanf i calcular-hi.",
      "First C programs: print text with printf, store data in variables, read it with scanf and compute with it.",
    ),
    schedule: { days: [1, 3], time: "10:00" },
    studentIds: ["s-aina", "s-nil", "s-julia", "s-eric", "s-clara", "s-marc", "s-laia"],
  },
  {
    id: "k-log2", centerId: "c-teix", teacherId: "t-jordi", color: "green", language: "c",
    name: L("Decisiones y bucles en C", "Decisions i bucles en C", "Decisions and loops in C"),
    concept: L("Condicionales y bucles", "Condicionals i bucles", "Conditionals and loops"),
    description: L(
      "if, else if, while y funciones: programas que deciden, repiten y se organizan.",
      "if, else if, while i funcions: programes que decideixen, repeteixen i s'organitzen.",
      "if, else if, while and functions: programs that decide, repeat and stay organised.",
    ),
    schedule: { days: [2], time: "12:00" },
    studentIds: ["s-aina", "s-nil", "s-julia", "s-clara"],
  },
  {
    id: "k-rob", centerId: "c-teix", teacherId: "t-marta", color: "sky", language: "cpp",
    name: L("C++ para robótica", "C++ per a robòtica", "C++ for robotics"),
    concept: L("Sensores, vectores y algoritmos", "Sensors, vectors i algorismes", "Sensors, vectors and algorithms"),
    description: L(
      "Simulamos un robot en C++: lecturas de sensores en vectores, órdenes en strings y algoritmos de la librería estándar.",
      "Simulem un robot en C++: lectures de sensors en vectors, ordres en strings i algorismes de la biblioteca estàndard.",
      "We simulate a robot in C++: sensor readings in vectors, commands in strings and standard-library algorithms.",
    ),
    schedule: { days: [4], time: "16:30" },
    studentIds: ["s-aina", "s-eric", "s-marc", "s-laia"],
  },
  {
    id: "k-art", centerId: "c-teix", teacherId: "t-jordi", color: "peach", language: "c",
    name: L("Arte ASCII con bucles", "Art ASCII amb bucles", "ASCII art with loops"),
    concept: L("Bucles anidados y patrones", "Bucles imbricats i patrons", "Nested loops and patterns"),
    description: L(
      "Tejemos figuras con caracteres: líneas, rectángulos, pirámides y mantas de cuadros con bucles anidados.",
      "Teixim figures amb caràcters: línies, rectangles, piràmides i mantes de quadres amb bucles imbricats.",
      "We knit shapes with characters: lines, rectangles, pyramids and checkered blankets with nested loops.",
    ),
    schedule: { days: [5], time: "11:00" },
    studentIds: ["s-aina", "s-julia", "s-nil", "s-laia"],
  },
  {
    id: "k-ini", centerId: "c-cabd", teacherId: "t-laura", color: "mint", language: "cpp",
    name: L("Iniciación a C++", "Iniciació a C++", "Introduction to C++"),
    concept: L("cin, cout y strings", "cin, cout i strings", "cin, cout and strings"),
    description: L(
      "Del primer cout a cifrar mensajes: variables, decisiones, textos y listas en C++.",
      "Del primer cout a xifrar missatges: variables, decisions, textos i llistes en C++.",
      "From the first cout to encrypting messages: variables, decisions, text and lists in C++.",
    ),
    schedule: { days: [6], time: "10:00" },
    studentIds: ["s-hugo", "s-lucia"],
  },
  {
    id: "k-mak", centerId: "c-fila", teacherId: "t-pau", color: "sand", language: "c",
    name: L("Depuración en C · CFGS DAM", "Depuració en C · CFGS DAM", "Debugging in C · Vocational DAM"),
    concept: L("Encontrar y arreglar errores", "Trobar i arreglar errors", "Finding and fixing bugs"),
    description: L(
      "Programas que casi funcionan: leemos los errores del compilador, hacemos trazas y arreglamos sin empezar de cero.",
      "Programes que gairebé funcionen: llegim els errors del compilador, fem traces i arreglem sense començar de zero.",
      "Programs that almost work: we read compiler errors, trace them and fix them without starting over.",
    ),
    schedule: { days: [5], time: "09:00" },
    studentIds: ["s-oriol"],
  },
  {
    id: "k-pc2", centerId: "c-teix", teacherId: "t-nuria", color: "mint", language: "c",
    name: L("Programación en C · 4º ESO B", "Programació en C · 4t ESO B", "C programming · Year 10 B"),
    concept: L("Salida, variables y entrada", "Sortida, variables i entrada", "Output, variables and input"),
    description: L(
      "Primeros programas en C con bloques: mostrar mensajes, guardar datos, leerlos y calcular. Seis desafíos de Fácil a Hacker.",
      "Primers programes en C amb blocs: mostrar missatges, desar dades, llegir-les i calcular. Sis desafiaments de Fàcil a Hacker.",
      "First C programs with blocks: print messages, store data, read it and compute. Six challenges from Easy to Hacker.",
    ),
    schedule: { days: [2, 4], time: "11:30" },
    studentIds: ["s-pol", "s-julia", "s-marc", "s-clara"],
  },
];

/** Assignments: graded challenges (same exercise ids as backend/content) with a due date. */
const A = (id, courseId, exerciseId, difficulty, dueInDays, title, concept, description) => ({ id, courseId, exerciseId, difficulty, dueInDays, title, concept, description, blocks: [] });

export const activities = [
  A("a-pc1-1", "k-pc1", "pc1-ovillos", 2, -2, L("Ovillos para todos", "Cabdells per a tothom", "Yarn for everyone"), L("División y resto", "Divisió i residu", "Division and remainder"),
    L("Reparte ovillos entre gatos con / y %.", "Reparteix cabdells entre gats amb / i %.", "Share yarn balls among cats with / and %.")),
  A("a-pc1-2", "k-pc1", "pc1-temperatura", 3, 3, L("El termómetro del taller", "El termòmetre del taller", "The workshop thermometer"), L("double y formato", "double i format", "double and formatting"),
    L("Convierte grados Celsius sin caer en la división entera.", "Converteix graus Celsius sense caure en la divisió entera.", "Convert Celsius without falling into integer division.")),
  A("a-pc1-3", "k-pc1", "pc1-cambio", 4, 8, L("El cambio de la mercería", "El canvi de la merceria", "Change at the haberdashery"), L("Arrays y bucles", "Arrays i bucles", "Arrays and loops"),
    L("Da el cambio con el mínimo de monedas usando un array.", "Dona el canvi amb el mínim de monedes fent servir un array.", "Give change with the fewest coins using an array.")),
  A("a-log2-1", "k-log2", "log2-semaforo", 2, 1, L("El semáforo gatuno", "El semàfor gatuní", "The kitty traffic light"), L("else if y ||", "else if i ||", "else if and ||"),
    L("Una respuesta para cada color, en mayúscula o minúscula.", "Una resposta per a cada color, en majúscula o minúscula.", "One answer per colour, upper or lower case.")),
  A("a-log2-2", "k-log2", "log2-adivina", 4, 6, L("Adivina el ovillo", "Endevina el cabdell", "Guess the yarn ball"), L("while y scanf", "while i scanf", "while and scanf"),
    L("Lee intentos hasta acertar o hasta que se acabe la entrada.", "Llegeix intents fins a encertar o fins que s'acabi l'entrada.", "Read guesses until correct or until input runs out.")),
  A("a-rob-1", "k-rob", "rob-bateria", 2, -1, L("Batería del robot", "Bateria del robot", "Robot battery"), L("else if", "else if", "else if"),
    L("Clasifica la batería y detecta lecturas imposibles.", "Classifica la bateria i detecta lectures impossibles.", "Classify the battery and detect impossible readings.")),
  A("a-rob-2", "k-rob", "rob-sensor", 3, 4, L("El sensor de distancia", "El sensor de distància", "The distance sensor"), L("vector", "vector", "vector"),
    L("Mínimo, máximo y media de las lecturas.", "Mínim, màxim i mitjana de les lectures.", "Min, max and average of the readings.")),
  A("a-art-1", "k-art", "art-escalera", 3, 2, L("Escalera de puntos", "Escala de punts", "Stitch staircase"), L("Bucles anidados", "Bucles imbricats", "Nested loops"),
    L("Cada fila con un asterisco más que la anterior.", "Cada fila amb un asterisc més que l'anterior.", "Each row has one more asterisk than the previous.")),
  A("a-art-2", "k-art", "art-piramide", 4, 7, L("La pirámide de ovillos", "La piràmide de cabdells", "The yarn pyramid"), L("Fórmulas por fila", "Fórmules per fila", "Per-row formulas"),
    L("Centra la pirámide con espacios calculados.", "Centra la piràmide amb espais calculats.", "Centre the pyramid with computed spaces.")),
  A("a-ini-1", "k-ini", "ini-merienda", 2, 3, L("La cuenta de la merienda", "El compte del berenar", "The snack bill"), L("double e if", "double i if", "double and if"),
    L("Total con dos decimales y descuento si supera 10 €.", "Total amb dos decimals i descompte si supera 10 €.", "Total with two decimals and a discount above €10.")),
  A("a-ini-2", "k-ini", "ini-vocales", 3, 9, L("Contador de vocales", "Comptador de vocals", "Vowel counter"), L("getline y char", "getline i char", "getline and char"),
    L("Cuenta vocales y consonantes de una línea.", "Compta vocals i consonants d'una línia.", "Count vowels and consonants in a line.")),
  A("a-mak-1", "k-mak", "mak-offbyone", 3, 2, L("Uno de menos", "Un de menys", "Off by one"), L("Límites y división", "Límits i divisió", "Limits and division"),
    L("Encuentra los dos errores de lógica del bucle.", "Troba els dos errors de lògica del bucle.", "Find the two logic bugs in the loop.")),
  A("a-mak-2", "k-mak", "mak-binaria", 6, 10, L("La búsqueda binaria rota", "La cerca binària trencada", "The broken binary search"), L("Depuración", "Depuració", "Debugging"),
    L("Tres errores en una búsqueda binaria: arréglalos sin cambiar el algoritmo.", "Tres errors en una cerca binària: arregla'ls sense canviar l'algorisme.", "Three bugs in a binary search: fix them without changing the algorithm.")),
];

/** Kept for compatibility: progress now comes from real submissions (Supabase). */
export const progress = [];

/* ── Course content: units and lessons ── */
const lesson = (id, type, minutes, title) => ({ id, type, minutes, title });

export const units = [
  {
    id: "u-pc1-1", courseId: "k-pc1",
    title: L("Unidad 1 · Tu primer programa", "Unitat 1 · El teu primer programa", "Unit 1 · Your first program"),
    lessons: [
      lesson("l-pc1-1", "reading", 8, L("Qué hace #include y por qué empieza todo en main", "Què fa #include i per què tot comença a main", "What #include does and why everything starts in main")),
      lesson("l-pc1-2", "example", 6, L("printf paso a paso: texto, \\n y comillas", "printf pas a pas: text, \\n i cometes", "printf step by step: text, \\n and quotes")),
      lesson("l-pc1-3", "video", 5, L("Leer los errores del compilador sin miedo", "Llegir els errors del compilador sense por", "Reading compiler errors without fear")),
    ],
  },
  {
    id: "u-pc1-2", courseId: "k-pc1",
    title: L("Unidad 2 · Variables y tipos", "Unitat 2 · Variables i tipus", "Unit 2 · Variables and types"),
    lessons: [
      lesson("l-pc1-4", "reading", 10, L("int, float, double y char: qué cabe en cada caja", "int, float, double i char: què hi cap a cada capsa", "int, float, double and char: what fits in each box")),
      lesson("l-pc1-5", "example", 7, L("La trampa de la división entera", "El parany de la divisió entera", "The integer-division trap")),
    ],
  },
  {
    id: "u-pc1-3", courseId: "k-pc1",
    title: L("Unidad 3 · Entrada y formato", "Unitat 3 · Entrada i format", "Unit 3 · Input and formatting"),
    lessons: [
      lesson("l-pc1-6", "video", 6, L("scanf y el famoso &", "scanf i el famós &", "scanf and the famous &")),
      lesson("l-pc1-7", "reading", 9, L("%d, %f, %lf, %.2f y %02d", "%d, %f, %lf, %.2f i %02d", "%d, %f, %lf, %.2f and %02d")),
    ],
  },
  {
    id: "u-log2-1", courseId: "k-log2",
    title: L("Unidad 1 · Verdadero o falso", "Unitat 1 · Cert o fals", "Unit 1 · True or false"),
    lessons: [
      lesson("l-log2-1", "reading", 8, L("Comparaciones: ==, !=, <, >", "Comparacions: ==, !=, <, >", "Comparisons: ==, !=, <, >")),
      lesson("l-log2-2", "example", 6, L("if, else if y else con el bloque +", "if, else if i else amb el bloc +", "if, else if and else with the + block")),
    ],
  },
  {
    id: "u-log2-2", courseId: "k-log2",
    title: L("Unidad 2 · Repetir con cabeza", "Unitat 2 · Repetir amb cap", "Unit 2 · Repeating wisely"),
    lessons: [
      lesson("l-log2-3", "video", 7, L("while, for y cómo evitar el bucle infinito", "while, for i com evitar el bucle infinit", "while, for and how to avoid infinite loops")),
      lesson("l-log2-4", "reading", 10, L("Funciones: dividir un problema en trozos", "Funcions: dividir un problema en trossos", "Functions: splitting a problem into pieces")),
    ],
  },
  {
    id: "u-rob-1", courseId: "k-rob",
    title: L("Unidad 1 · Hablar con el robot", "Unitat 1 · Parlar amb el robot", "Unit 1 · Talking to the robot"),
    lessons: [
      lesson("l-rob-1", "reading", 7, L("cin, cout y using namespace std", "cin, cout i using namespace std", "cin, cout and using namespace std")),
      lesson("l-rob-2", "example", 6, L("string: guardar órdenes y nombres", "string: desar ordres i noms", "string: storing commands and names")),
    ],
  },
  {
    id: "u-rob-2", courseId: "k-rob",
    title: L("Unidad 2 · Muchas lecturas", "Unitat 2 · Moltes lectures", "Unit 2 · Lots of readings"),
    lessons: [
      lesson("l-rob-3", "video", 8, L("vector, push_back y recorrer con for (x : v)", "vector, push_back i recórrer amb for (x : v)", "vector, push_back and for (x : v)")),
      lesson("l-rob-4", "reading", 9, L("sort, max y min de <algorithm>", "sort, max i min d'<algorithm>", "sort, max and min from <algorithm>")),
    ],
  },
  {
    id: "u-art-1", courseId: "k-art",
    title: L("Unidad 1 · Bucles que dibujan", "Unitat 1 · Bucles que dibuixen", "Unit 1 · Loops that draw"),
    lessons: [
      lesson("l-art-1", "reading", 8, L("Un for, una fila; dos for, una figura", "Un for, una fila; dos for, una figura", "One for, one row; two fors, one shape")),
      lesson("l-art-2", "example", 9, L("Encontrar la fórmula de cada fila", "Trobar la fórmula de cada fila", "Finding each row's formula")),
    ],
  },
  {
    id: "u-ini-1", courseId: "k-ini",
    title: L("Unidad 1 · Primeros pasos en C++", "Unitat 1 · Primers passos en C++", "Unit 1 · First steps in C++"),
    lessons: [
      lesson("l-ini-1", "reading", 8, L("Variables, cin y cout", "Variables, cin i cout", "Variables, cin and cout")),
      lesson("l-ini-2", "example", 7, L("getline y los caracteres de un texto", "getline i els caràcters d'un text", "getline and the characters of a text")),
    ],
  },
  {
    id: "u-mak-1", courseId: "k-mak",
    title: L("Unidad 1 · Detective de errores", "Unitat 1 · Detectiu d'errors", "Unit 1 · Bug detective"),
    lessons: [
      lesson("l-mak-1", "reading", 10, L("Errores de compilación, de ejecución y de lógica", "Errors de compilació, d'execució i de lògica", "Compile, runtime and logic errors")),
      lesson("l-mak-2", "example", 8, L("Hacer una traza con una tabla", "Fer una traça amb una taula", "Tracing with a table")),
    ],
  },
];

export const lessonsDone = [
  ...["l-pc1-1", "l-pc1-2", "l-pc1-3", "l-pc1-4"].map((lessonId) => ({ lessonId, userId: "s-aina" })),
  { lessonId: "l-log2-1", userId: "s-aina" },
  { lessonId: "l-rob-1", userId: "s-aina" },
];

/** Practice challenges come from the server catalogue (GET /api/courses/:id/exercises). */
export const practice = [];

/* ── Exam practice (self-check quizzes with code to read) ── */
const q = (id, prompt, options, answer, explanation, code = null) => ({ id, prompt, options, answer, explanation, code });
const same = (text) => L(text, text, text);

export const exams = [
  {
    id: "e-pc1", courseId: "k-pc1", minutes: 10,
    title: L("Simulacro · Variables, entrada y salida", "Simulacre · Variables, entrada i sortida", "Mock exam · Variables, input and output"),
    description: L("4 preguntas de lectura de código antes del examen.", "4 preguntes de lectura de codi abans de l'examen.", "4 code-reading questions before the exam."),
    questions: [
      q("q1", L("¿Qué muestra este programa?", "Què mostra aquest programa?", "What does this program print?"),
        [same("3.5"), same("3.0"), same("3"), same("Error")], 2,
        L("7 y 2 son int: 7 / 2 da 3 y se muestra con %d.", "7 i 2 són int: 7 / 2 dona 3 i es mostra amb %d.", "7 and 2 are ints: 7 / 2 is 3 and it's printed with %d."),
        'int a = 7, b = 2;\nprintf("%d\\n", a / b);'),
      q("q2", L("¿Qué falta en esta línea?", "Què falta en aquesta línia?", "What's missing in this line?"),
        [L("Un ; al final", "Un ; al final", "A ; at the end"), L("El & delante de edad", "El & davant d'edat", "The & before edad"), L("Comillas simples", "Cometes simples", "Single quotes"), L("Nada", "Res", "Nothing")], 1,
        L("scanf necesita la dirección de la variable: &edad.", "scanf necessita l'adreça de la variable: &edad.", "scanf needs the variable's address: &edad."),
        'int edad;\nscanf("%d", edad);'),
      q("q3", L("¿Qué formato muestra 2,50 como «2.50»?", "Quin format mostra 2,50 com a «2.50»?", "Which format prints 2.5 as «2.50»?"),
        [same("%d"), same("%.2f"), same("%2d"), same("%f2")], 1,
        L("%.2f muestra un decimal con exactamente dos cifras.", "%.2f mostra un decimal amb exactament dues xifres.", "%.2f prints a decimal with exactly two digits."), null),
      q("q4", L("¿Cuánto vale r?", "Quant val r?", "What is r?"),
        [same("2"), same("3"), same("0"), same("17")], 0,
        L("17 % 5 es el resto de 17 entre 5: 17 = 3·5 + 2.", "17 % 5 és el residu de 17 entre 5: 17 = 3·5 + 2.", "17 % 5 is the remainder of 17 / 5: 17 = 3·5 + 2."),
        "int r = 17 % 5;"),
    ],
  },
  {
    id: "e-log2", courseId: "k-log2", minutes: 8,
    title: L("Simulacro · Condiciones y bucles", "Simulacre · Condicions i bucles", "Mock exam · Conditions and loops"),
    description: L("3 preguntas sobre if y while.", "3 preguntes sobre if i while.", "3 questions about if and while."),
    questions: [
      q("q1", L("Con x = 5, ¿qué se muestra?", "Amb x = 5, què es mostra?", "With x = 5, what is printed?"),
        [same("A"), same("B"), same("C"), L("A y B", "A i B", "A and B")], 1,
        L("5 > 10 es falso; 5 > 3 es verdadero, así que entra en el else if y no mira el resto.", "5 > 10 és fals; 5 > 3 és cert, així que entra a l'else if i no mira la resta.", "5 > 10 is false; 5 > 3 is true, so the else if runs and the rest is skipped."),
        'if (x > 10) {\n    printf("A");\n} else if (x > 3) {\n    printf("B");\n} else {\n    printf("C");\n}'),
      q("q2", L("¿Cuántas veces se muestra «hola»?", "Quantes vegades es mostra «hola»?", "How many times is «hola» printed?"),
        [same("3"), same("4"), same("5"), L("Infinitas", "Infinites", "Infinite")], 3,
        L("i nunca cambia dentro del bucle: la condición siempre es verdadera. ¡Bucle infinito!", "i no canvia mai dins del bucle: la condició sempre és certa. Bucle infinit!", "i never changes inside the loop: the condition stays true. Infinite loop!"),
        'int i = 0;\nwhile (i < 4) {\n    printf("hola\\n");\n}'),
      q("q3", L("¿Qué significa if (x = 0)?", "Què significa if (x = 0)?", "What does if (x = 0) mean?"),
        [L("Compara x con 0", "Compara x amb 0", "Compares x with 0"), L("Asigna 0 a x (y la condición es falsa)", "Assigna 0 a x (i la condició és falsa)", "Assigns 0 to x (and the condition is false)"), L("Da error siempre", "Dona error sempre", "Always an error"), L("Nada", "Res", "Nothing")], 1,
        L("Un solo = asigna. Para comparar hace falta ==.", "Un sol = assigna. Per comparar cal ==.", "A single = assigns. Comparing needs ==."), null),
    ],
  },
  {
    id: "e-rob", courseId: "k-rob", minutes: 6,
    title: L("Simulacro · Vectores en C++", "Simulacre · Vectors en C++", "Mock exam · Vectors in C++"),
    description: L("3 preguntas sobre vector y algoritmos.", "3 preguntes sobre vector i algorismes.", "3 questions about vector and algorithms."),
    questions: [
      q("q1", L("¿Qué muestra?", "Què mostra?", "What does it print?"),
        [same("2"), same("3"), same("4"), same("0")], 1,
        L("Empieza vacío y se añaden 3 elementos con push_back.", "Comença buit i s'hi afegeixen 3 elements amb push_back.", "It starts empty and 3 elements are added with push_back."),
        "vector<int> v;\nv.push_back(4);\nv.push_back(1);\nv.push_back(9);\ncout << v.size() << endl;"),
      q("q2", L("Después de sort, ¿cuánto vale v[0]?", "Després de sort, quant val v[0]?", "After sort, what is v[0]?"),
        [same("4"), same("1"), same("9"), same("0")], 1,
        L("sort ordena de menor a mayor: {1, 4, 9}.", "sort ordena de menor a major: {1, 4, 9}.", "sort orders ascending: {1, 4, 9}."),
        "vector<int> v = {4, 1, 9};\nsort(v.begin(), v.end());"),
      q("q3", L("¿Qué librería hace falta para sort?", "Quina biblioteca cal per a sort?", "Which library does sort need?"),
        [same("<iostream>"), same("<vector>"), same("<algorithm>"), same("<cmath>")], 2,
        L("sort, reverse, max y min están en <algorithm>.", "sort, reverse, max i min són a <algorithm>.", "sort, reverse, max and min live in <algorithm>."), null),
    ],
  },
  {
    id: "e-art", courseId: "k-art", minutes: 6,
    title: L("Simulacro · Bucles anidados", "Simulacre · Bucles imbricats", "Mock exam · Nested loops"),
    description: L("2 preguntas para contar asteriscos.", "2 preguntes per comptar asteriscs.", "2 questions to count asterisks."),
    questions: [
      q("q1", L("¿Cuántos * se muestran?", "Quants * es mostren?", "How many * are printed?"),
        [same("7"), same("10"), same("12"), same("4")], 2,
        L("El for interno (4 vueltas) se repite en cada vuelta del externo (3): 3 × 4 = 12.", "El for intern (4 voltes) es repeteix a cada volta de l'extern (3): 3 × 4 = 12.", "The inner for (4 rounds) repeats on every outer round (3): 3 × 4 = 12."),
        'for (int i = 0; i < 3; i++) {\n    for (int j = 0; j < 4; j++) {\n        printf("*");\n    }\n}'),
      q("q2", L("¿Cuántos * tiene la fila i = 3?", "Quants * té la fila i = 3?", "How many * does row i = 3 have?"),
        [same("3"), same("5"), same("6"), same("2")], 1,
        L("2·i − 1 = 2·3 − 1 = 5.", "2·i − 1 = 2·3 − 1 = 5.", "2·i − 1 = 2·3 − 1 = 5."),
        'for (int a = 0; a < 2 * i - 1; a++) {\n    printf("*");\n}'),
    ],
  },
  {
    id: "e-ini", courseId: "k-ini", minutes: 6,
    title: L("Simulacro · Textos en C++", "Simulacre · Textos en C++", "Mock exam · Text in C++"),
    description: L("2 preguntas sobre string y getline.", "2 preguntes sobre string i getline.", "2 questions about string and getline."),
    questions: [
      q("q1", L("Si escribes «Ana Puig», ¿qué guarda nombre?", "Si escrius «Ana Puig», què desa nombre?", "If you type «Ana Puig», what does nombre store?"),
        [same("Ana Puig"), same("Ana"), same("Puig"), L("Nada", "Res", "Nothing")], 1,
        L("cin >> lee hasta el primer espacio. Para la línea entera, getline.", "cin >> llegeix fins al primer espai. Per a la línia sencera, getline.", "cin >> reads up to the first space. For the whole line, getline."),
        "string nombre;\ncin >> nombre;"),
      q("q2", L("¿Qué muestra?", "Què mostra?", "What does it print?"),
        [same("4"), same("5"), same("3"), same("Hola")], 0,
        L("length() cuenta los caracteres: H-o-l-a.", "length() compta els caràcters: H-o-l-a.", "length() counts characters: H-o-l-a."),
        'string s = "Hola";\ncout << s.length() << endl;'),
    ],
  },
  {
    id: "e-mak", courseId: "k-mak", minutes: 8,
    title: L("Simulacro · Encuentra el error", "Simulacre · Troba l'error", "Mock exam · Spot the bug"),
    description: L("3 programas con un error cada uno.", "3 programes amb un error cadascun.", "3 programs with one bug each."),
    questions: [
      q("q1", L("¿Qué error hay?", "Quin error hi ha?", "What's the bug?"),
        [L("Falta un ;", "Falta un ;", "A missing ;"), L("La posición 5 no existe", "La posició 5 no existeix", "Position 5 doesn't exist"), L("Falta un #include", "Falta un #include", "A missing #include"), L("Ninguno", "Cap", "None")], 1,
        L("Un array de 5 va de v[0] a v[4]: con i <= 5 se sale.", "Un array de 5 va de v[0] a v[4]: amb i <= 5 se'n surt.", "An array of 5 goes from v[0] to v[4]: i <= 5 goes outside."),
        "int v[5] = {1, 2, 3, 4, 5};\nfor (int i = 0; i <= 5; i++) {\n    suma += v[i];\n}"),
      q("q2", L("¿Por qué falla con números grandes?", "Per què falla amb nombres grans?", "Why does it fail with big numbers?"),
        [L("int se desborda", "int es desborda", "int overflows"), L("Falta return", "Falta return", "Missing return"), L("printf está mal", "printf està malament", "printf is wrong"), L("No falla", "No falla", "It doesn't")], 0,
        L("Un int llega a unos 2 100 millones. Para más, long long.", "Un int arriba a uns 2.100 milions. Per a més, long long.", "An int reaches about 2.1 billion. For more, long long."),
        "int f = 1;\nfor (int i = 2; i <= 20; i++) {\n    f = f * i;\n}"),
      q("q3", L("¿Qué avisa el compilador?", "Què avisa el compilador?", "What does the compiler warn about?"),
        [L("printf sin #include <stdio.h>", "printf sense #include <stdio.h>", "printf without #include <stdio.h>"), L("Falta main", "Falta main", "Missing main"), L("x sin declarar", "x sense declarar", "Undeclared x"), L("Nada", "Res", "Nothing")], 0,
        L("printf vive en stdio.h: sin el #include, el compilador no la conoce.", "printf viu a stdio.h: sense el #include, el compilador no la coneix.", "printf lives in stdio.h: without the #include the compiler doesn't know it."),
        'int main() {\n    int x = 3;\n    printf("%d\\n", x);\n    return 0;\n}'),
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
      "Aquí podéis preguntar dudas y ayudaros entre vosotros. Recordad: dad pistas, no soluciones. Si pegáis código, que sea solo el trozo que falla.",
      "Aquí podeu preguntar dubtes i ajudar-vos entre vosaltres. Recordeu: doneu pistes, no solucions. Si enganxeu codi, que sigui només el tros que falla.",
      "Ask questions and help each other here. Remember: give hints, not solutions. If you paste code, only the part that fails.",
    ),
    replies: [{ authorId: "s-laia", daysAgo: 5, body: L("¡Gracias, profe!", "Gràcies, profe!", "Thanks, Miss!") }],
  },
  {
    id: "t-pc1-2", courseId: "k-pc1", authorId: "s-julia", daysAgo: 2, pinned: false,
    title: L("El termómetro siempre me da números redondos", "El termòmetre sempre em dona números rodons", "My thermometer always gives round numbers"),
    body: L(
      "Pongo 36.6 y me sale 96.0 en vez de 97.9. ¿Qué pasa?",
      "Poso 36.6 i em surt 96.0 en lloc de 97.9. Què passa?",
      "I enter 36.6 and get 96.0 instead of 97.9. What's going on?",
    ),
    replies: [
      { authorId: "s-nil", daysAgo: 2, body: L("Mira qué da 9 / 5 cuando los dos números son enteros 😉", "Mira què dona 9 / 5 quan tots dos números són enters 😉", "Check what 9 / 5 gives when both numbers are integers 😉") },
      { authorId: "t-marta", daysAgo: 1, body: L("¡Buena pista, Nil! Júlia, MichiCode te lo explica si seleccionas el bloque de la división.", "Bona pista, Nil! Júlia, el MichiCode t'ho explica si selecciones el bloc de la divisió.", "Great hint, Nil! Júlia, MichiCode explains it if you select the division block.") },
    ],
  },
  {
    id: "t-log2-1", courseId: "k-log2", authorId: "s-aina", daysAgo: 1, pinned: false,
    title: L("¿Por qué mi while no termina?", "Per què el meu while no acaba?", "Why doesn't my while end?"),
    body: L("El programa se queda pensando y MichiCode sale con el ovillo enredado.", "El programa es queda pensant i el MichiCode surt amb el cabdell embolicat.", "The program keeps thinking and MichiCode shows up tangled in yarn."),
    replies: [{ authorId: "t-jordi", daysAgo: 0, body: L("Pregúntate: ¿qué variable de la condición cambia dentro del bucle?", "Pregunta't: quina variable de la condició canvia dins del bucle?", "Ask yourself: which variable in the condition changes inside the loop?") }],
  },
  {
    id: "t-rob-1", courseId: "k-rob", authorId: "s-eric", daysAgo: 3, pinned: false,
    title: L("cout no compila", "cout no compila", "cout doesn't compile"),
    body: L("Me dice que cout está en el espacio std.", "Em diu que cout és a l'espai std.", "It says cout lives in namespace std."),
    replies: [{ authorId: "s-laia", daysAgo: 2, body: L("Arrastra el bloque «using namespace std;» de Librerías debajo de los #include.", "Arrossega el bloc «using namespace std;» de Llibreries sota els #include.", "Drag the «using namespace std;» block from Libraries below the #includes.") }],
  },
  {
    id: "t-art-1", courseId: "k-art", authorId: "t-jordi", daysAgo: 4, pinned: true,
    title: L("Comparte tu figura", "Comparteix la teva figura", "Share your shape"),
    body: L("Cuando la tengáis, contad qué fórmula usasteis para cada fila (sin pegar el programa entero).", "Quan la tingueu, expliqueu quina fórmula vau fer servir per a cada fila (sense enganxar el programa sencer).", "Once you have it, tell us which formula you used for each row (without pasting the whole program)."),
    replies: [{ authorId: "s-julia", daysAgo: 2, body: L("Para la pirámide: n − i espacios y 2·i − 1 asteriscos.", "Per a la piràmide: n − i espais i 2·i − 1 asteriscs.", "For the pyramid: n − i spaces and 2·i − 1 asterisks.") }],
  },
];

/* ── Projects (free creations, editable in the block editor) ── */
const C_START = "#include <stdio.h>\n\nint main() {\n    \n    return 0;\n}\n";
export const projects = [
  { id: "pr-1", courseId: "k-pc1", ownerId: "s-aina", color: "sky", updatedDaysAgo: 1, title: L("Calculadora de propinas", "Calculadora de propines", "Tip calculator"), description: L("Lee la cuenta y el porcentaje y reparte entre amigos.", "Llegeix el compte i el percentatge i reparteix entre amics.", "Reads the bill and the percentage and splits it among friends."),
    code: '#include <stdio.h>\n\nint main() {\n    double cuenta, propina;\n    int personas;\n    scanf("%lf %lf %d", &cuenta, &propina, &personas);\n    double total = cuenta * (1 + propina / 100);\n    printf("Cada uno paga %.2f\\n", total / personas);\n    return 0;\n}\n' },
  { id: "pr-2", courseId: "k-pc1", ownerId: "s-aina", color: "mint", updatedDaysAgo: 4, title: L("Conversor de unidades", "Conversor d'unitats", "Unit converter"), description: L("Centímetros a pulgadas y al revés.", "Centímetres a polzades i al revés.", "Centimetres to inches and back."), code: C_START },
  { id: "pr-3", courseId: "k-pc1", ownerId: "s-nil", color: "peach", updatedDaysAgo: 2, title: L("Tabla de cuadrados", "Taula de quadrats", "Table of squares"), description: L("Del 1 al 10 con su cuadrado y su cubo.", "De l'1 al 10 amb el quadrat i el cub.", "1 to 10 with their square and cube."), code: C_START },
  { id: "pr-4", courseId: "k-pc1", ownerId: "s-julia", color: "sand", updatedDaysAgo: 3, title: L("Mi horario", "El meu horari", "My timetable"), description: L("Muestra el horario de la semana con printf alineado.", "Mostra l'horari de la setmana amb printf alineat.", "Prints the weekly timetable with aligned printf."), code: C_START },
  { id: "pr-5", courseId: "k-pc1", ownerId: "t-marta", color: "teal", updatedDaysAgo: 7, title: L("Ejemplo: media de tres notas", "Exemple: mitjana de tres notes", "Example: average of three grades"), description: L("Proyecto de ejemplo de la profesora.", "Projecte d'exemple de la professora.", "The teacher's example project."),
    code: '#include <stdio.h>\n\nint main() {\n    double a, b, c;\n    scanf("%lf %lf %lf", &a, &b, &c);\n    printf("Media: %.2f\\n", (a + b + c) / 3);\n    return 0;\n}\n' },
  { id: "pr-6", courseId: "k-log2", ownerId: "s-aina", color: "green", updatedDaysAgo: 5, title: L("El gato meteorólogo", "El gat meteoròleg", "The weather cat"), description: L("Según la temperatura, dice qué ponerse.", "Segons la temperatura, diu què posar-se.", "Says what to wear depending on the temperature."), code: C_START },
  { id: "pr-7", courseId: "k-rob", ownerId: "s-laia", color: "sky", updatedDaysAgo: 1, title: L("Patrulla del robot", "Patrulla del robot", "Robot patrol"), description: L("El robot recorre un cuadrado y cuenta sus pasos.", "El robot recorre un quadrat i compta els passos.", "The robot walks a square and counts its steps."),
    code: "#include <iostream>\nusing namespace std;\n\nint main() {\n    int pasos = 0;\n    for (int lado = 0; lado < 4; lado++) {\n        pasos += 5;\n    }\n    cout << \"Pasos: \" << pasos << endl;\n    return 0;\n}\n" },
  { id: "pr-8", courseId: "k-art", ownerId: "s-aina", color: "peach", updatedDaysAgo: 2, title: L("Flor de asteriscos", "Flor d'asteriscs", "Asterisk flower"), description: L("Pétalos que crecen fila a fila.", "Pètals que creixen fila a fila.", "Petals that grow row by row."), code: C_START },
];

// ── More classes (shared by several students and teachers) and content for every class ──

courses.push(
  {
    id: "k-txt", centerId: "c-teix", teacherId: "t-nuria", color: "peach", language: "c",
    name: L("Texto y cadenas en C", "Text i cadenes en C", "Text and strings in C"),
    concept: L("Cadenas, caracteres y cifrados", "Cadenes, caràcters i xifratges", "Strings, characters and ciphers"),
    description: L(
      "Trabajamos con palabras: longitud, vocales, mayúsculas, palíndromos y hasta un cifrado César.",
      "Treballem amb paraules: longitud, vocals, majúscules, palíndroms i fins i tot un xifratge Cèsar.",
      "We work with words: length, vowels, upper case, palindromes and even a Caesar cipher.",
    ),
    schedule: { days: [1, 3], time: "12:30" },
    studentIds: ["s-pol", "s-aina", "s-julia", "s-marc", "s-clara"],
  },
  {
    id: "k-arr", centerId: "c-teix", teacherId: "t-marta", color: "sky", language: "c",
    name: L("Arrays y estadística en C", "Arrays i estadística en C", "Arrays and statistics in C"),
    concept: L("Listas de datos y estadística", "Llistes de dades i estadística", "Data lists and statistics"),
    description: L(
      "Guardamos muchos datos en arrays y calculamos sumas, máximos, medias, ordenamos a mano y buscamos la moda.",
      "Desem moltes dades en arrays i calculem sumes, màxims, mitjanes, ordenem a mà i busquem la moda.",
      "We store many values in arrays and compute sums, maximums, means, sort by hand and find the mode.",
    ),
    schedule: { days: [2, 5], time: "09:00" },
    studentIds: ["s-nil", "s-eric", "s-pol", "s-clara", "s-julia"],
  },
  {
    id: "k-fun", centerId: "c-teix", teacherId: "t-jordi", color: "green", language: "cpp",
    name: L("Funciones y recursividad en C++", "Funcions i recursivitat en C++", "Functions and recursion in C++"),
    concept: L("Divide y vencerás", "Divideix i venceràs", "Divide and conquer"),
    description: L(
      "Escribimos nuestras propias funciones y descubrimos la recursividad: factorial, Fibonacci y las torres de Hanói.",
      "Escrivim les nostres pròpies funcions i descobrim la recursivitat: factorial, Fibonacci i les torres de Hanoi.",
      "We write our own functions and discover recursion: factorial, Fibonacci and the towers of Hanoi.",
    ),
    schedule: { days: [3, 4], time: "16:00" },
    studentIds: ["s-aina", "s-nil", "s-eric", "s-marc", "s-pol"],
  },
);

activities.push(
  A("a-pc2-1", "k-pc2", "pc2-ovillos", 2, 2, L("Ovillos para todos", "Cabdells per a tothom", "Yarn for everyone"), L("División y resto", "Divisió i residu", "Division and remainder"),
    L("Reparte ovillos entre gatos con / y %.", "Reparteix cabdells entre gats amb / i %.", "Share yarn balls among cats with / and %.")),
  A("a-pc2-2", "k-pc2", "pc2-temperatura", 3, 6, L("El termómetro del taller", "El termòmetre del taller", "The workshop thermometer"), L("double y formato", "double i format", "double and formatting"),
    L("Convierte grados sin caer en la división entera.", "Converteix graus sense caure en la divisió entera.", "Convert degrees without falling into integer division.")),
  A("a-txt-1", "k-txt", "txt-vocales", 3, 3, L("Cazador de vocales", "Caçador de vocals", "Vowel hunter"), L("Recorrer un texto", "Recórrer un text", "Walking a text"),
    L("Cuenta las vocales de una palabra con un bucle.", "Compta les vocals d'una paraula amb un bucle.", "Count the vowels of a word with a loop.")),
  A("a-txt-2", "k-txt", "txt-palindromo", 5, 9, L("Reconocer palíndromos", "Reconèixer palíndroms", "Spot palindromes"), L("Dos índices", "Dos índexs", "Two indices"),
    L("Compara la palabra con ella misma al revés.", "Compara la paraula amb ella mateixa al revés.", "Compare the word with itself backwards.")),
  A("a-arr-1", "k-arr", "arr-media", 3, 4, L("Notas de la clase", "Notes de la classe", "Class grades"), L("Media y recorridos", "Mitjana i recorreguts", "Mean and passes"),
    L("Media con dos decimales y cuántos la superan.", "Mitjana amb dos decimals i quants la superen.", "Mean with two decimals and how many beat it.")),
  A("a-arr-2", "k-arr", "arr-ordenar", 5, 10, L("Ordenar a mano", "Ordenar a mà", "Sorting by hand"), L("Burbuja", "Bombolla", "Bubble sort"),
    L("Ordena sin sort(): compara vecinos e intercámbialos.", "Ordena sense sort(): compara veïns i intercanvia'ls.", "Sort without sort(): compare neighbours and swap them.")),
  A("a-fun-1", "k-fun", "fun-primo", 3, 5, L("¿Es primo?", "És primer?", "Is it prime?"), L("Funciones bool", "Funcions bool", "bool functions"),
    L("Una función que responde true o false.", "Una funció que respon true o false.", "A function that answers true or false.")),
  A("a-fun-2", "k-fun", "fun-hanoi", 6, 12, L("Torres de Hanói", "Torres de Hanoi", "Towers of Hanoi"), L("Recursividad", "Recursivitat", "Recursion"),
    L("El reto final: tres llamadas y todo encaja.", "El repte final: tres crides i tot encaixa.", "The final challenge: three calls and it all fits.")),
);

units.push(
  { id: "u-pc2-1", courseId: "k-pc2", title: L("Unidad 1 · Primeros programas", "Unitat 1 · Primers programes", "Unit 1 · First programs"), lessons: [
    lesson("l-pc2-1", "reading", 8, L("main, printf y el punto y coma", "main, printf i el punt i coma", "main, printf and the semicolon")),
    lesson("l-pc2-2", "video", 6, L("Bloques y código: dos caras de lo mismo", "Blocs i codi: dues cares del mateix", "Blocks and code: two sides of the same thing")),
  ] },
  { id: "u-pc2-2", courseId: "k-pc2", title: L("Unidad 2 · Datos y operaciones", "Unitat 2 · Dades i operacions", "Unit 2 · Data and operations"), lessons: [
    lesson("l-pc2-3", "example", 7, L("División entera y resto con ovillos", "Divisió entera i residu amb cabdells", "Integer division and remainder with yarn")),
    lesson("l-pc2-4", "reading", 9, L("scanf, & y los formatos %d / %lf", "scanf, & i els formats %d / %lf", "scanf, & and the %d / %lf formats")),
  ] },
  { id: "u-txt-1", courseId: "k-txt", title: L("Unidad 1 · Las palabras son arrays", "Unitat 1 · Les paraules són arrays", "Unit 1 · Words are arrays"), lessons: [
    lesson("l-txt-1", "reading", 9, L("char, arrays de char y el carácter '\\0'", "char, arrays de char i el caràcter '\\0'", "char, char arrays and the '\\0' character")),
    lesson("l-txt-2", "example", 7, L("strlen, strcpy y strcmp", "strlen, strcpy i strcmp", "strlen, strcpy and strcmp")),
  ] },
  { id: "u-txt-2", courseId: "k-txt", title: L("Unidad 2 · Letra a letra", "Unitat 2 · Lletra a lletra", "Unit 2 · Letter by letter"), lessons: [
    lesson("l-txt-3", "video", 6, L("isalpha, isdigit, toupper y tolower", "isalpha, isdigit, toupper i tolower", "isalpha, isdigit, toupper and tolower")),
    lesson("l-txt-4", "reading", 8, L("Las letras también son números (código ASCII)", "Les lletres també són números (codi ASCII)", "Letters are numbers too (ASCII)")),
  ] },
  { id: "u-arr-1", courseId: "k-arr", title: L("Unidad 1 · Muchas cajas en fila", "Unitat 1 · Moltes capses en fila", "Unit 1 · Many boxes in a row"), lessons: [
    lesson("l-arr-1", "reading", 8, L("Declarar, leer y recorrer un array", "Declarar, llegir i recórrer un array", "Declare, read and walk an array")),
    lesson("l-arr-2", "example", 6, L("Por qué v[n] se sale del array", "Per què v[n] surt de l'array", "Why v[n] is out of bounds")),
  ] },
  { id: "u-arr-2", courseId: "k-arr", title: L("Unidad 2 · Estadística con código", "Unitat 2 · Estadística amb codi", "Unit 2 · Statistics with code"), lessons: [
    lesson("l-arr-3", "video", 7, L("Máximo, mínimo y media", "Màxim, mínim i mitjana", "Maximum, minimum and mean")),
    lesson("l-arr-4", "reading", 10, L("Ordenar con la burbuja, paso a paso", "Ordenar amb la bombolla, pas a pas", "Bubble sort, step by step")),
  ] },
  { id: "u-fun-1", courseId: "k-fun", title: L("Unidad 1 · Tus propias funciones", "Unitat 1 · Les teves pròpies funcions", "Unit 1 · Your own functions"), lessons: [
    lesson("l-fun-1", "reading", 8, L("Parámetros, return y void", "Paràmetres, return i void", "Parameters, return and void")),
    lesson("l-fun-2", "example", 6, L("Funciones bool: preguntas de sí o no", "Funcions bool: preguntes de sí o no", "bool functions: yes-or-no questions")),
  ] },
  { id: "u-fun-2", courseId: "k-fun", title: L("Unidad 2 · Recursividad", "Unitat 2 · Recursivitat", "Unit 2 · Recursion"), lessons: [
    lesson("l-fun-3", "video", 8, L("Caso base y caso recursivo", "Cas base i cas recursiu", "Base case and recursive case")),
    lesson("l-fun-4", "reading", 10, L("Las torres de Hanói explicadas con ovillos", "Les torres de Hanoi explicades amb cabdells", "The towers of Hanoi explained with yarn")),
  ] },
);

exams.push(
  { id: "e-pc2", courseId: "k-pc2", minutes: 8,
    title: L("Simulacro · Primeros programas", "Simulacre · Primers programes", "Mock exam · First programs"),
    description: L("3 preguntas para repasar.", "3 preguntes per repassar.", "3 questions to review."),
    questions: [
      q("q1", L("¿Qué muestra?", "Què mostra?", "What does it print?"), [same("2"), same("2.5"), same("3"), same("Error")], 0,
        L("10 / 4 entre enteros da 2.", "10 / 4 entre enters dona 2.", "10 / 4 between ints is 2."), 'printf("%d\\n", 10 / 4);'),
      q("q2", L("¿Qué falta?", "Què falta?", "What's missing?"), [L("Un ;", "Un ;", "A ;"), L("Unas llaves", "Unes claus", "Braces"), L("Nada", "Res", "Nothing"), same("&")], 0,
        L("Cada instrucción de C termina en punto y coma.", "Cada instrucció de C acaba en punt i coma.", "Every C instruction ends with a semicolon."), 'printf("Hola\\n")'),
      q("q3", L("¿Cuánto vale 17 % 5?", "Quant val 17 % 5?", "What is 17 % 5?"), [same("3"), same("2"), same("3.4"), same("0")], 1,
        L("Es el resto: 17 = 3·5 + 2.", "És el residu: 17 = 3·5 + 2.", "It's the remainder: 17 = 3·5 + 2."), null),
    ] },
  { id: "e-txt", courseId: "k-txt", minutes: 8,
    title: L("Simulacro · Cadenas", "Simulacre · Cadenes", "Mock exam · Strings"),
    description: L("3 preguntas sobre texto en C.", "3 preguntes sobre text en C.", "3 questions about text in C."),
    questions: [
      q("q1", L("¿Cuánto vale strlen(\"gato\")?", "Quant val strlen(\"gato\")?", "What is strlen(\"gato\")?"), [same("3"), same("4"), same("5"), same("0")], 1,
        L("Cuenta las letras, sin el '\\0' final.", "Compta les lletres, sense el '\\0' final.", "It counts the letters, not the final '\\0'."), null),
      q("q2", L("¿Por qué scanf(\"%s\", nombre) no lleva &?", "Per què scanf(\"%s\", nombre) no porta &?", "Why doesn't scanf(\"%s\", nombre) need &?"),
        [L("Es un error", "És un error", "It's a mistake"), L("El nombre del array ya es una dirección", "El nom de l'array ja és una adreça", "The array name already is an address"), L("Porque es char", "Perquè és char", "Because it's char"), L("Porque es corto", "Perquè és curt", "Because it's short")], 1,
        L("Un array «se convierte» en la dirección de su primer elemento.", "Un array «es converteix» en l'adreça del primer element.", "An array «decays» into the address of its first element."), null),
      q("q3", L("¿Qué devuelve toupper('a')?", "Què retorna toupper('a')?", "What does toupper('a') return?"), [same("'a'"), same("'A'"), same("1"), same("0")], 1,
        L("Convierte la letra a mayúscula.", "Converteix la lletra a majúscula.", "It turns the letter into upper case."), null),
    ] },
  { id: "e-arr", courseId: "k-arr", minutes: 8,
    title: L("Simulacro · Arrays", "Simulacre · Arrays", "Mock exam · Arrays"),
    description: L("3 preguntas sobre arrays.", "3 preguntes sobre arrays.", "3 questions about arrays."),
    questions: [
      q("q1", L("En int v[5], ¿cuál es la última posición?", "A int v[5], quina és l'última posició?", "In int v[5], which is the last position?"), [same("v[5]"), same("v[4]"), same("v[6]"), same("v[0]")], 1,
        L("Se empieza a contar en 0: v[0] … v[4].", "Es comença a comptar a 0: v[0] … v[4].", "Counting starts at 0: v[0] … v[4]."), null),
      q("q2", L("¿Qué muestra?", "Què mostra?", "What does it print?"), [same("6"), same("3"), same("1"), same("Error")], 0,
        L("Suma 1 + 2 + 3.", "Suma 1 + 2 + 3.", "It adds 1 + 2 + 3."), 'int v[3] = {1, 2, 3};\nint s = 0;\nfor (int i = 0; i < 3; i++) {\n    s += v[i];\n}\nprintf("%d", s);'),
      q("q3", L("¿Para qué sirve la variable aux al intercambiar?", "Per a què serveix la variable aux en intercanviar?", "What is aux for when swapping?"),
        [L("Para no perder un valor", "Per no perdre un valor", "Not to lose a value"), L("Para ordenar", "Per ordenar", "To sort"), L("No hace falta", "No cal", "It's not needed"), L("Para sumar", "Per sumar", "To add")], 0,
        L("Si haces a = b; b = a; los dos acaban valiendo b.", "Si fas a = b; b = a; tots dos acaben valent b.", "With a = b; b = a; both end up as b."), null),
    ] },
  { id: "e-fun", courseId: "k-fun", minutes: 10,
    title: L("Simulacro · Funciones y recursividad", "Simulacre · Funcions i recursivitat", "Mock exam · Functions and recursion"),
    description: L("3 preguntas para pensar como una función.", "3 preguntes per pensar com una funció.", "3 questions to think like a function."),
    questions: [
      q("q1", L("¿Qué devuelve f(3)?", "Què retorna f(3)?", "What does f(3) return?"), [same("3"), same("6"), same("9"), same("1")], 1,
        L("f(3) = 3 + f(2) = 3 + 2 + f(1) = 3 + 2 + 1.", "f(3) = 3 + f(2) = 3 + 2 + f(1) = 3 + 2 + 1.", "f(3) = 3 + f(2) = 3 + 2 + f(1) = 3 + 2 + 1."), "int f(int n) {\n    if (n == 1) return 1;\n    return n + f(n - 1);\n}"),
      q("q2", L("¿Qué le falta a una recursión infinita?", "Què li falta a una recursió infinita?", "What does an infinite recursion lack?"), [L("Un caso base", "Un cas base", "A base case"), L("Un return", "Un return", "A return"), L("Parámetros", "Paràmetres", "Parameters"), L("Un bucle", "Un bucle", "A loop")], 0,
        L("Sin caso base, la función se llama a sí misma sin parar.", "Sense cas base, la funció es crida a si mateixa sense parar.", "Without a base case the function calls itself forever."), null),
      q("q3", L("¿Qué tipo devuelve una función que no devuelve nada?", "Quin tipus retorna una funció que no retorna res?", "What type does a function that returns nothing have?"), [same("int"), same("void"), same("bool"), same("null")], 1,
        L("void significa «no devuelve nada».", "void vol dir «no retorna res».", "void means «returns nothing»."), null),
    ] },
);

threads.push(
  { id: "t-pc2-1", courseId: "k-pc2", authorId: "t-nuria", daysAgo: 5, pinned: true,
    title: L("¡Bienvenidos a 4º B! 🐾", "Benvinguts a 4t B! 🐾", "Welcome to Year 10 B! 🐾"),
    body: L("Preguntad aquí lo que no entendáis. Antes de pedir la solución, probad el depurador: F5 y F10 os enseñan qué hace cada línea.", "Pregunteu aquí el que no entengueu. Abans de demanar la solució, proveu el depurador: F5 i F10 us ensenyen què fa cada línia.", "Ask here whatever you don't understand. Before asking for the solution, try the debugger: F5 and F10 show you what each line does."),
    replies: [{ authorId: "s-pol", daysAgo: 4, body: L("¡El depurador mola mucho!", "El depurador mola molt!", "The debugger is so cool!") }] },
  { id: "t-txt-1", courseId: "k-txt", authorId: "s-julia", daysAgo: 2, pinned: false,
    title: L("¿Por qué mi palabra sale con letras raras?", "Per què la meva paraula surt amb lletres rares?", "Why does my word show weird letters?"),
    body: L("Al mostrar mi array de char salen símbolos extraños al final.", "En mostrar el meu array de char surten símbols estranys al final.", "When I print my char array, strange symbols appear at the end."),
    replies: [{ authorId: "t-nuria", daysAgo: 2, body: L("Pista: ¿tu texto termina en '\\0'? Mira la lección 1 de la unidad 1.", "Pista: el teu text acaba en '\\0'? Mira la lliçó 1 de la unitat 1.", "Hint: does your text end with '\\0'? See lesson 1 of unit 1.") }] },
  { id: "t-arr-1", courseId: "k-arr", authorId: "t-marta", daysAgo: 3, pinned: true,
    title: L("Reto opcional: el mínimo y el máximo a la vez", "Repte opcional: el mínim i el màxim alhora", "Optional challenge: minimum and maximum at once"),
    body: L("¿Sabríais encontrar el mínimo y el máximo recorriendo el array una sola vez?", "Sabríeu trobar el mínim i el màxim recorrent l'array un sol cop?", "Can you find the minimum and the maximum walking the array only once?"),
    replies: [{ authorId: "s-eric", daysAgo: 2, body: L("¡Con dos if dentro del mismo for!", "Amb dos if dins del mateix for!", "With two ifs inside the same for!") }] },
  { id: "t-fun-1", courseId: "k-fun", authorId: "s-nil", daysAgo: 1, pinned: false,
    title: L("Hanói me explota la cabeza 🤯", "Hanoi em fa explotar el cap 🤯", "Hanoi blows my mind 🤯"),
    body: L("No entiendo cómo con tres líneas se mueven todos los discos.", "No entenc com amb tres línies es mouen tots els discos.", "I don't get how three lines move all the disks."),
    replies: [{ authorId: "t-jordi", daysAgo: 1, body: L("Confía en la función: si sabe mover n − 1, sabe mover n. Pon un breakpoint dentro y pulsa F11.", "Confia en la funció: si sap moure n − 1, sap moure n. Posa un breakpoint dins i prem F11.", "Trust the function: if it can move n − 1, it can move n. Put a breakpoint inside and press F11.") }] },
);

const CPP_START = "#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n";
projects.push(
  // Every class has at least one project shared by its teacher (students work on them)
  { id: "pr-9", courseId: "k-log2", ownerId: "t-jordi", color: "green", updatedDaysAgo: 6, title: L("Ejemplo: tabla de multiplicar", "Exemple: taula de multiplicar", "Example: times table"), description: L("Proyecto de ejemplo del profesor.", "Projecte d'exemple del professor.", "The teacher's example project."),
    code: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    for (int i = 1; i <= 10; i++) {\n        printf("%d x %d = %d\\n", n, i, n * i);\n    }\n    return 0;\n}\n' },
  { id: "pr-10", courseId: "k-rob", ownerId: "t-marta", color: "sky", updatedDaysAgo: 4, title: L("Ejemplo: sensor de distancia", "Exemple: sensor de distància", "Example: distance sensor"), description: L("El robot frena si un obstáculo está cerca.", "El robot frena si un obstacle és a prop.", "The robot brakes when an obstacle is close."),
    code: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int distancia;\n    cin >> distancia;\n    if (distancia < 20) {\n        cout << "Frenar" << endl;\n    } else {\n        cout << "Avanzar" << endl;\n    }\n    return 0;\n}\n' },
  { id: "pr-11", courseId: "k-art", ownerId: "t-jordi", color: "peach", updatedDaysAgo: 5, title: L("Ejemplo: triángulo de asteriscos", "Exemple: triangle d'asteriscs", "Example: asterisk triangle"), description: L("Dos bucles anidados que dibujan.", "Dos bucles niats que dibuixen.", "Two nested loops that draw."),
    code: '#include <stdio.h>\n\nint main() {\n    int n = 5;\n    for (int f = 1; f <= n; f++) {\n        for (int c = 0; c < f; c++) {\n            printf("*");\n        }\n        printf("\\n");\n    }\n    return 0;\n}\n' },
  { id: "pr-12", courseId: "k-ini", ownerId: "t-laura", color: "mint", updatedDaysAgo: 3, title: L("Ejemplo: saludo personalizado", "Exemple: salutació personalitzada", "Example: personal greeting"), description: L("Lee tu nombre y tu edad con cin.", "Llegeix el teu nom i la teva edat amb cin.", "Reads your name and age with cin."),
    code: '#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string nombre;\n    int edad;\n    cin >> nombre >> edad;\n    cout << "Hola, " << nombre << ". Tienes " << edad << " años." << endl;\n    return 0;\n}\n' },
  { id: "pr-13", courseId: "k-ini", ownerId: "s-hugo", color: "sand", updatedDaysAgo: 2, title: L("Mi lista de la compra", "La meva llista de la compra", "My shopping list"), description: L("Un vector con lo que hay que comprar.", "Un vector amb el que s'ha de comprar.", "A vector with what to buy."), code: CPP_START },
  { id: "pr-14", courseId: "k-mak", ownerId: "t-pau", color: "sand", updatedDaysAgo: 4, title: L("Ejemplo: ¿dónde está el error?", "Exemple: on és l'error?", "Example: where is the bug?"), description: L("Un programa con un fallo escondido para depurar.", "Un programa amb un error amagat per depurar.", "A program with a hidden bug to debug."),
    code: '#include <stdio.h>\n\nint main() {\n    int suma = 0;\n    for (int i = 1; i < 10; i++) {\n        suma += i;\n    }\n    printf("Suma del 1 al 10: %d\\n", suma);\n    return 0;\n}\n' },
  { id: "pr-15", courseId: "k-pc2", ownerId: "t-nuria", color: "mint", updatedDaysAgo: 3, title: L("Ejemplo: calculadora de edad", "Exemple: calculadora d'edat", "Example: age calculator"), description: L("Lee el año de nacimiento y calcula la edad.", "Llegeix l'any de naixement i calcula l'edat.", "Reads the birth year and works out the age."),
    code: '#include <stdio.h>\n\nint main() {\n    int nacimiento;\n    scanf("%d", &nacimiento);\n    printf("Este año cumples %d\\n", 2026 - nacimiento);\n    return 0;\n}\n' },
  { id: "pr-16", courseId: "k-pc2", ownerId: "s-pol", color: "peach", updatedDaysAgo: 1, title: L("Mi videojuego de texto", "El meu videojoc de text", "My text adventure"), description: L("Elige puerta 1 o 2 y descubre qué hay detrás.", "Tria la porta 1 o 2 i descobreix què hi ha darrere.", "Pick door 1 or 2 and find out what's behind it."), code: C_START },
  { id: "pr-17", courseId: "k-txt", ownerId: "t-nuria", color: "peach", updatedDaysAgo: 2, title: L("Ejemplo: contador de letras", "Exemple: comptador de lletres", "Example: letter counter"), description: L("Cuenta letras y dígitos de una palabra.", "Compta lletres i dígits d'una paraula.", "Counts letters and digits in a word."),
    code: '#include <stdio.h>\n#include <string.h>\n#include <ctype.h>\n\nint main() {\n    char p[60];\n    scanf("%s", p);\n    int letras = 0, digitos = 0;\n    for (int i = 0; i < strlen(p); i++) {\n        if (isalpha(p[i])) {\n            letras++;\n        } else if (isdigit(p[i])) {\n            digitos++;\n        }\n    }\n    printf("Letras: %d, dígitos: %d\\n", letras, digitos);\n    return 0;\n}\n' },
  { id: "pr-18", courseId: "k-txt", ownerId: "s-aina", color: "sky", updatedDaysAgo: 1, title: L("Generador de nombres de gato", "Generador de noms de gat", "Cat name generator"), description: L("Mezcla dos palabras para inventar nombres.", "Barreja dues paraules per inventar noms.", "Mixes two words to invent names."), code: C_START },
  { id: "pr-19", courseId: "k-arr", ownerId: "t-marta", color: "sky", updatedDaysAgo: 2, title: L("Ejemplo: estadística de temperaturas", "Exemple: estadística de temperatures", "Example: temperature statistics"), description: L("Máxima, mínima y media de una semana.", "Màxima, mínima i mitjana d'una setmana.", "Max, min and mean of a week."),
    code: '#include <stdio.h>\n\nint main() {\n    int t[7] = {12, 15, 9, 18, 21, 17, 14};\n    int max = t[0], min = t[0], suma = 0;\n    for (int i = 0; i < 7; i++) {\n        if (t[i] > max) max = t[i];\n        if (t[i] < min) min = t[i];\n        suma += t[i];\n    }\n    printf("Máx: %d, mín: %d, media: %.1f\\n", max, min, suma / 7.0);\n    return 0;\n}\n' },
  { id: "pr-20", courseId: "k-arr", ownerId: "s-eric", color: "green", updatedDaysAgo: 2, title: L("Ranking de puntuaciones", "Rànquing de puntuacions", "Score ranking"), description: L("Ordena las puntuaciones de un juego.", "Ordena les puntuacions d'un joc.", "Sorts a game's scores."), code: C_START },
  { id: "pr-21", courseId: "k-fun", ownerId: "t-jordi", color: "green", updatedDaysAgo: 3, title: L("Ejemplo: potencia recursiva", "Exemple: potència recursiva", "Example: recursive power"), description: L("base^exp con una función que se llama a sí misma.", "base^exp amb una funció que es crida a si mateixa.", "base^exp with a function that calls itself."),
    code: '#include <iostream>\nusing namespace std;\n\nlong long potencia(int base, int exp) {\n    if (exp == 0) {\n        return 1;\n    }\n    return base * potencia(base, exp - 1);\n}\n\nint main() {\n    cout << potencia(2, 10) << endl;\n    return 0;\n}\n' },
  { id: "pr-22", courseId: "k-fun", ownerId: "s-marc", color: "sand", updatedDaysAgo: 1, title: L("Calculadora con funciones", "Calculadora amb funcions", "Calculator with functions"), description: L("Una función para cada operación.", "Una funció per a cada operació.", "One function per operation."), code: CPP_START },
);

// ── Python and JavaScript classes (same blocks, same colours, same methodology) ──
courses.push(
  {
    id: "k-py", centerId: "c-teix", teacherId: "t-nuria", color: "teal", language: "py",
    name: L("Python desde cero", "Python des de zero", "Python from scratch"),
    concept: L("El lenguaje más usado para empezar", "El llenguatge més fet servir per començar", "The most popular first language"),
    description: L(
      "Python con bloques: print, input, condiciones, range, listas y funciones. Sin punto y coma: aquí manda la sangría.",
      "Python amb blocs: print, input, condicions, range, llistes i funcions. Sense punt i coma: aquí mana el sagnat.",
      "Python with blocks: print, input, conditions, range, lists and functions. No semicolons: indentation rules here.",
    ),
    schedule: { days: [1, 4], time: "15:00" },
    studentIds: ["s-pol", "s-aina", "s-nil", "s-julia", "s-clara"],
  },
  {
    id: "k-js", centerId: "c-teix", teacherId: "t-jordi", color: "sand", language: "js",
    name: L("JavaScript desde cero", "JavaScript des de zero", "JavaScript from scratch"),
    concept: L("El lenguaje de la web", "El llenguatge del web", "The language of the web"),
    description: L(
      "JavaScript con bloques: console.log, prompt, decisiones, bucles, arrays y funciones, la base para crear páginas web.",
      "JavaScript amb blocs: console.log, prompt, decisions, bucles, arrays i funcions, la base per crear pàgines web.",
      "JavaScript with blocks: console.log, prompt, decisions, loops, arrays and functions, the basis for building web pages.",
    ),
    schedule: { days: [2, 5], time: "15:00" },
    studentIds: ["s-eric", "s-marc", "s-nil", "s-clara", "s-pol"],
  },
);

activities.push(
  A("a-py-1", "k-py", "py-pares", 3, 3, L("Pares e impares", "Parells i senars", "Even and odd"), L("split y for", "split i for", "split and for"),
    L("Cuenta pares e impares de una línea de números.", "Compta parells i senars d'una línia de números.", "Count evens and odds in a line of numbers.")),
  A("a-py-2", "k-py", "py-media", 5, 9, L("La función media", "La funció mitjana", "The mean function"), L("def y return", "def i return", "def and return"),
    L("Tu primera función con def, sin sum() ni max().", "La teva primera funció amb def, sense sum() ni max().", "Your first def function, without sum() or max().")),
  A("a-js-1", "k-js", "js-notas", 3, 4, L("Boletín de notas", "Butlletí de notes", "Report card"), L("else if", "else if", "else if"),
    L("Una nota, cuatro posibles resultados.", "Una nota, quatre resultats possibles.", "One grade, four possible results.")),
  A("a-js-2", "k-js", "js-fizzbuzz", 6, 10, L("FizzBuzz gatuno", "FizzBuzz gatuí", "Kitty FizzBuzz"), L("Funciones y %", "Funcions i %", "Functions and %"),
    L("El clásico de las entrevistas, con gatos.", "El clàssic de les entrevistes, amb gats.", "The interview classic, with cats.")),
);

units.push(
  { id: "u-py-1", courseId: "k-py", title: L("Unidad 1 · Hola, Python", "Unitat 1 · Hola, Python", "Unit 1 · Hello, Python"), lessons: [
    lesson("l-py-1", "reading", 7, L("print, input y por qué Python no lleva ;", "print, input i per què Python no porta ;", "print, input and why Python has no ;")),
    lesson("l-py-2", "video", 6, L("La sangría: cuatro espacios que lo cambian todo", "El sagnat: quatre espais que ho canvien tot", "Indentation: four spaces that change everything")),
  ] },
  { id: "u-py-2", courseId: "k-py", title: L("Unidad 2 · Listas y funciones", "Unitat 2 · Llistes i funcions", "Unit 2 · Lists and functions"), lessons: [
    lesson("l-py-3", "example", 8, L("range(), listas y for … in", "range(), llistes i for … in", "range(), lists and for … in")),
    lesson("l-py-4", "reading", 9, L("def, parámetros y return", "def, paràmetres i return", "def, parameters and return")),
  ] },
  { id: "u-js-1", courseId: "k-js", title: L("Unidad 1 · Hola, JavaScript", "Unitat 1 · Hola, JavaScript", "Unit 1 · Hello, JavaScript"), lessons: [
    lesson("l-js-1", "reading", 7, L("console.log, prompt y let / const", "console.log, prompt i let / const", "console.log, prompt and let / const")),
    lesson("l-js-2", "example", 6, L("=== frente a ==: compara bien", "=== davant ==: compara bé", "=== versus ==: compare properly")),
  ] },
  { id: "u-js-2", courseId: "k-js", title: L("Unidad 2 · Arrays y funciones", "Unitat 2 · Arrays i funcions", "Unit 2 · Arrays and functions"), lessons: [
    lesson("l-js-3", "video", 8, L("Arrays, push y for…of", "Arrays, push i for…of", "Arrays, push and for…of")),
    lesson("l-js-4", "reading", 9, L("Funciones: la base de cualquier web", "Funcions: la base de qualsevol web", "Functions: the basis of any website")),
  ] },
);

exams.push(
  { id: "e-py", courseId: "k-py", minutes: 8,
    title: L("Simulacro · Python básico", "Simulacre · Python bàsic", "Mock exam · Basic Python"),
    description: L("3 preguntas de lectura de código.", "3 preguntes de lectura de codi.", "3 code-reading questions."),
    questions: [
      q("q1", L("¿Qué muestra?", "Què mostra?", "What does it print?"), [same("3.5"), same("3"), same("4"), same("Error")], 0,
        L("En Python, / siempre da decimales; // es la división entera.", "En Python, / sempre dona decimals; // és la divisió entera.", "In Python, / always gives decimals; // is integer division."), "print(7 / 2)"),
      q("q2", L("¿Cuántas veces se repite?", "Quantes vegades es repeteix?", "How many times does it repeat?"), [same("4"), same("5"), same("6"), same("0")], 1,
        L("range(5) da 0, 1, 2, 3, 4: cinco vueltas.", "range(5) dona 0, 1, 2, 3, 4: cinc voltes.", "range(5) gives 0, 1, 2, 3, 4: five turns."), 'for i in range(5):\n    print("miau")'),
      q("q3", L("¿Qué tipo devuelve input()?", "Quin tipus retorna input()?", "What type does input() return?"), [same("int"), same("str"), same("float"), same("bool")], 1,
        L("Siempre texto: por eso se usa int(input()).", "Sempre text: per això es fa servir int(input()).", "Always text: that's why int(input()) is used."), null),
    ] },
  { id: "e-js", courseId: "k-js", minutes: 8,
    title: L("Simulacro · JavaScript básico", "Simulacre · JavaScript bàsic", "Mock exam · Basic JavaScript"),
    description: L("3 preguntas de lectura de código.", "3 preguntes de lectura de codi.", "3 code-reading questions."),
    questions: [
      q("q1", L("¿Qué muestra?", "Què mostra?", "What does it print?"), [same("6"), same("\"51\""), same("51"), same("Error")], 2,
        L("Con un texto, + junta en vez de sumar: \"5\" + 1 es \"51\".", "Amb un text, + ajunta en lloc de sumar: \"5\" + 1 és \"51\".", "With a text, + joins instead of adding: \"5\" + 1 is \"51\"."), 'console.log("5" + 1);'),
      q("q2", L("¿Qué diferencia hay entre let y const?", "Quina diferència hi ha entre let i const?", "What's the difference between let and const?"),
        [L("Ninguna", "Cap", "None"), L("const no se puede reasignar", "const no es pot reassignar", "const can't be reassigned"), L("let es más rápido", "let és més ràpid", "let is faster"), L("const es para textos", "const és per a textos", "const is for text")], 1,
        L("Con const el valor queda fijo; con let puede cambiar.", "Amb const el valor queda fix; amb let pot canviar.", "With const the value is fixed; with let it can change."), null),
      q("q3", L("¿Cuánto vale v.length?", "Quant val v.length?", "What is v.length?"), [same("2"), same("3"), same("4"), same("undefined")], 1,
        L("Tres elementos: 1, 2 y 3.", "Tres elements: 1, 2 i 3.", "Three items: 1, 2 and 3."), "const v = [1, 2];\nv.push(3);"),
    ] },
);

threads.push(
  { id: "t-py-1", courseId: "k-py", authorId: "t-nuria", daysAgo: 4, pinned: true,
    title: L("¿Por qué Python? 🐍", "Per què Python? 🐍", "Why Python? 🐍"),
    body: L("Python es el lenguaje que más se usa para aprender. Los bloques son los mismos que en C: fijaos en qué cambia en el código.", "Python és el llenguatge que més es fa servir per aprendre. Els blocs són els mateixos que en C: fixeu-vos què canvia al codi.", "Python is the most used language for learning. The blocks are the same as in C: look at what changes in the code."),
    replies: [{ authorId: "s-aina", daysAgo: 3, body: L("¡Qué raro que no haya punto y coma!", "Que estrany que no hi hagi punt i coma!", "So weird there are no semicolons!") }] },
  { id: "t-js-1", courseId: "k-js", authorId: "s-marc", daysAgo: 2, pinned: false,
    title: L("¿Para qué sirve === ?", "Per a què serveix === ?", "What is === for?"),
    body: L("He visto == y === y no sé cuál usar.", "He vist == i === i no sé quin fer servir.", "I've seen == and === and don't know which one to use."),
    replies: [{ authorId: "t-jordi", daysAgo: 2, body: L("Usa siempre ===: compara valor y tipo. Los bloques ya lo escriben así.", "Fes servir sempre ===: compara valor i tipus. Els blocs ja ho escriuen així.", "Always use ===: it compares value and type. The blocks already write it that way.") }] },
);

projects.push(
  { id: "pr-23", courseId: "k-py", ownerId: "t-nuria", color: "teal", updatedDaysAgo: 2, title: L("Ejemplo: adivina el número", "Exemple: endevina el número", "Example: guess the number"), description: L("Un juego que te dice si te pasas o te quedas corto.", "Un joc que et diu si et passes o et quedes curt.", "A game telling you if you're too high or too low."),
    code: 'secreto = 7\nintento = int(input())\nif intento == secreto:\n    print("¡Acertaste!")\nelif intento < secreto:\n    print("Más alto")\nelse:\n    print("Más bajo")\n' },
  { id: "pr-24", courseId: "k-py", ownerId: "s-pol", color: "peach", updatedDaysAgo: 1, title: L("Mi lista de tareas", "La meva llista de tasques", "My to-do list"), description: L("Añade tareas a una lista y las muestra.", "Afegeix tasques a una llista i les mostra.", "Adds tasks to a list and shows them."), code: 'tareas = []\ntareas.append("Hacer los deberes")\nfor t in tareas:\n    print("-", t)\n' },
  { id: "pr-25", courseId: "k-js", ownerId: "t-jordi", color: "sand", updatedDaysAgo: 3, title: L("Ejemplo: contador de clics", "Exemple: comptador de clics", "Example: click counter"), description: L("La lógica de un botón que cuenta (sin la página).", "La lògica d'un botó que compta (sense la pàgina).", "The logic of a counting button (without the page)."),
    code: 'let clics = 0;\nfunction clic() {\n  clics++;\n  console.log("Clics: " + clics);\n}\nclic();\nclic();\nclic();\n' },
  { id: "pr-26", courseId: "k-js", ownerId: "s-eric", color: "green", updatedDaysAgo: 1, title: L("Calculadora de propinas", "Calculadora de propines", "Tip calculator"), description: L("Calcula la propina con toFixed(2).", "Calcula la propina amb toFixed(2).", "Works out the tip with toFixed(2)."), code: 'const cuenta = Number(prompt());\nconsole.log("Propina: " + (cuenta * 0.1).toFixed(2));\n' },
);
projects.push({ id: "pr-27", courseId: "k-mak", ownerId: "s-oriol", color: "peach", updatedDaysAgo: 2, title: L("Caza el bug del cajero", "Caça el bug del caixer", "Catch the ATM bug"), description: L("Un cajero que da mal el cambio: encuentra el error con el depurador.", "Un caixer que dona malament el canvi: troba l'error amb el depurador.", "An ATM giving wrong change: find the bug with the debugger."), code: C_START });
