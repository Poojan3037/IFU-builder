import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

import { mailer } from "@/server/services/mail";
import { resetPasswordEmail } from "@/server/services/mail/templates";

import { prisma } from "./prisma";

/** FR-AUTH-06: reset links expire after 1 hour (and Better Auth deletes the token on use, so they are single-use). */
const RESET_TOKEN_TTL_SECONDS = 60 * 60;

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Email verification is not in use (FR-AUTH-03 deferred): every user can log in and export.
    requireEmailVerification: false,
    resetPasswordTokenExpiresIn: RESET_TOKEN_TTL_SECONDS,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await mailer.send(resetPasswordEmail(user, url));
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    },
  },
  user: {
    additionalFields: {
      companyName: { type: "string", required: false },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
