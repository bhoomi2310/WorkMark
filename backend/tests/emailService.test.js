import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import emailService, {
  validateEmailConfig,
  getEmailConfigSummary,
  sendEmail,
  setEmailTransporterOverride,
  setResendRequestOverride,
  setEmailRetryDelayOverride,
} from '../services/emailService.js';

const EMAIL_ENV_KEYS = [
  'EMAIL_PROVIDER',
  'RESEND_API_KEY',
  'EMAIL_FROM',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_SECURE',
  'SMTP_USER',
  'SMTP_PASS',
  'SMTP_FROM',
];

describe('Multi-Provider Email Service (SMTP & Resend)', () => {
  const savedEnv = {};

  beforeEach(() => {
    for (const key of EMAIL_ENV_KEYS) {
      savedEnv[key] = process.env[key];
      delete process.env[key];
    }
    setEmailTransporterOverride(null);
    setResendRequestOverride(null);
    setEmailRetryDelayOverride(0);
  });

  afterEach(() => {
    setEmailTransporterOverride(null);
    setResendRequestOverride(null);
    setEmailRetryDelayOverride(null);
    for (const key of EMAIL_ENV_KEYS) {
      if (savedEnv[key] === undefined) delete process.env[key];
      else process.env[key] = savedEnv[key];
    }
  });

  it('validates required configuration strictly per selected provider', () => {
    // 1. Default provider is smtp, invalid when SMTP_* missing
    const defaultCfg = validateEmailConfig();
    assert.equal(defaultCfg.provider, 'smtp');
    assert.equal(defaultCfg.valid, false);
    assert.ok(defaultCfg.missing.includes('SMTP_HOST'));

    // 2. Gmail SMTP valid when SMTP_* and EMAIL_FROM fallback are set
    process.env.EMAIL_PROVIDER = 'smtp';
    process.env.SMTP_HOST = 'smtp.gmail.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_SECURE = 'false';
    process.env.SMTP_USER = 'sender@gmail.com';
    process.env.SMTP_PASS = 'app-password-secret';
    process.env.EMAIL_FROM = 'WorkMark <sender@gmail.com>';
    const smtpCfg = validateEmailConfig();
    assert.equal(smtpCfg.valid, true);
    assert.equal(smtpCfg.from, 'WorkMark <sender@gmail.com>');

    // Summary never leaks credentials
    const summaryJson = JSON.stringify(getEmailConfigSummary());
    assert.ok(!summaryJson.includes('app-password-secret'));
    assert.ok(!summaryJson.includes('sender@gmail.com') || summaryJson.includes('"from"'));

    // 3. Resend requires RESEND_API_KEY and valid EMAIL_FROM
    process.env.EMAIL_PROVIDER = 'resend';
    const resendMissing = validateEmailConfig();
    assert.equal(resendMissing.valid, false);
    assert.ok(resendMissing.missing.includes('RESEND_API_KEY'));

    process.env.RESEND_API_KEY = 're_live_secret_12345';
    process.env.EMAIL_FROM = 'not-an-email';
    const resendBadFrom = validateEmailConfig();
    assert.equal(resendBadFrom.valid, false);
    assert.ok(resendBadFrom.missing.some((m) => m.includes('EMAIL_FROM')));

    process.env.EMAIL_FROM = 'WorkMark <hello@workmark.dev>';
    const resendValid = validateEmailConfig();
    assert.equal(resendValid.valid, true);
    const resendSummary = JSON.stringify(getEmailConfigSummary());
    assert.ok(!resendSummary.includes('re_live_secret_12345'));

    // 4. Unsupported EMAIL_PROVIDER rejected cleanly
    process.env.EMAIL_PROVIDER = 'mailgun';
    const invalidProvider = validateEmailConfig();
    assert.equal(invalidProvider.valid, false);
    assert.match(invalidProvider.error, /Unsupported EMAIL_PROVIDER/);
  });

  it('retries transient failures up to bounded budget and succeeds on recovery', async () => {
    process.env.EMAIL_PROVIDER = 'resend';
    process.env.RESEND_API_KEY = 're_test_key_abc12345';
    process.env.EMAIL_FROM = 'WorkMark <noreply@workmark.dev>';

    let attempts = 0;
    setResendRequestOverride(async () => {
      attempts += 1;
      if (attempts < 3) {
        const err = new Error('Rate limit hit');
        err.response = { status: 429, data: { message: 'Too many requests' } };
        throw err;
      }
      return { data: { id: 're_email_recovered_1' } };
    });

    const result = await sendEmail({
      to: 'student@example.com',
      subject: 'Test Invite',
      text: 'Hello',
      template: 'assessment_invite',
    });

    assert.equal(attempts, 3);
    assert.equal(result.delivered, true);
    assert.equal(result.status, 'sent');
    assert.equal(result.provider, 'resend');
    assert.equal(result.detail, 're_email_recovered_1');
  });

  it('does not retry permanent 401/422 errors and redacts secrets from errors/logs', async () => {
    process.env.EMAIL_PROVIDER = 'resend';
    process.env.RESEND_API_KEY = 're_super_secret_key_999';
    process.env.EMAIL_FROM = 'WorkMark <noreply@workmark.dev>';

    let attempts = 0;
    setResendRequestOverride(async () => {
      attempts += 1;
      const err = new Error('Unauthorized with Bearer re_super_secret_key_999');
      err.response = { status: 401, data: { message: 'Invalid API key re_super_secret_key_999' } };
      throw err;
    });

    const loggedErrors = [];
    const origError = console.error;
    console.error = (...args) => loggedErrors.push(args.join(' '));

    try {
      const result = await sendEmail({
        to: 'student@example.com',
        subject: 'Auth Test',
        text: 'Hello',
        maxRetries: 2,
      });

      assert.equal(attempts, 1);
      assert.equal(result.delivered, false);
      assert.equal(result.status, 'failed');
      assert.ok(!result.detail.includes('re_super_secret_key_999'));
      assert.ok(result.detail.includes('[REDACTED]'));
      assert.ok(loggedErrors.every((line) => !line.includes('re_super_secret_key_999')));
    } finally {
      console.error = origError;
    }
  });

  it('enforces request timeout cleanly without reporting false delivery', async () => {
    process.env.EMAIL_PROVIDER = 'smtp';
    process.env.SMTP_HOST = 'smtp.gmail.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'bot@gmail.com';
    process.env.SMTP_PASS = 'super_secret_smtp_pass';
    process.env.SMTP_FROM = 'WorkMark <bot@gmail.com>';

    let attempts = 0;
    setEmailTransporterOverride({
      sendMail: () => {
        attempts += 1;
        return new Promise(() => {}); // Never resolves to trigger timeout
      },
    });

    const result = await sendEmail({
      to: 'candidate@example.com',
      subject: 'Timeout Check',
      text: 'Test',
      timeoutMs: 25,
      maxRetries: 1,
    });

    assert.equal(attempts, 2); // Initial attempt + 1 transient retry
    assert.equal(result.delivered, false);
    assert.equal(result.status, 'failed');
    assert.match(result.detail, /timed out/i);
    assert.ok(!result.detail.includes('super_secret_smtp_pass'));
    assert.equal(emailService.resolveEmailProvider(), 'smtp');
  });
});

