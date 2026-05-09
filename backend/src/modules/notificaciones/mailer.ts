/**
 * Mailer — abstracción sobre Nodemailer.
 *
 * En desarrollo (MAIL_ENABLED=false) usamos un transport "dryRun" que solo loguea
 * los correos, lo que permite desarrollar sin un SMTP real.
 */
import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../../config/env';

let transporterInstance: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporterInstance) return transporterInstance;

  if (!env.MAIL_ENABLED) {
    transporterInstance = nodemailer.createTransport({
      jsonTransport: true, // produce un mensaje serializado (no envía)
    });
  } else {
    transporterInstance = nodemailer.createTransport({
      host: env.MAIL_HOST,
      port: env.MAIL_PORT,
      secure: env.MAIL_SECURE,
      auth:
        env.MAIL_USER && env.MAIL_PASSWORD
          ? { user: env.MAIL_USER, pass: env.MAIL_PASSWORD }
          : undefined,
    });
  }
  return transporterInstance;
}

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendMail(msg: MailMessage): Promise<{ accepted: boolean }> {
  const transporter = getTransporter();
  try {
    const info = await transporter.sendMail({
      from: env.MAIL_FROM,
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
      text: msg.text ?? msg.html.replace(/<[^>]+>/g, ''),
    });

    if (!env.MAIL_ENABLED) {
      console.log(`📨 [DRY-RUN] Correo simulado a ${msg.to} — "${msg.subject}"`);
    } else {
      console.log(`📧 Correo enviado a ${msg.to} (${info.messageId})`);
    }
    return { accepted: true };
  } catch (err) {
    console.error('❌ Error enviando correo:', err);
    return { accepted: false };
  }
}

export async function verifyMailer(): Promise<boolean> {
  if (!env.MAIL_ENABLED) return true;
  try {
    await getTransporter().verify();
    return true;
  } catch {
    return false;
  }
}
