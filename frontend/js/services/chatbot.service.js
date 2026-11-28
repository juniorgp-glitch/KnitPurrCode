/**
 * Layer 3: MichiCode FAQ assistant.
 * Rule-based (keyword scoring), NOT an AI. It is honest about it. The answer() contract
 * is what a future LLM-backed endpoint will implement.
 */
import { ROUTES } from "../config/constants.js";
import { normalize } from "../utils/text.js";
import { getCurrentUser } from "./auth.service.js";

/** keywords: [phrase, weight]. Phrases are matched on normalized text. */
const INTENTS = [
  {
    id: "greeting",
    keywords: [["hola", 3], ["buenas", 3], ["hey", 2], ["buenos dias", 3], ["buenas tardes", 3], ["que tal", 2], ["holi", 3]],
    answer: () => ({
      text: [`¡Miau${greetName()}! Soy MichiCode, el asistente de KnitPurrCode.`, "Puedo ayudarte con el registro, el inicio de sesión, los centros educativos, las aulas virtuales o el tutorial. ¿Qué necesitas?"],
    }),
    suggestions: ["¿Qué es KnitPurrCode?", "¿Cómo me registro?", "Iniciar tutorial"],
  },
  {
    id: "what_is",
    keywords: [["que es", 2], ["knitpurrcode", 2], ["plataforma", 2], ["para que sirve", 3], ["como funciona", 3], ["de que va", 3], ["en que consiste", 3]],
    answer: () => ({
      text: [
        "KnitPurrCode es una plataforma para aprender programación con bloques visuales, sin escribir código desde cero.",
        "Los alumnos leen y arreglan programas hechos con bloques, y el profesor ve el progreso de toda la clase para saber dónde se atascan y cómo ayudarles.",
      ],
    }),
    actions: [{ label: "Ver el tutorial", type: "tutorial" }],
    suggestions: ["¿Qué ve el profesor?", "¿Cómo me registro?"],
  },
  {
    id: "register",
    keywords: [["registr", 3], ["crear cuenta", 3], ["crear una cuenta", 3], ["darme de alta", 3], ["alta", 1], ["apuntarme", 3], ["cuenta nueva", 3], ["sign up", 3]],
    answer: () => ({
      text: ["Para registrarte necesitas:"],
      list: [
        "Tu nombre y apellidos.",
        "Un correo de la plataforma que acabe en @knitpurrcode.com.",
        "Una contraseña de al menos 8 caracteres con letras y números.",
        "Elegir si eres alumno/a o profesor/a.",
        "Tu centro educativo y el código del centro (te lo da tu profesor/a o la secretaría).",
      ],
      after: ["Ahora mismo estamos en modo demostración: la cuenta se guarda solo en este navegador."],
    }),
    actions: [{ label: "Ir al registro", type: "link", href: ROUTES.register }],
    suggestions: ["¿Qué es el código del centro?", "¿Qué correo uso?"],
  },
  {
    id: "email",
    keywords: [["correo", 3], ["email", 3], ["mail", 2], ["@knitpurrcode", 3], ["direccion", 1]],
    answer: () => ({
      text: [
        "En KnitPurrCode se usa un correo de la plataforma con el formato nombre.apellido@knitpurrcode.com.",
        "Tu centro te lo asigna. Así no hace falta usar correos personales, algo importante con alumnos menores de edad.",
      ],
    }),
    suggestions: ["¿Cómo me registro?", "Cuentas de demostración"],
  },
  {
    id: "login",
    keywords: [["iniciar sesion", 3], ["inicio sesion", 3], ["entrar", 2], ["login", 3], ["acceder", 2], ["no puedo entrar", 3], ["loguear", 3], ["logear", 3]],
    answer: () => ({
      text: isLogged()
        ? [`Ya has iniciado sesión como ${getCurrentUser().name}. Puedes ir a tus aulas desde el menú de tu perfil, arriba a la derecha.`]
        : [
            "Pulsa «Iniciar sesión» en la barra superior y escribe tu correo @knitpurrcode.com y tu contraseña.",
            "Si solo quieres probar, en la página de inicio de sesión hay cuentas de demostración de alumno y profesor.",
          ],
    }),
    actions: () => (isLogged()
      ? [{ label: "Ir a mis aulas", type: "link", href: ROUTES.classrooms }]
      : [{ label: "Iniciar sesión", type: "link", href: ROUTES.login }]),
    suggestions: ["He olvidado mi contraseña", "Cuentas de demostración"],
  },
  {
    id: "password",
    keywords: [["contrasena", 3], ["password", 3], ["olvide", 3], ["olvidado", 3], ["recuperar", 2], ["clave", 2]],
    answer: () => ({
      text: [
        "La contraseña debe tener al menos 8 caracteres y combinar letras y números.",
        "Si la has olvidado, pide a tu profesor/a o a la secretaría de tu centro que te la restablezca. La recuperación por correo llegará cuando conectemos el servidor.",
        "Y recuerda: nunca compartas tu contraseña, ni siquiera conmigo.",
      ],
    }),
    mood: "angry",
    suggestions: ["¿Cómo inicio sesión?", "Hablar con alguien"],
  },
  {
    id: "centers",
    keywords: [["centro", 3], ["escuela", 3], ["academia", 3], ["instituto", 3], ["colegio", 3], ["codigo", 3], ["cole", 2]],
    answer: () => ({
      text: [
        "Cada escuela o academia tiene un código identificativo con el formato ABCD-1234, por ejemplo TEIX-2041.",
        "Al registrarte eliges tu centro y escribes su código. Así nos aseguramos de que solo entra quien pertenece a ese centro. Te lo da tu profesor/a o la secretaría.",
        "En la demostración puedes ver los códigos de los centros en la página de registro.",
      ],
    }),
    actions: [{ label: "Ver centros y registrarme", type: "link", href: ROUTES.register }],
    suggestions: ["¿Cómo me registro?", "¿Qué es un aula virtual?"],
  },
  {
    id: "tutorial",
    keywords: [["tutorial", 3], ["guia", 3], ["como empiezo", 3], ["como empezar", 3], ["recorrido", 3], ["primeros pasos", 3], ["ensename", 2]],
    answer: () => ({
      text: ["El tutorial te enseña la plataforma paso a paso. Puedes avanzar, volver atrás, saltarlo o cerrarlo cuando quieras.", "También lo tienes siempre en el botón ▶ de la barra superior."],
    }),
    actions: [{ label: "Iniciar tutorial", type: "tutorial" }],
    suggestions: ["¿Qué es KnitPurrCode?", "¿Qué es un aula virtual?"],
  },
  {
    id: "classrooms",
    keywords: [["aula", 3], ["aulas", 3], ["aulas virtuales", 3], ["curso", 2], ["clase", 2], ["actividad", 2], ["actividades", 2], ["progreso", 2], ["deberes", 2], ["tarea", 2]],
    answer: () => ({
      text: [
        "Las aulas virtuales son tus clases dentro de KnitPurrCode. En cada una verás las actividades de bloques, la fecha de entrega y tu progreso.",
        "Si eres profesor/a, verás también a tus alumnos, quién ha terminado y quién está atascado.",
      ],
    }),
    actions: () => (isLogged()
      ? [{ label: "Abrir mis aulas", type: "link", href: ROUTES.classrooms }]
      : [{ label: "Inicia sesión para verlas", type: "link", href: `${ROUTES.login}?next=${encodeURIComponent(ROUTES.classrooms)}` }]),
    suggestions: ["¿Qué ve el profesor?", "¿Cómo inicio sesión?"],
  },
  {
    id: "teacher",
    keywords: [["profesor", 3], ["profesora", 3], ["docente", 3], ["maestro", 3], ["tiempo real", 3], ["ver alumnos", 3], ["que ve el profesor", 3]],
    answer: () => ({
      text: [
        "El profesor tiene una vista de toda la clase: qué actividades van bien, cuáles cuestan y qué alumnos están atascados.",
        "La idea no es que la herramienta decida por él, sino darle información para decidir: repasar un concepto con todo el grupo o ayudar a alguien en concreto.",
      ],
    }),
    suggestions: ["¿Qué hace el alumno?", "¿Qué es un aula virtual?"],
  },
  {
    id: "student",
    keywords: [["alumno", 3], ["alumna", 3], ["estudiante", 3], ["ejercicio", 2], ["bloques", 2], ["que hace el alumno", 3]],
    answer: () => ({
      text: [
        "Como alumno/a resuelves retos con bloques: ordenarlos, completar huecos o encontrar el error de un programa que casi funciona.",
        "Si te atascas, te daremos pistas que te hacen pensar, nunca la solución directamente.",
      ],
    }),
    suggestions: ["¿Qué ve el profesor?", "¿Cómo me registro?"],
  },
  {
    id: "michicode",
    keywords: [["michicode", 3], ["mascota", 3], ["gato", 2], ["quien eres", 3], ["como te llamas", 3], ["michi", 2]],
    answer: () => ({
      text: [
        "¡Soy MichiCode! Un gato tejedor que sabe que programar se parece mucho a tejer: instrucciones en orden, patrones que se repiten y algún nudo que hay que deshacer.",
        "Te acompaño por la plataforma y cambio de cara según lo que pase: pienso, me alegro… y a veces me enfado con los bucles infinitos.",
      ],
    }),
    suggestions: ["¿Eres una IA?", "Iniciar tutorial"],
  },
  {
    id: "ai",
    keywords: [["ia", 3], ["inteligencia artificial", 3], ["chatgpt", 3], ["eres un robot", 3], ["eres real", 3], ["eres una ia", 3], ["bot", 2]],
    answer: () => ({
      text: [
        "Te soy sincero: ahora mismo no soy una IA. Respondo con una lista de preguntas frecuentes que mi equipo ha preparado.",
        "Más adelante tendré un modelo de IA conectado para dar pistas personalizadas, pero siempre sin hacer los ejercicios por ti.",
      ],
    }),
    suggestions: ["¿Qué es KnitPurrCode?", "Hablar con alguien"],
  },
  {
    id: "download",
    keywords: [["descarg", 3], ["exe", 3], ["windows", 3], ["instalar", 3], ["escritorio", 2], ["app", 1], ["aplicacion", 2]],
    answer: () => ({
      text: [
        "La aplicación de escritorio KnitPurrCode.exe para Windows llegará próximamente. Cuando esté publicada, el botón de descarga se activará solo.",
        "Mientras tanto puedes usar la versión web desde cualquier navegador.",
      ],
    }),
    actions: [{ label: "Ver la sección de descarga", type: "link", href: `${ROUTES.home}#descarga` }],
    suggestions: ["¿Cómo me registro?", "Iniciar tutorial"],
  },
  {
    id: "theme",
    keywords: [["modo oscuro", 3], ["modo claro", 3], ["tema", 2], ["oscuro", 2], ["claro", 1], ["colores", 1]],
    answer: () => ({
      text: ["Puedes cambiar entre modo claro y oscuro con el botón de la luna o el sol en la barra superior. Recordaremos tu elección.", "En Configuración también puedes elegir «Automático» para seguir el tema de tu dispositivo."],
    }),
    suggestions: ["Iniciar tutorial", "¿Qué es KnitPurrCode?"],
  },
  {
    id: "demo",
    keywords: [["demo", 3], ["demostracion", 3], ["prueba", 2], ["probar", 3], ["cuentas de demostracion", 3]],
    answer: () => ({
      text: ["Para probar la plataforma puedes usar estas cuentas (contraseña Demo1234):"],
      list: ["Alumna: aina.costa@knitpurrcode.com", "Profesora: marta.vidal@knitpurrcode.com"],
      after: ["En la página de inicio de sesión puedes entrar con un solo clic."],
    }),
    actions: [{ label: "Ir a iniciar sesión", type: "link", href: ROUTES.login }],
    suggestions: ["¿Qué es un aula virtual?", "¿Qué ve el profesor?"],
  },
  {
    id: "price",
    keywords: [["precio", 3], ["gratis", 3], ["cuesta", 3], ["pagar", 3], ["coste", 3], ["cuanto vale", 3]],
    answer: () => ({
      text: ["KnitPurrCode es un proyecto educativo en desarrollo. Ahora mismo puedes probarlo gratis en modo demostración."],
    }),
    suggestions: ["Cuentas de demostración", "¿Cómo me registro?"],
  },
  {
    id: "contact",
    keywords: [["contacto", 3], ["hablar con alguien", 3], ["soporte", 3], ["persona", 2], ["humano", 3], ["ayuda", 1]],
    answer: () => ({
      text: [
        "Para temas de tu cuenta o de tu clase, habla con tu profesor/a o con la secretaría de tu centro.",
        "Si quieres saber más del proyecto, puedes visitar su repositorio en GitHub: github.com/juniorgp-glitch/KnitPurrCode",
      ],
    }),
    suggestions: ["¿Qué es KnitPurrCode?", "Iniciar tutorial"],
  },
  {
    id: "infinite_loop",
    keywords: [["bucle infinito", 4], ["bucles infinitos", 4]],
    answer: () => ({
      text: ["¡Grrr! Un bucle infinito es como un ovillo que nunca se acaba: el programa repite lo mismo para siempre.", "Para evitarlo, asegúrate de que el bucle tiene un número de repeticiones o una condición que algún día se cumpla."],
    }),
    mood: "angry",
    suggestions: ["¿Qué hace el alumno?", "¿Qué es KnitPurrCode?"],
  },
  {
    id: "thanks",
    keywords: [["gracias", 3], ["genial", 2], ["perfecto", 2], ["vale", 1], ["ok", 1]],
    answer: () => ({ text: ["¡De nada! Miau 🐾 Si te surge otra duda, aquí estoy."] }),
    suggestions: ["Iniciar tutorial", "¿Qué es un aula virtual?"],
  },
  {
    id: "bye",
    keywords: [["adios", 3], ["hasta luego", 3], ["chao", 3], ["nos vemos", 3]],
    answer: () => ({ text: ["¡Hasta pronto! Sigue tejiendo código 🧶"] }),
  },
];

