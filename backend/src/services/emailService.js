import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const PURPOSE_META = {
  register: {
    subject: "Verify your Prashnottari account",
    heading: "Complete your registration",
    intro: "Enter the 6-digit verification code below to finish creating your Prashnottari account.",
  },
  login: {
    subject: "Your Prashnottari sign-in verification code",
    heading: "Confirm your sign-in",
    intro: "Enter the 6-digit verification code below to sign in to your Prashnottari account.",
  },
  reset: {
    subject: "Reset your Prashnottari password",
    heading: "Password recovery code",
    intro: "Use the 6-digit recovery code below to reset your Prashnottari password.",
  },
};

let cachedTransporter = null;

/** Check whether SMTP credentials are configured in environment variables. */
export function isEmailConfigured() {
  return Boolean(env.smtpHost || env.smtpService || (env.smtpUser && env.smtpPass));
}

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const auth = env.smtpUser && env.smtpPass ? { user: env.smtpUser, pass: env.smtpPass } : undefined;
  const transportOptions = env.smtpHost
    ? { host: env.smtpHost, port: env.smtpPort, secure: env.smtpSecure, ...(auth ? { auth } : {}) }
    : { service: env.smtpService || "gmail", auth };

  cachedTransporter = nodemailer.createTransport(transportOptions);
  return cachedTransporter;
}

/** Send a 6-digit verification or recovery code email, or log a dev preview when SMTP is unset. */
export async function sendVerificationCodeEmail({ to, name, code, purpose }) {
  const meta = PURPOSE_META[purpose] || PURPOSE_META.login;
  const greeting = name ? `Hi ${name},` : "Hi,";

  if (!isEmailConfigured()) {
    if (env.isProd) {
      const err = new Error("Email delivery is not configured on the server.");
      err.status = 503;
      throw err;
    }

    console.info(`\n[DEV EMAIL] To: ${to} | Purpose: ${purpose} | Code: ${code}\n`);
    return { delivery: "dev", devCode: code };
  }

  const text = [
    greeting,
    "",
    meta.intro,
    "",
    `Verification code: ${code}`,
    "",
    "This code expires in 10 minutes. If you did not request this, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #0f172a;">
      <h2 style="margin: 0 0 12px; font-size: 20px; color: #1e293b;">${meta.heading}</h2>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.5; color: #475569;">${greeting}<br/>${meta.intro}</p>
      <div style="margin: 20px 0; padding: 16px; border-radius: 12px; background: #eef2ff; border: 1px solid #c7d2fe; text-align: center;">
        <span style="font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #4338ca;">${code}</span>
      </div>
      <p style="margin: 0; font-size: 12px; color: #64748b;">This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>
    </div>
  `;

  try {
    await getTransporter().sendMail({
      from: env.smtpFrom,
      to,
      subject: meta.subject,
      text,
      html,
    });
    return { delivery: "email" };
  } catch (err) {
    console.error("Email delivery failed:", err.message);
    const mailErr = new Error("Could not send verification email. Check SMTP settings.");
    mailErr.status = 502;
    throw mailErr;
  }
}
