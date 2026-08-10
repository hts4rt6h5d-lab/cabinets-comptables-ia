import { describe, expect, it } from "vitest";
import { ForgotPasswordSchema, LoginSchema, ResetPasswordSchema, SignupSchema } from "./auth";

describe("SignupSchema", () => {
  const validPayload = {
    firstName: "Alice",
    lastName: "Dupont",
    companyName: "BâtiVert Rénovation",
    jobTitle: "Dirigeante",
    email: "alice@batvert.fr",
    password: "un-mot-de-passe-solide",
    accessCode: "le-bon-code",
  };

  it("accepts a complete, valid sign-up payload", () => {
    expect(SignupSchema.safeParse(validPayload).success).toBe(true);
  });

  it("rejects a blank access code", () => {
    expect(SignupSchema.safeParse({ ...validPayload, accessCode: "" }).success).toBe(false);
  });

  it("rejects a password shorter than 8 characters", () => {
    const result = SignupSchema.safeParse({ ...validPayload, password: "short" });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email address", () => {
    const result = SignupSchema.safeParse({ ...validPayload, email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("rejects a blank company name — every account must belong to an organization", () => {
    const result = SignupSchema.safeParse({ ...validPayload, companyName: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects a blank first or last name", () => {
    expect(SignupSchema.safeParse({ ...validPayload, firstName: "" }).success).toBe(false);
    expect(SignupSchema.safeParse({ ...validPayload, lastName: "   " }).success).toBe(false);
  });

  it("trims whitespace from name fields", () => {
    const result = SignupSchema.safeParse({ ...validPayload, firstName: "  Alice  " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.firstName).toBe("Alice");
  });
});

describe("LoginSchema", () => {
  it("accepts a valid email/password pair", () => {
    expect(LoginSchema.safeParse({ email: "a@b.fr", password: "anything" }).success).toBe(true);
  });

  it("rejects a missing password without leaking why the email itself might be wrong", () => {
    const result = LoginSchema.safeParse({ email: "a@b.fr", password: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a malformed email", () => {
    expect(LoginSchema.safeParse({ email: "not-an-email", password: "anything" }).success).toBe(false);
  });
});

describe("ForgotPasswordSchema / ResetPasswordSchema", () => {
  it("requires a valid email for the reset request", () => {
    expect(ForgotPasswordSchema.safeParse({ email: "a@b.fr" }).success).toBe(true);
    expect(ForgotPasswordSchema.safeParse({ email: "nope" }).success).toBe(false);
  });

  it("enforces the same minimum password length on reset as on sign-up", () => {
    expect(ResetPasswordSchema.safeParse({ password: "short" }).success).toBe(false);
    expect(ResetPasswordSchema.safeParse({ password: "un-mot-de-passe-solide" }).success).toBe(true);
  });
});
