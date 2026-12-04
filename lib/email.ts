import nodemailer from 'nodemailer';

type EmailDetail = {
  label: string;
  value: string;
};

type NotificationEmail = {
  to: string;
  recipientName?: string | null;
  subject: string;
  heading: string;
  message: string;
  details: EmailDetail[];
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export async function sendNotificationEmail(email: NotificationEmail) {
  const gmailUser = process.env.GMAIL_USER;
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailAppPassword) {
    throw new Error('GMAIL_USER and GMAIL_APP_PASSWORD must be configured to send email');
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailAppPassword.replace(/\s/g, ''),
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  const name = email.recipientName?.trim() || 'there';
  const detailRows = email.details
    .map(
      ({ label, value }) =>
        `<tr><td style="padding:12px 0;color:#a8b7b0;border-bottom:1px solid #28443c">${escapeHtml(label)}</td><td style="padding:12px 0;color:#f2ecdd;text-align:right;border-bottom:1px solid #28443c">${escapeHtml(value)}</td></tr>`
    )
    .join('');
  const textDetails = email.details.map(({ label, value }) => `${label}: ${value}`).join('\n');

  await transporter.sendMail({
    from: `"Meridian" <${gmailUser}>`,
    to: email.to,
    subject: email.subject,
    text: `Meridian\n\n${email.heading}\n\nHi ${name},\n${email.message}\n\n${textDetails}\n\nIf you did not make this request, contact our support team.`,
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 12px;background:#0b1f1b;font-family:Arial,Helvetica,sans-serif;color:#f2ecdd">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#102822;border:1px solid #385347;border-radius:16px">
      <tr><td style="padding:28px 32px;border-bottom:1px solid #385347">
        <p style="margin:0;color:#e0be6e;font-size:12px;font-weight:bold;letter-spacing:3px">MERIDIAN</p>
        <h1 style="margin:20px 0 0;font-size:24px;line-height:1.3;color:#f2ecdd">${escapeHtml(email.heading)}</h1>
      </td></tr>
      <tr><td style="padding:28px 32px">
        <p style="margin:0 0 12px;font-size:15px">Hi ${escapeHtml(name)},</p>
        <p style="margin:0 0 24px;color:#c1cec8;font-size:14px;line-height:1.7">${escapeHtml(email.message)}</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${detailRows}</table>
        <p style="margin:24px 0 0;color:#a8b7b0;font-size:12px;line-height:1.6">If you did not make this request, please contact our support team.</p>
      </td></tr>
      <tr><td style="padding:18px 32px;border-top:1px solid #385347;color:#82948c;font-size:11px">© ${new Date().getFullYear()} Meridian. This is an automated account notification.</td></tr>
    </table>
  </body>
</html>`,
  });
}
