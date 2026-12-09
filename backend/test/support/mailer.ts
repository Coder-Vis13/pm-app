import type { Mail, Mailer } from "../../src/lib/mailer";

/** A Mailer that records what it was asked to send instead of sending it. */
export function recordingMailer(): Mailer & { sent: Mail[] } {
  const sent: Mail[] = [];
  return {
    sent,
    async send(mail) {
      sent.push(mail);
    },
  };
}

/** A Mailer whose every send fails, as when the email provider refuses. */
export function failingMailer(): Mailer {
  return {
    async send() {
      throw new Error("provider refused the message");
    },
  };
}
