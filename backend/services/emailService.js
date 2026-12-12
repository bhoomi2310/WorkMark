import nodemailer from 'nodemailer';
import axios from 'axios';

const RESEND_API_URL = 'https://api.resend.com/emails';
const VALID_PROVIDERS = new Set(['smtp', 'resend']);
const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_BASE_MS = 250;

let transporterOverride = null;
let resendRequestOverride = null;
let retryBaseMsOverride = null;

export const setEmailTransporterOverride = (fnOrTransporter) => {
  transporterOverride = fnOrTransporter || null;
};

export const setResendRequestOverride = (fn) => {
  resendRequestOverride = fn || null;
};

export const setEmailRetryDelayOverride = (ms) => {
  retryBaseMsOverride = typeof ms === 'number' && ms >= 0 ? ms : null;
};

export const resolveEmailProvider = () => {
  const raw = (process.env.EMAIL_PROVIDER || 'smtp').trim().toLowerCase();
  return raw || 'smtp';
};

function isValidSenderAddress(value) {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  // Accept "email@domain.tld" or "Display Name <email@domain.tld>"
  const angleMatch = trimmed.match(/<([^<>]+)>/);
  const emailPart = (angleMatch ? angleMatch[1] : trimmed).trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailPart);
}

export function resolveSenderAddress(provider = resolveEmailProvider()) {
  if (provider === 'resend') {
    return (process.env.EMAIL_FROM || '').trim();
  }
  return (process.env.SMTP_FROM || process.env.EMAIL_FROM || '').trim();
}

export function validateEmailConfig() {
  const provider = resolveEmailProvider();

  if (!VALID_PROVIDERS.has(provider)) {
    return {
      valid: false,
      provider,
      missing: ['EMAIL_PROVIDER'],
      from: null,
      error: `Unsupported EMAIL_PROVIDER "${provider}". Expected "smtp" or "resend".`,
    };
  }

  if (provider === 'resend') {
    const missing = [];
    const apiKey = (process.env.RESEND_API_KEY || '').trim();
    const from = resolveSenderAddress('resend');

    if (!apiKey) missing.push('RESEND_API_KEY');
    if (!from) {
      missing.push('EMAIL_FROM');
    } else if (!isValidSenderAddress(from)) {
      missing.push('EMAIL_FROM (invalid address format)');
    }

    if (missing.length > 0) {
      return {
        valid: false,
        provider,
        missing,
        from: from || null,
        error: `Resend not configured (missing: ${missing.join(', ')}), email not sent`,
      };
    }

    return {
      valid: true,
      provider,
      missing: [],
      from,
      error: null,
    };
  }

  // SMTP provider validation
  const missing = [];
  const host = (process.env.SMTP_HOST || '').trim();
  const portRaw = (process.env.SMTP_PORT || '').trim();
  const portNum = Number(portRaw);
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const from = resolveSenderAddress('smtp');

  if (!host) missing.push('SMTP_HOST');
  if (!portRaw || !Number.isInteger(portNum) || portNum <= 0 || portNum > 65535) {
    missing.push('SMTP_PORT');
  }
  if (!user) missing.push('SMTP_USER');
  if (!pass) missing.push('SMTP_PASS');
  if (!from || !isValidSenderAddress(from)) {
    missing.push('SMTP_FROM/EMAIL_FROM');
  }

  if (missing.length > 0) {
    return {
      valid: false,
      provider,
      missing,
      from: from || null,
      error: 'SMTP not configured, email not sent',
    };
  }

  return {
    valid: true,
    provider,
    missing: [],
    from,
    error: null,
  };
}

export const isEmailConfigured = () => validateEmailConfig().valid;

// Backward-compatible alias used by controllers and existing tests
export const isSmtpConfigured = () => isEmailConfigured();

export const getEmailConfigSummary = () => {
  const config = validateEmailConfig();
  return {
    configured: config.valid,
    provider: config.provider,
    from: config.from,
    error: config.error,
    ...(config.provider === 'smtp'
      ? {
          host: process.env.SMTP_HOST || null,
          port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : null,
          secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
        }
      : {}),
  };
};

// Backward-compatible alias
export const getSmtpConfigSummary = () => getEmailConfigSummary();

function redactSecrets(message) {
  let out = String(message || 'Email delivery failed');

  const secrets = [
    process.env.RESEND_API_KEY,
    process.env.SMTP_PASS,
    process.env.SMTP_USER,
  ].filter((s) => typeof s === 'string' && s.trim().length >= 4);

  for (const secret of secrets) {
    out = out.split(secret.trim()).join('[REDACTED]');
  }

  out = out
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/\bre_[A-Za-z0-9_]{8,}\b/g, '[REDACTED_KEY]')
    .replace(/:\/\/[^:@\s]+:[^@\s]+@/g, '://[REDACTED]@');

  return out.length > 240 ? `${out.slice(0, 237)}...` : out;
}

function classifyEmailError(err, provider) {
  const httpStatus = Number(err?.response?.status || err?.statusCode) || null;
  const smtpCode = Number(err?.responseCode) || null;
  const errCode = String(err?.code || err?.response?.data?.name || '').toUpperCase();

  const rawMessage =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    `${provider.toUpperCase()} send failed`;

  const safeMessage = redactSecrets(rawMessage);

  const transientCodes = new Set([
    'ECONNABORTED',
    'ETIMEDOUT',
    'ECONNRESET',
    'ECONNREFUSED',
    'EAI_AGAIN',
    'ENOTFOUND',
    'ESOCKET',
    'EPIPE',
    'UND_ERR_CONNECT_TIMEOUT',
    'TIMEOUT',
  ]);

  const lowerMsg = String(rawMessage).toLowerCase();
  const isTimeoutMessage = lowerMsg.includes('timeout') || lowerMsg.includes('timed out');

  let retryable = false;
  if (transientCodes.has(errCode) || isTimeoutMessage) {
    retryable = true;
  } else if (httpStatus !== null) {
    retryable = httpStatus === 408 || httpStatus === 429 || httpStatus >= 500;
  } else if (smtpCode !== null) {
    retryable = smtpCode >= 400 && smtpCode < 500;
  }

  return {
    httpStatus,
    smtpCode,
    errCode: errCode || null,
    safeMessage,
    retryable,
  };
}

