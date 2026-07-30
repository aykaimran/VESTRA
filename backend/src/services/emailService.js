/**
 * Nodemailer email service. Creates a single transporter and exposes
 * a simple sendMail helper used by the password reset flow.
 */

import nodemailer from "nodemailer";
import config from "../config/config.js";

const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.port === 465,
  auth: {
    user: config.email.user,
    pass: config.email.pass,
  },
});

export async function sendPasswordResetEmail(to, name, secret) {
  const subject = "Reset Your VESTRA Password";
  const expiryMinutes = config.auth.resetPassword.expiryMinutes || 60;
  const resetPath = config.auth.resetPassword.routePath || "/reset-password";
  const resetLink = `${config.server.clientOrigin}${resetPath}?secret=${secret}&email=${encodeURIComponent(to)}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Password</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background-color: #f7f7f8;
          color: #1a1a2e;
          line-height: 1.6;
          padding: 40px 20px;
        }
        .container {
          max-width: 520px;
          margin: 0 auto;
          background-color: #ffffff;
          border-radius: 16px;
          padding: 48px 40px 40px 40px;
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
        }
        .header {
          text-align: center;
          margin-bottom: 32px;
        }
        .header h1 {
          font-size: 24px;
          font-weight: 600;
          letter-spacing: -0.3px;
          color: #1a1a2e;
        }
        .header p {
          font-size: 15px;
          color: #6b7280;
          margin-top: 6px;
        }
        .divider {
          height: 1px;
          background: #e5e7eb;
          margin: 24px 0;
        }
        .greeting {
          font-size: 16px;
          color: #1a1a2e;
          margin-bottom: 16px;
        }
        .greeting strong {
          font-weight: 600;
        }
        .message {
          font-size: 15px;
          color: #374151;
          margin-bottom: 24px;
        }
        .button-container {
          text-align: center;
          margin: 28px 0 20px 0;
        }
        .reset-button {
          display: inline-block;
          background-color: #1a1a2e;
          color: #ffffff !important;
          text-decoration: none;
          font-weight: 600;
          font-size: 16px;
          padding: 14px 40px;
          border-radius: 8px;
          letter-spacing: 0.2px;
          transition: background-color 0.2s ease;
          border: none;
          cursor: pointer;
        }
        .reset-button:hover {
          background-color: #2d2d4a;
        }
        .fallback-section {
          margin-top: 24px;
          padding-top: 20px;
          border-top: 1px solid #f3f4f6;
        }
        .fallback-label {
          font-size: 13px;
          color: #6b7280;
          text-align: center;
          margin-bottom: 10px;
        }
        .link-box {
          background-color: #f3f4f6;
          border-radius: 8px;
          padding: 14px 18px;
          font-size: 13px;
          color: #1a1a2e;
          word-break: break-all;
          font-family: 'SF Mono', 'Menlo', 'Monaco', 'Courier New', monospace;
          user-select: all;
          border: 1px solid #e5e7eb;
          cursor: text;
          line-height: 1.5;
        }
        .link-box span {
          display: block;
        }
        .copy-note {
          font-size: 12px;
          color: #6b7280;
          text-align: center;
          margin-top: 8px;
        }
        .expiry-note {
          font-size: 14px;
          color: #6b7280;
          text-align: center;
          background: #f9fafb;
          padding: 10px 16px;
          border-radius: 8px;
          margin: 20px 0 24px 0;
        }
        .expiry-note strong {
          color: #1a1a2e;
          font-weight: 600;
        }
        .footer {
          text-align: center;
          font-size: 13px;
          color: #9ca3af;
          margin-top: 32px;
          padding-top: 20px;
          border-top: 1px solid #f3f4f6;
        }
        .footer .brand {
          font-weight: 500;
          color: #6b7280;
        }
        .footer .helper {
          margin-top: 6px;
          font-size: 12px;
        }
        .ignore-note {
          font-size: 14px;
          color: #4b5563;
          text-align: center;
          margin-top: 16px;
        }
        @media (max-width: 480px) {
          .container {
            padding: 32px 20px 28px 20px;
          }
          .header h1 {
            font-size: 20px;
          }
          .reset-button {
            padding: 12px 28px;
            font-size: 15px;
            width: 100%;
          }
          .link-box {
            font-size: 12px;
            padding: 12px 14px;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Reset Your Password</h1>
          <p>Secure your VESTRA account</p>
        </div>

        <div class="divider"></div>

        <div class="greeting">
          Hello <strong>${name || "User"}</strong>,
        </div>

        <div class="message">
          We received a request to reset the password for your VESTRA account. Click the button below to set a new password.
        </div>

        <div class="button-container">
          <a href="${resetLink}" class="reset-button">Reset Password</a>
        </div>

        <div class="fallback-section">
          <div class="fallback-label">
            If the button doesn't work, copy and paste this link into your browser:
          </div>
          <div class="link-box">
            <span>${resetLink}</span>
          </div>
          <div class="copy-note">
            Select the full link, copy it, and paste it into your browser's address bar.
          </div>
        </div>

        <div class="expiry-note">
          This link will expire in <strong>${expiryMinutes} minutes</strong>.
        </div>

        <div class="divider"></div>

        <div class="ignore-note">
          If you did not request this password reset, please ignore this email.<br>
          No changes have been made to your account.
        </div>

        <div class="footer">
          <div class="brand">VESTRA — Premium Clothing</div>
          <div class="helper">This is an automated message. Please do not reply.</div>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Reset Your Password

    Hello ${name || "User"},

    We received a request to reset the password for your VESTRA account.

    Click the link below to reset your password:
    ${resetLink}

    If the link doesn't work, copy it and paste it into your browser.

    This link will expire in ${expiryMinutes} minutes.

    If you did not request this, please ignore this email. No changes have been made to your account.

    ---
    VESTRA — Premium Clothing
  `;

  await transporter.sendMail({
    from: config.email.from,
    to,
    subject,
    html,
    text,
  });
}

export async function sendMail(to, subject, html, text = null) {
  await transporter.sendMail({
    from: config.email.from,
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]+>/g, ""),
  });
}