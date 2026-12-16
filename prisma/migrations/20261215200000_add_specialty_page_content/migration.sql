ALTER TABLE "Specialty"
ADD COLUMN "heroTitle" TEXT NOT NULL DEFAULT '',
ADD COLUMN "heroDescription" TEXT NOT NULL DEFAULT '',
ADD COLUMN "introduction" TEXT NOT NULL DEFAULT '',
ADD COLUMN "whenToConsult" TEXT NOT NULL DEFAULT '',
ADD COLUMN "evaluationDetails" TEXT NOT NULL DEFAULT '',
ADD COLUMN "sessionDetails" TEXT NOT NULL DEFAULT '',
ADD COLUMN "disclaimer" TEXT NOT NULL DEFAULT '',
ADD COLUMN "areas" JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN "faqs" JSONB NOT NULL DEFAULT '[]'::jsonb;

UPDATE "Specialty"
SET
  "heroTitle" = 'Comunicar también es conectar.',
  "heroDescription" = 'Acompañamos el desarrollo del lenguaje y del habla con estrategias personalizadas, respetuosas y funcionales.',
  "introduction" = 'La terapia de lenguaje busca fortalecer habilidades comunicativas que permitan participar con mayor autonomía en la vida cotidiana.',
  "whenToConsult" = 'Cuando existen inquietudes sobre comprensión, expresión, pronunciación, interacción o uso funcional del lenguaje. Una evaluación profesional permitirá identificar necesidades sin emitir diagnósticos automáticos.',
  "evaluationDetails" = 'Incluye entrevista familiar, revisión de antecedentes relevantes, observación clínica, aplicación de instrumentos adecuados a la edad y elaboración de recomendaciones para el plan de intervención.',
  "sessionDetails" = 'Las sesiones pueden integrar juego, conversación, actividades visuales y estrategias cotidianas. La duración y frecuencia se determinan según las necesidades individuales y serán confirmadas por el profesional.',
  "disclaimer" = 'Este contenido es educativo y no sustituye una evaluación profesional. No se realizan diagnósticos mediante formularios ni herramientas automatizadas.',
  "areas" = '[{"title":"Comprensión","description":"Comprensión de palabras, instrucciones y mensajes."},{"title":"Expresión","description":"Vocabulario, estructura de frases y narración."},{"title":"Habla","description":"Articulación, pronunciación y área fonético-fonológica."},{"title":"Comunicación social","description":"Interacción, intención comunicativa y uso funcional del lenguaje."},{"title":"Fluidez","description":"Apoyo según las competencias profesionales disponibles."},{"title":"Comunicación funcional","description":"Habilidades para expresar necesidades, ideas y preferencias."}]'::jsonb,
  "faqs" = '[{"question":"¿Qué debo llevar?","answer":"Informes previos, antecedentes relevantes y tus inquietudes. El equipo confirmará cualquier documento adicional."},{"question":"¿Cuánto dura una sesión?","answer":"La duración debe ser confirmada por el profesional según edad, objetivos y necesidades."},{"question":"¿Los padres participan?","answer":"Sí. La orientación familiar permite integrar estrategias en actividades cotidianas."}]'::jsonb
WHERE "slug" = 'terapia-de-lenguaje';
