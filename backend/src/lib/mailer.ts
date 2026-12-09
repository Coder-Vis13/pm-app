import nodemailer from "nodemailer";

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

/** Sends one email; rejects if it could not be handed to the provider. */
export interface Mailer {
  send(mail: Mail): Promise<void>;
}

/** Sends over SMTP: the local Mailpit in development (see brevoMailer for production). */
export function smtpMailer(options: { host: string; port: number; from: string }): Mailer {
  const transport = nodemailer.createTransport({
    host: options.host,
    port: options.port,
    secure: false,
    ignoreTLS: true,
  });
  return {
    async send(mail) {
      await transport.sendMail({ from: options.from, ...mail });
    },
  };
}

const BREVO_SEND_URL = "https://api.brevo.com/v3/smtp/email";

/**
 * Sends through Brevo's transactional HTTP API (Render's free tier blocks SMTP).
 * The sender is the app-only address verified in Brevo, shown as "Flowsight".
 * Errors never include the API key.
 */
export function brevoMailer(options: {
  apiKey: string;
  senderEmail: string;
  fetch?: typeof fetch;
}): Mailer {
  const doFetch = options.fetch ?? fetch;
  return {
    async send(mail) {
      let response: Response;
      try {
        response = await doFetch(BREVO_SEND_URL, {
          method: "POST",
          headers: {
            "api-key": options.apiKey,
            "content-type": "application/json",
            accept: "application/json",
          },
          body: JSON.stringify({
            sender: { name: "Flowsight", email: options.senderEmail },
            to: [{ email: mail.to }],
            subject: mail.subject,
            textContent: mail.text,
          }),
        });
      } catch {
        throw new Error("Brevo send failed: network error");
      }
      if (!response.ok) {
        throw new Error(`Brevo refused the message (HTTP ${response.status})`);
      }
    },
  };
}

/**
 * The Mailer the environment selects. MAIL_PROVIDER=brevo uses Brevo's HTTP API
 * (BREVO_API_KEY, BREVO_SENDER_EMAIL); anything else is SMTP, defaulting to local Mailpit.
 */
export function mailerFromEnv(env: NodeJS.ProcessEnv = process.env): Mailer {
  if (env.MAIL_PROVIDER === "brevo") {
    if (!env.BREVO_API_KEY) throw new Error("MAIL_PROVIDER=brevo requires BREVO_API_KEY");
    if (!env.BREVO_SENDER_EMAIL) throw new Error("MAIL_PROVIDER=brevo requires BREVO_SENDER_EMAIL");
    return brevoMailer({ apiKey: env.BREVO_API_KEY, senderEmail: env.BREVO_SENDER_EMAIL });
  }
  return smtpMailer({
    host: env.SMTP_HOST ?? "127.0.0.1",
    port: Number(env.SMTP_PORT ?? 54325),
    from: env.MAIL_FROM ?? "PM App <no-reply@pm-app.invalid>",
  });
}