function withTimeout(promise, timeoutMs, timeoutLabel) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`${timeoutLabel} timed out after ${timeoutMs}ms`);
      err.code = 'ETIMEDOUT';
      reject(err);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function waitMs(ms) {
  if (!ms || ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const createSmtpTransporter = (timeoutMs) => {
  if (transporterOverride) return transporterOverride;
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = String(process.env.SMTP_SECURE).toLowerCase() === 'true' || port === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    connectionTimeout: timeoutMs,
    greetingTimeout: timeoutMs,
    socketTimeout: timeoutMs,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

async function sendViaSmtp({ from, to, subject, text, html }, timeoutMs) {
  const transporter = createSmtpTransporter(timeoutMs);
  const info = await withTimeout(
    transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    }),
    timeoutMs,
    'SMTP delivery'
  );
  return {
    messageId: info?.messageId || 'Accepted by SMTP server',
  };
}

async function sendViaResend({ from, to, subject, text, html }, timeoutMs) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const payload = {
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    ...(text ? { text } : {}),
    ...(html ? { html } : {}),
  };

  const requestFn = resendRequestOverride || axios.post;
  const response = await withTimeout(
    requestFn(RESEND_API_URL, payload, {
      timeout: timeoutMs,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    }),
    timeoutMs,
    'Resend API request'
  );

  const messageId = response?.data?.id || 'Accepted by Resend API';
  return { messageId };
}

/**
 * Send a transactional email using the configured provider (`smtp` or `resend`).
 * Never throws or fabricates delivery success: returns honest status { delivered, status, detail, sentAt, provider }.
 */
export async function sendEmail({
  to,
  subject,
  text,
  html,
  template = 'generic',
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxRetries = DEFAULT_MAX_RETRIES,
} = {}) {
  const config = validateEmailConfig();
  const provider = config.provider;
  const hasOverride =
    (provider === 'smtp' && Boolean(transporterOverride)) ||
    (provider === 'resend' && Boolean(resendRequestOverride));

  if (!hasOverride && !config.valid) {
    console.warn(`[EmailService] ${config.error} (provider=${provider}, template=${template}, to=${to})`);
    return {
      delivered: false,
      status: 'not_configured',
      detail: config.error,
      sentAt: null,
      provider,
    };
  }

  const from =
    config.from ||
    resolveSenderAddress(provider) ||
    'WorkMark <no-reply@workmark.local>';
  const effectiveTimeout = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0
    ? Number(timeoutMs)
    : DEFAULT_TIMEOUT_MS;
  const totalAttempts = 1 + Math.max(0, Math.min(5, Number(maxRetries) || 0));
  const retryBaseMs =
    retryBaseMsOverride !== null ? retryBaseMsOverride : DEFAULT_RETRY_BASE_MS;

  let lastFailure = null;

  for (let attempt = 1; attempt <= totalAttempts; attempt++) {
    try {
      const result =
        provider === 'resend'
          ? await sendViaResend({ from, to, subject, text, html }, effectiveTimeout)
          : await sendViaSmtp({ from, to, subject, text, html }, effectiveTimeout);

      const sentAt = new Date();
      console.log(
        `[EmailService] Sent email (provider=${provider}, template=${template}, to=${to}, messageId=${result.messageId})`
      );
      return {
        delivered: true,
        status: 'sent',
        detail: result.messageId,
        sentAt,
        provider,
      };
    } catch (err) {
      lastFailure = classifyEmailError(err, provider);
      const statusTag =
        lastFailure.httpStatus ?? lastFailure.smtpCode ?? lastFailure.errCode ?? 'ERROR';

      if (lastFailure.retryable && attempt < totalAttempts) {
        const delayMs = retryBaseMs * attempt;
        console.warn(
          `[EmailService] Transient send error (provider=${provider}, template=${template}, to=${to}, attempt=${attempt}/${totalAttempts}, code=${statusTag}): ${lastFailure.safeMessage}. Retrying in ${delayMs}ms...`
        );
        await waitMs(delayMs);
        continue;
      }

      console.error(
        `[EmailService] Failed sending email (provider=${provider}, template=${template}, to=${to}, attempts=${attempt}, code=${statusTag}): ${lastFailure.safeMessage}`
      );
      break;
    }
  }

  return {
    delivered: false,
    status: 'failed',
    detail: lastFailure?.safeMessage || `${provider} send failed`,
    sentAt: null,
    provider,
  };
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
  resolveEmailProvider,
  resolveSenderAddress,
  validateEmailConfig,
  isEmailConfigured,
  isSmtpConfigured,
  getEmailConfigSummary,
  getSmtpConfigSummary,
  setEmailTransporterOverride,
  setResendRequestOverride,
  setEmailRetryDelayOverride,
  sendEmail,
  buildInterviewSlotsAvailableEmail,
  buildInterviewConfirmedEmail,
  buildAssessmentInviteEmail,
  buildInviteExpiringSoonEmail,
};
