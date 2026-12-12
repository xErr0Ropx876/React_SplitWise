const nodemailer = require('nodemailer');
const { ApiError } = require('../utils/apiResponse');

const isBrevoConfigured = () => Boolean(process.env.BREVO_API_KEY);

const isSmtpConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const createTransporter = () => {
  if (!isSmtpConfigured()) {
    return null;
  }
  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : port === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const getFromAddress = () =>
  process.env.EMAIL_FROM ||
  process.env.SMTP_FROM ||
  `SplitWise+ <${process.env.SMTP_USER || 'noreply@splitwiseplus.local'}>`;

const parseSenderObject = () => {
  const raw = getFromAddress().replace(/"/g, '').trim();
  const match = raw.match(/^(.*)<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim() || 'SplitWise+',
      email: match[2].trim(),
    };
  }
  return {
    name: 'SplitWise+',
    email: raw,
  };
};

const sendViaBrevo = async ({ to, subject, html, text }) => {
  const sender = parseSenderObject();
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Brevo API ${response.status}: ${errBody}`);
  }

  const data = await response.json();
  return { delivered: true, messageId: data.messageId };
};

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const sendEmail = async ({ to, subject, html, text }) => {
  if (isBrevoConfigured()) {
    return sendViaBrevo({ to, subject, html, text });
  }

  const transporter = createTransporter();
  if (!transporter) {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[Email Fallback] To: ${to} | Subject: ${subject}`);
    }
    return { delivered: false, reason: 'SMTP not configured' };
  }

  const info = await transporter.sendMail({
    from: getFromAddress(),
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, messageId: info.messageId };
};

const buildVerificationEmailHtml = ({ name, otp, expiryMinutes }) => {
  const safeName = escapeHtml(name);
  const safeOtp = escapeHtml(otp);
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your SplitWise+ Account</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5,#0d9488);padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.3px;">Welcome to SplitWise+</h1>
              <p style="margin:6px 0 0;color:#e0e7ff;font-size:13px;">Smart Expense Splitting &amp; Group Financial Management</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hello <strong>${safeName}</strong>,</p>
              <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">
                Thank you for joining <strong>SplitWise+</strong>. To secure your account and start managing shared expenses, verify your email address using the following code:
              </p>
              <div style="margin:24px 0;padding:20px;background-color:#f1f5f9;border-radius:12px;text-align:center;border:1px dashed #cbd5e1;">
                <span style="display:inline-block;font-size:32px;font-weight:800;letter-spacing:8px;color:#4f46e5;font-family:'Courier New',monospace;">${safeOtp}</span>
              </div>
              <p style="margin:0 0 12px;font-size:14px;color:#475569;">
                This verification code expires in <strong>${expiryMinutes} minutes</strong> and can only be used once.
              </p>
              <p style="margin:0;font-size:13px;color:#64748b;">
                If you did not request this account, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;">
                SplitWise+ — Smart Expense Splitting &amp; Group Financial Management.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const buildWelcomeEmailHtml = ({ name, frontendUrl }) => {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(frontendUrl);
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to SplitWise+</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5,#0d9488);padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">Your Account is Verified!</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hello <strong>${safeName}</strong>,</p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
                Your email has been successfully verified. Welcome to <strong>SplitWise+</strong> — your hub for splitting bills in INR, tracking group balances, and simplifying settlements.
              </p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">
                You can now create expense groups, invite friends or roommates, and analyze your shared spending in real time.
              </p>
              <div style="text-align:center;margin:24px 0;">
                <a href="${safeUrl}/dashboard" style="display:inline-block;padding:12px 28px;background-color:#4f46e5;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;font-size:14px;">
                  Open SplitWise+ Dashboard
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;">
                SplitWise+ — Smart Expense Splitting &amp; Group Financial Management.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const sendVerificationEmail = async ({ to, name, otp, expiryMinutes = 10 }) => {
  const subject = 'Verify your SplitWise+ Account';
  const text = `Hello ${name},\n\nThank you for joining SplitWise+. Your verification code is: ${otp}\n\nThis code expires in ${expiryMinutes} minutes.\n\nSplitWise+ — Smart Expense Splitting & Group Financial Management.`;
  const html = buildVerificationEmailHtml({ name, otp, expiryMinutes });

  if (isBrevoConfigured()) {
    try {
      return await sendViaBrevo({ to, subject, html, text });
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') {
        console.error('[Brevo Verification Error]', err.message);
      }
      throw new ApiError(
        502,
        'Failed to send verification email. Please check your email address or try resending.'
      );
    }
  }

  const transporter = createTransporter();
  if (!transporter) {
    throw new ApiError(
      503,
      'Email service is not configured. Please configure SMTP settings to send verification emails.'
    );
  }

  try {
    const info = await transporter.sendMail({
      from: getFromAddress(),
      to,
      subject,
      text,
      html,
    });
    return { delivered: true, messageId: info.messageId };
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[Email Verification Error]', err.message);
    }
    throw new ApiError(
      502,
      'Failed to send verification email. Please check your email address or try resending.'
    );
  }
};

