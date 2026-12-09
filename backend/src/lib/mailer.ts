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

/** Sends over SMTP: the local Mailpit in development (the Brevo adapter is separate). */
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

/** The Mailer the environment selects; today only SMTP, which defaults to local Mailpit. */
export function mailerFromEnv(env: NodeJS.ProcessEnv = process.env): Mailer {
  return smtpMailer({
    host: env.SMTP_HOST ?? "127.0.0.1",
    port: Number(env.SMTP_PORT ?? 54325),
    from: env.MAIL_FROM ?? "PM App <no-reply@pm-app.invalid>",
  });
}