/** Suggestion chips can map directly to an intent (exact text). */
const SUGGESTION_INTENT = {
  "¿Qué es KnitPurrCode?": "what_is",
  "¿Cómo me registro?": "register",
  "Iniciar tutorial": "tutorial",
  "¿Qué es el código del centro?": "centers",
  "¿Qué correo uso?": "email",
  "¿Cómo inicio sesión?": "login",
  "He olvidado mi contraseña": "password",
  "Cuentas de demostración": "demo",
  "¿Qué es un aula virtual?": "classrooms",
  "¿Qué ve el profesor?": "teacher",
  "¿Qué hace el alumno?": "student",
  "¿Eres una IA?": "ai",
  "Hablar con alguien": "contact",
};

export const STARTER_SUGGESTIONS = ["¿Qué es KnitPurrCode?", "¿Cómo me registro?", "¿Qué es el código del centro?", "Iniciar tutorial", "¿Eres una IA?"];

function isLogged() {
  return Boolean(getCurrentUser());
}

function greetName() {
  const name = getCurrentUser()?.name?.split(" ")[0];
  return name ? `, ${name}` : "";
}

function scoreIntent(intent, text) {
  const padded = ` ${text} `;
  return intent.keywords.reduce((score, [phrase, weight]) => {
    // Short words must match whole words; stems like "registr" or "descarg" match as prefixes.
    const isStem = !phrase.includes(" ") && phrase.length >= 6;
    const hit = isStem ? text.includes(phrase) : padded.includes(` ${phrase} `) || (phrase.includes(" ") && text.includes(phrase));
    return hit ? score + weight : score;
  }, 0);
}

