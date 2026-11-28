/**
 * Layer 3: guided-tour content per page. A step without `target` (or whose target is
 * not visible, e.g. on mobile) is shown as a centred card.
 */
import { STORAGE_KEYS } from "../config/constants.js";
import { local } from "../utils/storage.js";

const COMMON_END = {
  target: "[data-tour='chatbot']",
  title: "MichiCode siempre está aquí",
  text: "Si tienes dudas sobre el registro, los centros o las aulas, pregúntame en este chat. ¡Ya conoces lo básico!",
  mood: "normal",
  placement: "top",
};

const STEPS = {
  home: [
    { title: "¡Bienvenido a KnitPurrCode!", text: "Soy MichiCode y te voy a enseñar la plataforma en menos de un minuto. Puedes avanzar, volver atrás o saltar cuando quieras.", mood: "normal" },
    { target: "[data-tour='brand']", title: "Esto es KnitPurrCode", text: "Una plataforma para aprender programación con bloques, pensada para la clase: alumnos y profesor trabajando juntos.", placement: "bottom" },
    { target: "#inicio .hero__visual", title: "Programar sin escribir código", text: "Los alumnos leen, ordenan y arreglan bloques. Aquí ves un ejemplo con un error marcado y una pista que guía sin dar la solución.", placement: "left", mood: "thinking" },
    { target: "#caminos", title: "Un camino para cada rol", text: "Alumnos, profesores y centros tienen su propio espacio. Elige el tuyo para empezar.", placement: "top" },
    { target: "#profesores", title: "El profesor, en el centro", text: "El profesor ve el progreso de toda la clase y detecta dónde se atasca el grupo para decidir cómo ayudar.", placement: "top" },
    { target: "#michicode", title: "Mis estados de ánimo", text: "Cambio de cara según lo que pase: pienso cuando busco una pista, me pongo triste si algo no sale… y me enfado con los bucles infinitos.", placement: "top" },
    { target: "#descarga", title: "Versión de escritorio", text: "La app KnitPurrCode.exe llegará pronto. Mientras tanto, todo funciona desde el navegador.", placement: "top" },
    { target: "[data-tour='theme']", title: "Modo claro u oscuro", text: "Cambia el tema cuando quieras. Recordaremos tu preferencia.", placement: "bottom" },
    { target: "[data-tour='account']", title: "Tu cuenta", text: "Inicia sesión o regístrate con tu correo @knitpurrcode.com y el código de tu centro para entrar en tus aulas virtuales.", placement: "bottom" },
    COMMON_END,
  ],
  classrooms: [
    { title: "Tus aulas virtuales", text: "Aquí tienes todas tus clases de KnitPurrCode. Te enseño lo importante.", mood: "normal" },
    { target: "[data-tour='stats']", title: "Resumen rápido", text: "Un vistazo a tus cursos, actividades y progreso.", placement: "bottom" },
    { target: "[data-tour='courses']", title: "Tus cursos", text: "Cada tarjeta es un aula: profesor, concepto que se trabaja y progreso. Pulsa una para entrar.", placement: "top" },
    { target: "[data-tour='account']", title: "Tu perfil", text: "Desde aquí vuelves a tus aulas, editas tu perfil, cambias la configuración o cierras sesión.", placement: "bottom" },
    COMMON_END,
  ],
  classroom: [
    { target: "[data-tour='activities']", title: "Actividades", text: "Cada actividad es un reto de bloques con su concepto, dificultad y fecha. Ábrela para ver los detalles.", placement: "top" },
    { target: "[data-tour='side']", title: "Tu clase", text: "Aquí ves el progreso y las personas del aula.", placement: "left" },
    COMMON_END,
  ],
};

export function getSteps(page) {
  return STEPS[page] ?? STEPS.home;
}

export function hasTutorial(page) {
  return page in STEPS;
}

export function markSeen() {
  local.set(STORAGE_KEYS.tutorialSeen, true);
}

export function wasSeen() {
  return local.get(STORAGE_KEYS.tutorialSeen, false);
}
