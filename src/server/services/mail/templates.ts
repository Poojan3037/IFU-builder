import "server-only";

import type { MailMessage } from "./index";

interface Recipient {
  name: string;
  email: string;
}

const SIGN_OFF = "\n\n— Smart IFU Builder\nIf you didn't request this, you can ignore this email.";

export const resetPasswordEmail = (user: Recipient, url: string): MailMessage => ({
  to: user.email,
  subject: "Reset your Smart IFU Builder password",
  text: `Hi ${user.name},\n\nUse this link to set a new password. It works once and expires in 1 hour:\n\n${url}${SIGN_OFF}`,
});
