import { describe, expect, it } from "vitest";
import { specialtyCreateSchema, specialtyUpdateSchema } from "@/lib/specialty-content";

const completeSpecialty = {
  name: "Terapia de lenguaje",
  description: "Acompañamiento para desarrollar habilidades de comunicación.",
  heroTitle: "Comunicar también es conectar.",
  heroDescription: "Atención personalizada para fortalecer el lenguaje y la comunicación.",
  introduction: "La terapia fortalece las habilidades comunicativas en la vida cotidiana.",
  whenToConsult: "Puedes consultar si tienes inquietudes sobre comprensión, expresión o habla.",
  evaluationDetails: "La evaluación incluye entrevista familiar, observación y revisión de antecedentes.",
  sessionDetails: "Las sesiones incluyen actividades adaptadas a las necesidades de cada niño.",
  disclaimer: "Este contenido es informativo y no sustituye una evaluación profesional.",
  areas: [{ title: "Comprensión", description: "Comprender palabras, instrucciones y mensajes." }],
  faqs: [{ question: "¿Los padres participan?", answer: "Sí, participan para apoyar el proceso en casa." }],
  isPublished: true,
};

describe("specialty content", () => {
  it("requires complete page content when creating a specialty", () => {
    expect(specialtyCreateSchema.safeParse(completeSpecialty).success).toBe(true);
    expect(specialtyCreateSchema.safeParse({
      name: completeSpecialty.name,
      description: completeSpecialty.description,
      isPublished: false,
    }).success).toBe(false);
  });

  it("allows incomplete drafts but requires complete content before publishing", () => {
    expect(specialtyUpdateSchema.safeParse({
      name: completeSpecialty.name,
      description: completeSpecialty.description,
      isPublished: false,
    }).success).toBe(true);
    expect(specialtyUpdateSchema.safeParse({
      name: completeSpecialty.name,
      description: completeSpecialty.description,
      isPublished: true,
    }).success).toBe(false);
  });
});
