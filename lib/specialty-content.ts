import { z } from "zod";

export const specialtyAreaSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(500),
});

export const specialtyFaqSchema = z.object({
  question: z.string().trim().min(5).max(250),
  answer: z.string().trim().min(10).max(1000),
});

export const specialtyAreaListSchema = z.array(specialtyAreaSchema).max(10);
export const specialtyFaqListSchema = z.array(specialtyFaqSchema).max(10);
export const specialtyDraftAreaListSchema = z.array(z.object({
  title: z.string().trim().max(100),
  description: z.string().trim().max(500),
})).max(10);
export const specialtyDraftFaqListSchema = z.array(z.object({
  question: z.string().trim().max(250),
  answer: z.string().trim().max(1000),
})).max(10);

export const specialtyPageContentSchema = z.object({
  heroTitle: z.string().trim().min(5).max(140),
  heroDescription: z.string().trim().min(20).max(1000),
  introduction: z.string().trim().min(20).max(2000),
  whenToConsult: z.string().trim().min(20).max(2000),
  evaluationDetails: z.string().trim().min(20).max(2000),
  sessionDetails: z.string().trim().min(20).max(2000),
  disclaimer: z.string().trim().min(20).max(1000),
  areas: specialtyAreaListSchema.min(1),
  faqs: specialtyFaqListSchema.min(1),
});

const specialtyWriteSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(1000),
  heroTitle: z.string().trim().max(140).default(""),
  heroDescription: z.string().trim().max(1000).default(""),
  introduction: z.string().trim().max(2000).default(""),
  whenToConsult: z.string().trim().max(2000).default(""),
  evaluationDetails: z.string().trim().max(2000).default(""),
  sessionDetails: z.string().trim().max(2000).default(""),
  disclaimer: z.string().trim().max(1000).default(""),
  areas: specialtyDraftAreaListSchema.default([]).transform((items) =>
    items.filter((item) => item.title || item.description),
  ),
  faqs: specialtyDraftFaqListSchema.default([]).transform((items) =>
    items.filter((item) => item.question || item.answer),
  ),
  isPublished: z.boolean(),
});

function validatePageContent(
  data: z.output<typeof specialtyWriteSchema>,
  context: z.RefinementCtx,
) {
  const parsedContent = specialtyPageContentSchema.safeParse(data);
  if (parsedContent.success) return;

  for (const issue of parsedContent.error.issues) {
    context.addIssue({
      code: "custom",
      path: issue.path,
      message: issue.message,
    });
  }
}

export const specialtyCreateSchema = specialtyWriteSchema.superRefine(validatePageContent);
export const specialtyUpdateSchema = specialtyWriteSchema.superRefine((data, context) => {
  if (data.isPublished) validatePageContent(data, context);
});

export type SpecialtyArea = z.infer<typeof specialtyAreaSchema>;
export type SpecialtyFaq = z.infer<typeof specialtyFaqSchema>;
export type SpecialtyPageContent = z.infer<typeof specialtyPageContentSchema>;
