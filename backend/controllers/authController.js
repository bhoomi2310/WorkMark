import { isDemoEmail } from '../config/demo.js';
import { databaseUnavailable, isDatabaseUnavailable } from '../config/database.js';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { validationResult } from 'express-validator';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import AssessmentInvite from '../models/AssessmentInvite.js';
import { hashInviteToken } from './inviteController.js';

const ALLOWED_ROLES = ['student', 'evaluator', 'admin'];

const sanitizeRole = (role) =>
  ALLOWED_ROLES.includes(role) ? role : 'student';

const getGoogleClientId = () =>
  String(process.env.GOOGLE_CLIENT_ID || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');

const getGoogleClient = () => {
  const clientId = getGoogleClientId();
  if (!clientId) return null;
  return new OAuth2Client(clientId);
};

const getNormalizedFrontendUrl = () =>
  String(process.env.FRONTEND_URL || 'http://localhost:3000').trim().replace(/\/+$/, '');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password, role, profile, inviteToken } = req.body;
    if (isDemoEmail(email)) return res.status(400).json({ message: 'This email is reserved for demonstration accounts.' });

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password is required and must be at least 6 characters' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: sanitizeRole(role),
      profile: profile || {},
    });

    if (inviteToken) {
      try {
        const decoded = jwt.verify(inviteToken, process.env.JWT_SECRET);
        if (decoded?.purpose === 'assessment_invite' && decoded.inviteId) {
          await AssessmentInvite.findOneAndUpdate(
            {
              _id: decoded.inviteId,
              tokenHash: hashInviteToken(inviteToken),
              candidateEmail: user.email.toLowerCase(),
              status: { $in: ['created', 'sent', 'failed', 'opened'] },
            },
            {
              $set: {
                candidateId: user._id,
                status: 'started',
                startedAt: new Date(),
              },
            }
          );
        }
      } catch {
        // Ignore expired/invalid invite tokens during registration rather than blocking signup
      }
    }

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      onboardingCompleted: user.onboardingCompleted,
      token: generateToken(user._id),
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return databaseUnavailable(res);
    console.error('Register error:', error);
    res.status(500).json({
      message: error.message || 'Registration failed',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.password) {
      return res.status(401).json({ message: 'Please sign in with Google or LinkedIn' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      onboardingCompleted: user.onboardingCompleted,
      token: generateToken(user._id),
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return databaseUnavailable(res);
    console.error('Login error:', error);
    res.status(500).json({
      message: error.message || 'Login failed',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('verifiedSkills.taskId');
    res.json(user);
  } catch (error) {
    if (isDatabaseUnavailable(error)) return databaseUnavailable(res);
    console.error('Get me error:', error);
    res.status(500).json({
      message: error.message || 'Failed to fetch user',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const { profile, onboardingCompleted } = req.body;
    const updateData = {};
    if (profile) updateData.profile = profile;
    if (onboardingCompleted !== undefined) updateData.onboardingCompleted = onboardingCompleted;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { returnDocument: 'after', runValidators: true }
    );

    res.json(user);
  } catch (error) {
    if (isDatabaseUnavailable(error)) return databaseUnavailable(res);
    console.error('Update profile error:', error);
    res.status(500).json({
      message: error.message || 'Failed to update profile',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

// @desc    Report which OAuth providers are configured on the server
// @route   GET /api/auth/providers
// @access  Public
export const getOAuthProviders = (req, res) => {
  const linkedinId = String(process.env.LINKEDIN_CLIENT_ID || '').trim();
  const linkedinSecret = String(process.env.LINKEDIN_CLIENT_SECRET || '').trim();
  res.json({
    demo: true,
    google: Boolean(getGoogleClientId()),
    linkedin: Boolean(linkedinId && linkedinSecret),
  });
};

// @desc    Google OAuth authentication (Sign-In & Sign-Up)
// @route   POST /api/auth/google
// @access  Public
export const googleAuth = async (req, res) => {
  try {
    const { token, role } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'Google token is required' });
    }

    const googleClientId = getGoogleClientId();
    const client = getGoogleClient();
    if (!client || !googleClientId) {
      return res.status(501).json({ message: 'Google OAuth is not configured on the server (set GOOGLE_CLIENT_ID).' });
    }

    let ticket;
    try {
      ticket = await client.verifyIdToken({
        idToken: token,
        audience: googleClientId,
      });
    } catch (verifyErr) {
      return res.status(401).json({
        message: verifyErr?.message || 'Invalid or expired Google credential token',
      });
    }

    const payload = ticket.getPayload();
    const googleId = payload?.sub;
    const email = String(payload?.email || '').trim().toLowerCase();
    const name = payload?.name;
    if (!googleId || !email) {
      return res.status(401).json({ message: 'Google token did not include a verified email' });
    }
    if (isDemoEmail(email)) return res.status(403).json({ message: 'This email is reserved for demonstration accounts.' });

    let user = await User.findOne({ $or: [{ email }, { googleId }] });

    if (user) {
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      user = await User.create({
        name: name || email.split('@')[0],
        email,
        googleId,
        role: sanitizeRole(role),
        profile: {},
      });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      onboardingCompleted: user.onboardingCompleted,
      token: generateToken(user._id),
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return databaseUnavailable(res);
    console.error('Google auth error:', error);
    res.status(500).json({
      message: error.message || 'Google authentication failed',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

// @desc    Generate LinkedIn OIDC OAuth authorization URL
// @route   GET /api/auth/linkedin/url
// @access  Public
export const getLinkedInAuthUrl = (req, res) => {
  const clientId = String(process.env.LINKEDIN_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.LINKEDIN_CLIENT_SECRET || '').trim();

  if (!clientId || !clientSecret) {
    return res.status(501).json({
      configured: false,
      message: 'LinkedIn OAuth is not configured on the server (set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET).',
    });
  }

  const role = sanitizeRole(req.query.role);
  const redirectUri =
    req.query.redirectUri ||
    `${getNormalizedFrontendUrl()}/auth/linkedin/callback`;

  try {
    const parsed = new URL(redirectUri);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return res.status(400).json({ message: 'Invalid redirectUri protocol' });
    }
  } catch {
    return res.status(400).json({ message: 'Invalid redirectUri' });
  }

  const state = jwt.sign(
    { role, purpose: 'linkedin_oauth' },
    process.env.JWT_SECRET,
    { expiresIn: '10m' }
  );

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    scope: 'openid profile email',
  });

  res.json({
    configured: true,
    url: `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`,
  });
};

// @desc    Exchange LinkedIn OAuth code for WorkMark JWT (Sign-In & Sign-Up)
// @route   POST /api/auth/linkedin
// @access  Public
export const linkedinAuth = async (req, res) => {
  try {
    const { code, state, redirectUri } = req.body;

    if (!code) {
      return res.status(400).json({ message: 'LinkedIn authorization code is required' });
    }

    const clientId = String(process.env.LINKEDIN_CLIENT_ID || '').trim();
    const clientSecret = String(process.env.LINKEDIN_CLIENT_SECRET || '').trim();
    if (!clientId || !clientSecret) {
      return res.status(501).json({
        message: 'LinkedIn OAuth is not configured on the server (set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET).',
      });
    }

    let role = 'student';
    if (state) {
      try {
        const decodedState = jwt.verify(state, process.env.JWT_SECRET);
        if (decodedState.purpose !== 'linkedin_oauth') {
          return res.status(400).json({ message: 'Invalid OAuth state token' });
        }
        role = sanitizeRole(decodedState.role);
      } catch {
        return res.status(400).json({ message: 'Expired or invalid OAuth state token' });
      }
    }

    const resolvedRedirect =
      redirectUri ||
      `${getNormalizedFrontendUrl()}/auth/linkedin/callback`;

    const tokenRes = await axios.post(
      'https://www.linkedin.com/oauth/v2/accessToken',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: resolvedRedirect,
        client_id: clientId,
        client_secret: clientSecret,
      }).toString(),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 8000,
      }
    );

    const accessToken = tokenRes.data?.access_token;
    if (!accessToken) {
      return res.status(401).json({ message: 'Failed to obtain LinkedIn access token' });
    }

    const profileRes = await axios.get('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
      timeout: 8000,
    });

    const { sub: linkedinId, email: rawEmail, name, given_name, family_name } = profileRes.data || {};
    const email = String(rawEmail || '').trim().toLowerCase();
    if (isDemoEmail(email)) return res.status(403).json({ message: 'This email is reserved for demonstration accounts.' });
    if (!linkedinId || !email) {
      return res.status(400).json({ message: 'LinkedIn account did not provide an email address' });
    }

    const displayName =
      name || [given_name, family_name].filter(Boolean).join(' ') || email.split('@')[0];

    let user = await User.findOne({ $or: [{ email }, { linkedinId }] });

    if (user) {
      if (!user.linkedinId) {
        user.linkedinId = linkedinId;
        await user.save();
      }
    } else {
      user = await User.create({
        name: displayName,
        email,
        linkedinId,
        role,
        profile: {},
      });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      onboardingCompleted: user.onboardingCompleted,
      token: generateToken(user._id),
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return databaseUnavailable(res);
    console.error('LinkedIn auth error:', error?.response?.data || error.message);
    res.status(500).json({
      message: error?.response?.data?.error_description || error.message || 'LinkedIn authentication failed',
    });
  }
};
