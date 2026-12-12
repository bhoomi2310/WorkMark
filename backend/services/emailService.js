import nodemailer from 'nodemailer';

let transporterOverride = null;

export const setEmailTransporterOverride = (fnOrTransporter) => {
  transporterOverride = fnOrTransporter || null;
};

export const isSmtpConfigured = () => {
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.SMTP_FROM
  );
};

export const getSmtpConfigSummary = () => ({
  configured: isSmtpConfigured(),
  host: process.env.SMTP_HOST || null,
  port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : null,
  secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
  from: process.env.SMTP_FROM || null,
});

const createTransporter = () => {
  if (transporterOverride) return transporterOverride;
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = String(process.env.SMTP_SECURE).toLowerCase() === 'true' || port === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

/**
 * Send a transactional email via SMTP.
 * Never throws or fabricates delivery success: returns honest status { delivered, status, detail, sentAt }.
 */
export async function sendEmail({ to, subject, text, html, template = 'generic' }) {
  if (!transporterOverride && !isSmtpConfigured()) {
    const warning = 'SMTP not configured, email not sent';
    console.warn(`[EmailService] ${warning} (template=${template}, to=${to})`);
    return {
      delivered: false,
      status: 'not_configured',
      detail: warning,
      sentAt: null,
    };
  }

  try {
    const transporter = createTransporter();
    const from = process.env.SMTP_FROM || 'WorkMark <no-reply@workmark.local>';
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });

    const sentAt = new Date();
    console.log(`[EmailService] Sent email (template=${template}, to=${to}, messageId=${info?.messageId || 'ok'})`);
    return {
      delivered: true,
      status: 'sent',
      detail: info?.messageId || 'Accepted by SMTP server',
      sentAt,
    };
  } catch (err) {
    console.error(
      `[EmailService] Failed sending email (template=${template}, to=${to}): ${err.message}`
    );
    return {
      delivered: false,
      status: 'failed',
      detail: err.message || 'SMTP send failed',
      sentAt: null,
    };
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildInterviewSlotsAvailableEmail({
  candidateName,
  interviewerName,
  taskTitle,
  bookingUrl,
  notes,
}) {
  const safeName = escapeHtml(candidateName || 'there');
  const safeInterviewer = escapeHtml(interviewerName || 'A hiring reviewer');
  const safeTask = escapeHtml(taskTitle || 'your coding assessment');
  const safeNotes = notes ? escapeHtml(notes) : '';

  return {
    template: 'interview_slots_available',
    subject: `WorkMark: Interview times are ready to book`,
    text: [
      `Hi ${candidateName || 'there'},`,
      '',
      `${interviewerName || 'A hiring reviewer'} invited you to schedule an interview${taskTitle ? ` regarding "${taskTitle}"` : ''}.`,
      notes ? `Note: ${notes}` : null,
      '',
      `Pick an open time that works for you: ${bookingUrl}`,
      '',
      '— WorkMark',
    ]
      .filter(Boolean)
      .join('\n'),
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#14191F;line-height:1.5">
        <h2 style="margin-bottom:8px;">Interview times are ready to book</h2>
        <p>Hi ${safeName},</p>
        <p><strong>${safeInterviewer}</strong> invited you to schedule a conversation${taskTitle ? ` about <strong>${safeTask}</strong>` : ''}.</p>
        ${safeNotes ? `<p style="background:#F7F6F2;padding:12px;border-radius:8px;">${safeNotes}</p>` : ''}
        <p style="margin:24px 0;">
          <a href="${escapeHtml(bookingUrl)}" style="background:#0F4C81;color:#FFFFFF;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;">Choose an interview time</a>
        </p>
        <p style="font-size:12px;color:#525C68;">Or copy this link: ${escapeHtml(bookingUrl)}</p>
      </div>
    `,
  };
}

export function buildInterviewConfirmedEmail({
  recipientName,
  otherPartyName,
  taskTitle,
  startTime,
  endTime,
  notes,
}) {
  const startLabel = new Date(startTime).toUTCString();
  const endLabel = new Date(endTime).toUTCString();

  return {
    template: 'interview_confirmed',
    subject: `WorkMark: Interview confirmed for ${startLabel}`,
    text: [
      `Hi ${recipientName || 'there'},`,
      '',
      `Your WorkMark interview with ${otherPartyName} is confirmed.`,
      taskTitle ? `Challenge: ${taskTitle}` : null,
      `Start: ${startLabel}`,
      `End: ${endLabel}`,
      notes ? `Details: ${notes}` : null,
      '',
      '— WorkMark',
    ]
      .filter(Boolean)
      .join('\n'),
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#14191F;line-height:1.5">
        <h2 style="margin-bottom:8px;">Interview confirmed</h2>
        <p>Hi ${escapeHtml(recipientName || 'there')},</p>
        <p>Your WorkMark interview with <strong>${escapeHtml(otherPartyName)}</strong> is confirmed.</p>
        <ul style="padding-left:18px;">
          ${taskTitle ? `<li><strong>Challenge:</strong> ${escapeHtml(taskTitle)}</li>` : ''}
          <li><strong>Starts:</strong> ${escapeHtml(startLabel)}</li>
          <li><strong>Ends:</strong> ${escapeHtml(endLabel)}</li>
        </ul>
        ${notes ? `<p style="background:#F7F6F2;padding:12px;border-radius:8px;">${escapeHtml(notes)}</p>` : ''}
      </div>
    `,
  };
}

export function buildAssessmentInviteEmail({
  candidateName,
  senderName,
  taskTitle,
  assessmentPlatform,
  inviteUrl,
  expiresAt,
  note,
}) {
  const expiryLabel = new Date(expiresAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const platformSuffix = assessmentPlatform ? ` (${assessmentPlatform})` : '';

  return {
    template: 'assessment_invite',
    subject: `WorkMark: Assessment invitation — ${taskTitle}${platformSuffix}`,
    text: [
      `Hi ${candidateName || 'there'},`,
      '',
      `${senderName || 'A hiring reviewer'} invited you to complete "${taskTitle}"${platformSuffix}.`,
      note ? `Note from reviewer: ${note}` : null,
      '',
      `Open your assessment link (expires ${expiryLabel}): ${inviteUrl}`,
      '',
      '— WorkMark',
    ]
      .filter(Boolean)
      .join('\n'),
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#14191F;line-height:1.5">
        <h2 style="margin-bottom:8px;">You’re invited to complete an assessment</h2>
        <p>Hi ${escapeHtml(candidateName || 'there')},</p>
        <p><strong>${escapeHtml(senderName || 'A hiring reviewer')}</strong> invited you to complete <strong>${escapeHtml(taskTitle)}</strong>${escapeHtml(platformSuffix)}.</p>
        ${note ? `<p style="background:#F7F6F2;padding:12px;border-radius:8px;">${escapeHtml(note)}</p>` : ''}
        <p style="margin:24px 0;">
          <a href="${escapeHtml(inviteUrl)}" style="background:#0F4C81;color:#FFFFFF;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;">Open assessment</a>
        </p>
        <p style="font-size:12px;color:#525C68;">This invite link expires on ${escapeHtml(expiryLabel)}.</p>
      </div>
    `,
  };
}

export function buildInviteExpiringSoonEmail({
  candidateName,
  taskTitle,
  inviteUrl,
  expiresAt,
}) {
  const expiryLabel = new Date(expiresAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return {
    template: 'invite_expiring_soon',
    subject: `Reminder: Your "${taskTitle}" challenge invite expires on ${expiryLabel}`,
    text: [
      `Hi ${candidateName || 'there'},`,
      '',
      `Friendly reminder that your invite to complete "${taskTitle}" on WorkMark expires on ${expiryLabel}.`,
      '',
      `Continue your submission here: ${inviteUrl}`,
      '',
      '— WorkMark',
    ].join('\n'),
    html: `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#14191F;line-height:1.5">
        <h2 style="margin-bottom:8px;">Your challenge invite expires soon</h2>
        <p>Hi ${escapeHtml(candidateName || 'there')},</p>
        <p>Your invite to complete <strong>${escapeHtml(taskTitle)}</strong> expires on <strong>${escapeHtml(expiryLabel)}</strong>.</p>
        <p style="margin:24px 0;">
          <a href="${escapeHtml(inviteUrl)}" style="background:#0F4C81;color:#FFFFFF;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;">Open assessment</a>
        </p>
      </div>
    `,
  };
}

export default {
  isSmtpConfigured,
  getSmtpConfigSummary,
  setEmailTransporterOverride,
  sendEmail,
  buildInterviewSlotsAvailableEmail,
  buildInterviewConfirmedEmail,
  buildAssessmentInviteEmail,
  buildInviteExpiringSoonEmail,
};

