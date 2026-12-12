import ConnectedProfile from '../models/ConnectedProfile.js';
import CategoryScore from '../models/CategoryScore.js';
import User from '../models/User.js';
import { ConnectorError } from '../services/connectors/profileConnectorBase.js';
import { getAllPlatformSpecs } from '../services/connectors/profileConnectorRegistry.js';
import {
  recomputeAndSaveCategoryScores,
  getDsaMethodologyMetadata,
} from '../services/categoryScoringService.js';
import {
  connectOrUpdateProfile,
  refreshConnectedProfile,
  refreshAllConnectedProfiles,
  disconnectProfile,
} from '../services/profileSyncService.js';

// @desc    Get signed-in student's connected profiles + category score breakdown
// @route   GET /api/profiles/me
// @access  Private (Student)
export const getMyProfilesAndScores = async (req, res, next) => {
  try {
    const [connectedProfiles, existingScore] = await Promise.all([
      ConnectedProfile.find({ userId: req.user._id }).sort({ createdAt: 1 }),
      CategoryScore.findOne({ userId: req.user._id }),
    ]);

    const categoryScore = existingScore || (await recomputeAndSaveCategoryScores(req.user._id));

    res.json({
      platforms: getAllPlatformSpecs(),
      dsaMethodology: getDsaMethodologyMetadata(),
      connectedProfiles,
      categoryScore,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Connect or update an external profile handle/URL
// @route   PUT /api/profiles/me/:platform
// @access  Private (Student)
export const upsertMyProfile = async (req, res, next) => {
  try {
    const { platform } = req.params;
    const input = req.body.handleOrUrl ?? req.body.handle ?? req.body.profileUrl;
    const result = await connectOrUpdateProfile(req.user._id, platform, input);
    res.json(result);
  } catch (error) {
    if (error instanceof ConnectorError) {
      return res.status(error.statusCode || 400).json({
        message: error.message,
        code: error.code,
        retryAfterMs: error.retryAfterMs || undefined,
        nextSyncAt: error.nextSyncAt || undefined,
      });
    }
    next(error);
  }
};

// @desc    Manually refresh metrics for a connected Tier A/B profile
// @route   POST /api/profiles/me/:platform/refresh
// @access  Private (Student)
export const refreshMyProfile = async (req, res, next) => {
  try {
    const { platform } = req.params;
    const result = await refreshConnectedProfile(req.user._id, platform);
    res.json(result);
  } catch (error) {
    if (error instanceof ConnectorError) {
      return res.status(error.statusCode || 400).json({
        message: error.message,
        code: error.code,
        retryAfterMs: error.retryAfterMs || undefined,
        nextSyncAt: error.nextSyncAt || undefined,
      });
    }
    next(error);
  }
};

// @desc    Manually sync all connected Tier A/B profiles
// @route   POST /api/profiles/me/refresh-all
// @access  Private (Student)
export const refreshAllMyProfiles = async (req, res, next) => {
  try {
    const data = await refreshAllConnectedProfiles(req.user._id);
    const connectedProfiles = await ConnectedProfile.find({ userId: req.user._id }).sort({ createdAt: 1 });
    res.json({ ...data, connectedProfiles });
  } catch (error) {
    next(error);
  }
};

// @desc    Disconnect an external profile
// @route   DELETE /api/profiles/me/:platform
// @access  Private (Student)
export const removeMyProfile = async (req, res, next) => {
  try {
    const { platform } = req.params;
    const result = await disconnectProfile(req.user._id, platform);
    res.json({ message: `${platform} profile disconnected`, ...result });
  } catch (error) {
    if (error instanceof ConnectorError) {
      return res.status(error.statusCode || 400).json({
        message: error.message,
        code: error.code,
        retryAfterMs: error.retryAfterMs || undefined,
        nextSyncAt: error.nextSyncAt || undefined,
      });
    }
    next(error);
  }
};

// @desc    Get a student's connected profiles & category score breakdown (Evaluator/Admin)
// @route   GET /api/profiles/student/:studentId
// @access  Private (Evaluator / Admin)
export const getStudentConnectedProfiles = async (req, res, next) => {
  try {
    const student = await User.findById(req.params.studentId).select('_id role');
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    const [connectedProfiles, existingScore] = await Promise.all([
      ConnectedProfile.find({ userId: student._id }).sort({ createdAt: 1 }),
      CategoryScore.findOne({ userId: student._id }),
    ]);

    const categoryScore = existingScore || (await recomputeAndSaveCategoryScores(student._id));

    res.json({
      platforms: getAllPlatformSpecs(),
      dsaMethodology: getDsaMethodologyMetadata(),
      connectedProfiles,
      categoryScore,
    });
  } catch (error) {
    next(error);
  }
};

