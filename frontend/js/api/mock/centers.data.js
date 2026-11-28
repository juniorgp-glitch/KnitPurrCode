/**
 * Educational centres (fictional). To add a centre, append an entry:
 *   - id:   stable identifier ("c-" + short slug)
 *   - type: "school" (primary), "institute" (secondary) or "academy"
 *   - code: 4 uppercase letters derived from the name + "-" + 4 digits (unique)
 * The same list is seeded in Supabase (supabase/migrations/*_centers.sql).
 */
export const centers = [
  // Schools (primary)
  { id: "c-teix", name: "Escola Teixidors del Codi", type: "school", city: "Lleida", code: "TEIX-2041" },
  { id: "c-rode", name: "Escola El Rodet", type: "school", city: "Mollerussa", code: "RODE-1150" },
  { id: "c-agul", name: "Escola Agulla de Plata", type: "school", city: "Cervera", code: "AGUL-2290" },
  { id: "c-boti", name: "Escola Botons i Bits", type: "school", city: "Girona", code: "BOTI-3305" },
  { id: "c-font", name: "Escola Font del Fil", type: "school", city: "Tarragona", code: "FONT-4417" },
  // Institutes (secondary)
  { id: "c-fila", name: "Institut Fil i Agulla", type: "institute", city: "Balaguer", code: "FILA-3187" },
  { id: "c-tram", name: "Institut La Trama", type: "institute", city: "Tàrrega", code: "TRAM-5126" },
  { id: "c-bucl", name: "Institut Bucle Obert", type: "institute", city: "Reus", code: "BUCL-6082" },
  { id: "c-telr", name: "Institut Teler Digital", type: "institute", city: "Manresa", code: "TELR-6640" },
  { id: "c-punt", name: "Institut Punt de Creu", type: "institute", city: "Vic", code: "PUNT-7213" },
  // Academies
  { id: "c-cabd", name: "Acadèmia Cabdell", type: "academy", city: "Lleida", code: "CABD-5520" },
  { id: "c-ronr", name: "Acadèmia Ronroneig", type: "academy", city: "Tàrrega", code: "RONR-7764" },
  { id: "c-mixa", name: "Acadèmia Mixeta Code", type: "academy", city: "Barcelona", code: "MIXA-8031" },
  { id: "c-llan", name: "Acadèmia Llana Lab", type: "academy", city: "Sabadell", code: "LLAN-8456" },
  { id: "c-pixe", name: "Acadèmia Píxel i Punt", type: "academy", city: "Terrassa", code: "PIXE-9012" },
  { id: "c-gats", name: "Acadèmia Gats Programadors", type: "academy", city: "Figueres", code: "GATS-9378" },
];

export const CENTER_TYPES = ["school", "institute", "academy"];
