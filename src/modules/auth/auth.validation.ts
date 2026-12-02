/* ⚗️ Project SENKU · EventHive — auth request schemas (Zod) */
import { z } from "zod";

const emailField = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .email("Must be a valid email address")
  .max(255, "Email must be at most 255 characters");

export const signupSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  email: emailField,
  password: z
    .string({ error: "Password is required" })
    .min(6, "Password must be at least 6 characters")
    .max(72, "Password must be at most 72 characters"),
  role: z
    .enum(["attendee", "organizer"], { error: "Role must be either attendee or organizer" })
    .default("attendee"),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});
