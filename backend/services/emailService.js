const nodemailer = require('nodemailer');

const isEmailConfigured = () => {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
};

const createTransporter = () => {
  if (!isEmailConfigured()) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.log(`[Email Fallback] To: ${to} | Subject: ${subject}`);
    if (text) console.log(`[Email Text] ${text}`);
    return { sent: false, fallback: true };
  }

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'AgriGrade <noreply@agrigrade.local>',
    to,
    subject,
    text,
    html,
  });

  return { sent: true, messageId: info.messageId };
};

module.exports = { sendEmail, isEmailConfigured };
