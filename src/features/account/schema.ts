import { z } from "zod";

/** The user retypes their email to confirm a permanent, irreversible deletion. */
export const deleteAccountSchema = z.object({
  confirmEmail: z.string().trim().min(1, "Type your email address to confirm").max(254),
});

export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