function build(intent) {
  const resolve = (v) => (typeof v === "function" ? v() : v);
  return {
    intent: intent.id,
    mood: intent.mood ?? "normal",
    ...intent.answer(),
    actions: resolve(intent.actions) ?? [],
    suggestions: intent.suggestions ?? [],
  };
}

export function welcomeMessage() {
  return {
    intent: "welcome",
    mood: "normal",
    text: [`¡Hola${greetName()}! Soy MichiCode 🐾`, "Resuelvo dudas sobre el registro, el inicio de sesión, los centros, las aulas virtuales y el tutorial. ¿En qué te ayudo?"],
    actions: [],
    suggestions: STARTER_SUGGESTIONS,
  };
}

/** Returns the best FAQ answer for a free-text question. */
export function answer(question) {
  const direct = SUGGESTION_INTENT[question.trim()];
  if (direct) return build(INTENTS.find((i) => i.id === direct));

  const text = normalize(question);
  if (!text) {
    return { intent: "empty", mood: "thinking", text: ["Escribe tu pregunta y haré lo que pueda 🐾"], actions: [], suggestions: STARTER_SUGGESTIONS };
  }

  const ranked = INTENTS.map((intent) => ({ intent, score: scoreIntent(intent, text) }))
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) {
    return {
      intent: "fallback",
      mood: "sad",
      text: [
        "Vaya, esa no me la sé 😿 Todavía no soy una IA, solo conozco las preguntas frecuentes.",
        "Prueba con otras palabras o elige uno de estos temas:",
      ],
      actions: [],
      suggestions: ["¿Cómo me registro?", "¿Cómo inicio sesión?", "¿Qué es el código del centro?", "¿Qué es un aula virtual?", "Hablar con alguien"],
    };
  }
  return build(ranked[0].intent);
}
