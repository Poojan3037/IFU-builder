import "server-only";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

/** Outgoing email behind a narrow interface; a real provider (Resend / SES ap-south-1 / SMTP) slots in here. */
export interface Mailer {
  send: (message: MailMessage) => Promise<void>;
}

/**
 * Development mailer: writes the message (including any links) to the server log instead of sending it.
 * No email provider is approved yet (REQUIREMENTS D9), so this is the only adapter.
 */
const consoleMailer: Mailer = {
  send: async ({ to, subject, text }) => {
    console.info(`\n──── email (console mailer) ────\nTo: ${to}\nSubject: ${subject}\n\n${text}\n────────────────────────────────\n`);
  },
};

export const mailer: Mailer = consoleMailer;