const sendWelcomeEmail = async ({ to, name }) => {
  const frontendUrl = process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';
  const subject = 'Welcome to SplitWise+!';
  const text = `Hello ${name},\n\nYour SplitWise+ account is verified! You can now create groups and track shared expenses at ${frontendUrl}/dashboard.\n\nSplitWise+`;
  const html = buildWelcomeEmailHtml({ name, frontendUrl });

  if (isBrevoConfigured()) {
    try {
      return await sendViaBrevo({ to, subject, html, text });
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') {
        console.error('[Brevo Welcome Error]', err.message);
      }
      return { delivered: false, reason: err.message };
    }
  }

  const transporter = createTransporter();
  if (!transporter) {
    return { delivered: false, reason: 'SMTP not configured' };
  }
  try {
    const info = await transporter.sendMail({
      from: getFromAddress(),
      to,
      subject,
      text,
      html,
    });
    return { delivered: true, messageId: info.messageId };
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[Welcome Email Error]', err.message);
    }
    return { delivered: false, reason: err.message };
  }
};

const buildGroupInvitationEmailHtml = ({ groupName, inviterName, inviteUrl }) => {
  const safeGroup = escapeHtml(groupName);
  const safeInviter = escapeHtml(inviterName || 'A SplitWise+ user');
  const safeUrl = escapeHtml(inviteUrl);
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Group Invitation — SplitWise+</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5,#0d9488);padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.3px;">SplitWise+</h1>
              <p style="margin:6px 0 0;color:#e0e7ff;font-size:13px;">You've been invited to split expenses together</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
                <strong>${safeInviter}</strong> has invited you to join an expense-sharing group on <strong>SplitWise+</strong>:
              </p>
              <div style="margin:20px 0;padding:18px 20px;background-color:#f1f5f9;border-radius:12px;border-left:4px solid #4f46e5;">
                <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:0.8px;color:#64748b;font-weight:600;">Group Name</p>
                <p style="margin:4px 0 0;font-size:20px;font-weight:700;color:#0f172a;">${safeGroup}</p>
              </div>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#475569;">
                Track shared bills in INR, view real-time balances, and simplify settlements effortlessly.
              </p>
              <div style="text-align:center;margin:24px 0;">
                <a href="${safeUrl}" style="display:inline-block;padding:13px 30px;background-color:#4f46e5;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;font-size:15px;">
                  Accept Invitation
                </a>
              </div>
              <p style="margin:20px 0 0;font-size:12px;color:#64748b;word-break:break-all;">
                Or paste this link into your browser:<br />
                <a href="${safeUrl}" style="color:#4f46e5;text-decoration:underline;">${safeUrl}</a>
              </p>
              <p style="margin:14px 0 0;font-size:12px;color:#94a3b8;">
                This invitation link expires in 7 days.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;">
                SplitWise+ — Smart Expense Splitting &amp; Group Financial Management.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const sendGroupInvitationEmail = async ({ to, groupName, inviterName, inviteUrl }) => {
  return sendEmail({
    to,
    subject: `You're invited to join "${groupName}" on SplitWise+`,
    text: `${inviterName || 'Someone'} invited you to join "${groupName}" on SplitWise+.\n\nAccept your invitation here (valid for 7 days): ${inviteUrl}\n\nSplitWise+ — Smart Expense Splitting & Group Financial Management.`,
    html: buildGroupInvitationEmailHtml({ groupName, inviterName, inviteUrl }),
  });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendWelcomeEmail,
  sendGroupInvitationEmail,
  isSmtpConfigured,
  isBrevoConfigured,
};
