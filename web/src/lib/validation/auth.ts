import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(1, { error: "L'adresse e-mail est obligatoire." })
  .email({ error: "Adresse e-mail invalide." });

const password = z
  .string()
  .min(8, { error: "Le mot de passe doit contenir au moins 8 caractères." });

export const LoginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Le mot de passe est obligatoire." }),
});

export const SignupSchema = z.object({
  firstName: z.string().trim().min(1, { error: "Le prénom est obligatoire." }),
  lastName: z.string().trim().min(1, { error: "Le nom est obligatoire." }),
  companyName: z
    .string()
    .trim()
    .min(1, { error: "Le nom de l'entreprise est obligatoire." }),
  jobTitle: z.string().trim().min(1, { error: "La fonction est obligatoire." }),
  email,
  password,
  accessCode: z.string().min(1, { error: "Le code d'accès est obligatoire." }),
});

export const ForgotPasswordSchema = z.object({
  email,
});

export const ResetPasswordSchema = z.object({
  password,
});
