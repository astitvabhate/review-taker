import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and dashes only.");

export const restaurantSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  googleReviewUrl: z.url(),
  placeId: z.string().trim().max(120).optional().or(z.literal("")),
  isActive: z
    .union([z.boolean(), z.string(), z.undefined()])
    .transform((value) => value === true || value === "true" || value === "on")
});

export const reviewRequestSchema = z.object({
  slug: slugSchema,
  rating: z.coerce.number().int().min(1).max(5),
  userNotes: z.string().trim().max(600).optional().or(z.literal(""))
});
