import User from '../models/User.js';
import SkillVerification from '../models/SkillVerification.js';
import Submission from '../models/Submission.js';
import CategoryScore from '../models/CategoryScore.js';
import ConnectedProfile from '../models/ConnectedProfile.js';
import {
  recomputeAndSaveCategoryScores,
  getDsaMethodologyMetadata,
} from '../services/categoryScoringService.js';

// @desc    Search students by verified skills & score thresholds
// @route   GET /api/recruiter/search
// @access  Private (Recruiter only)
export const searchStudents = async (req, res, next) => {
  try {
    const { skills, minScore, institution, year, page = 1, limit = 50 } = req.query;

    const query = { role: 'student' };

    if (institution) {
      query['profile.institution'] = { $regex: institution, $options: 'i' };
    }

    if (year) {
      query['profile.year'] = year;
    }

    const minScoreNum = minScore ? parseInt(minScore) : 0;
    const skillList = skills
      ? skills.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    if (minScoreNum > 0 || skillList.length > 0) {
      const elemMatch = {};
      if (minScoreNum > 0) {
        elemMatch.score = { $gte: minScoreNum };
      }
      if (skillList.length > 0) {
        elemMatch.skill = { $in: skillList.map(s => new RegExp(s, 'i')) };
      }
      query.verifiedSkills = { $elemMatch: elemMatch };
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(query)
        .select('name email profile verifiedSkills createdAt')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(query),
    ]);

    // Populate recent verifications + category score summary for top candidates
    const studentsWithDetails = await Promise.all(
      users.map(async (user) => {
        const [verifications, catScore] = await Promise.all([
          SkillVerification.find({
            studentId: user._id,
          })
            .populate('taskId', 'title description')
            .sort({ verifiedAt: -1 })
            .limit(5),
          CategoryScore.findOne({ userId: user._id }),
        ]);

        const resolvedCategoryScore =
          catScore || (await recomputeAndSaveCategoryScores(user._id).catch(() => null));

        return {
          _id: user._id,
          name: user.name,
          email: user.email,
          profile: user.profile,
          verifiedSkills: user.verifiedSkills,
          recentVerifications: verifications,
          categoryScore: resolvedCategoryScore,
        };
      })
    );

    res.json(studentsWithDetails);
  } catch (error) {
    next(error);
  }
};

// @desc    Get student's complete verified skill profile
// @route   GET /api/recruiter/student/:studentId
// @access  Private (Recruiter only)
export const getStudentProfile = async (req, res, next) => {
  try {
    const student = await User.findById(req.params.studentId);

    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const [verifications, submissions, connectedProfiles, existingCategoryScore] = await Promise.all([
      SkillVerification.find({ studentId: student._id })
        .populate('taskId', 'title description requiredSkills difficulty providerId')
        .populate('submissionId', 'submissionType githubRepo fileUpload')
        .sort({ verifiedAt: -1 }),
      Submission.find({ studentId: student._id })
        .populate('taskId', 'title description')
        .populate('evaluationResult')
        .sort({ submittedAt: -1 }),
      ConnectedProfile.find({ userId: student._id }).sort({ createdAt: 1 }),
      CategoryScore.findOne({ userId: student._id }),
    ]);

    const categoryScore =
      existingCategoryScore || (await recomputeAndSaveCategoryScores(student._id).catch(() => null));

    // Calculate aggregated skill statistics
    const skillStats = {};
    (student.verifiedSkills || []).forEach((vs) => {
      if (!skillStats[vs.skill]) {
        skillStats[vs.skill] = {
          skill: vs.skill,
          scores: [],
          averageScore: 0,
          verificationCount: 0,
        };
      }
      skillStats[vs.skill].scores.push(vs.score);
      skillStats[vs.skill].verificationCount++;
    });

    Object.keys(skillStats).forEach((skill) => {
      const stats = skillStats[skill];
      stats.averageScore =
        stats.scores.reduce((a, b) => a + b, 0) / stats.scores.length;
    });

    res.json({
      student: {
        _id: student._id,
        name: student.name,
        email: student.email,
        profile: student.profile,
      },
      skillStatistics: Object.values(skillStats),
      verifications,
      submissions,
      connectedProfiles,
      categoryScore,
      dsaMethodology: getDsaMethodologyMetadata(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get AI skill report for a specific verification
// @route   GET /api/recruiter/verification/:verificationId
// @access  Private (Recruiter only)
export const getVerificationReport = async (req, res, next) => {
  try {
    const verification = await SkillVerification.findById(req.params.verificationId)
      .populate('taskId', 'title description requiredSkills evaluationCriteria')
      .populate('studentId', 'name email profile')
      .populate('submissionId', 'submissionType githubRepo fileUpload submittedAt');

    if (!verification) {
      return res.status(404).json({ message: 'Verification report not found' });
    }

    res.json(verification);
  } catch (error) {
    next(error);
  }
};

// @desc    Download student summary (JSON export)
// @route   GET /api/recruiter/student/:studentId/summary
// @access  Private (Recruiter only)
export const getStudentSummary = async (req, res, next) => {
  try {
    const student = await User.findById(req.params.studentId);

    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    const verifications = await SkillVerification.find({ studentId: student._id })
      .populate('taskId', 'title description')
      .sort({ verifiedAt: -1 });

    const summary = {
      student: {
        name: student.name,
        email: student.email,
        profile: student.profile,
      },
      totalVerifications: verifications.length,
      resumeBullets: verifications.map((v) => v.resumeBullet),
      verifications: verifications.map((v) => ({
        task: v.taskId?.title,
        overallScore: v.overallScore,
        skillBreakdown: v.skillBreakdown instanceof Map ? Object.fromEntries(v.skillBreakdown) : v.skillBreakdown,
        strengths: v.strengths,
        weaknesses: v.weaknesses,
        verifiedAt: v.verifiedAt,
      })),
      generatedAt: new Date().toISOString(),
      platform: 'WorkMark Verified Credentials',
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="workmark-${student._id}-summary.json"`
    );
    res.json(summary);
  } catch (error) {
    next(error);
  }
};
