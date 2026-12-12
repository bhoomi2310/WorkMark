import Submission from '../models/Submission.js';
import Task from '../models/Task.js';
import SkillVerification from '../models/SkillVerification.js';
import User from '../models/User.js';
import aiProviderOrchestrator from './aiProviderOrchestrator.js';
import { recomputeAndSaveCategoryScores } from './categoryScoringService.js';

class EvaluationQueue {
  constructor() {
    this.queue = [];
    this.activeJobs = new Set();
    this.concurrencyLimit = 3;
    this.maxRetries = 2;
    this.jobTimeoutMs = 65000; // 65 seconds timeout per evaluation
  }

  /**
   * Enqueue a submission for async AI evaluation
   */
  async enqueue(submissionId) {
    const idStr = submissionId.toString();

    // Idempotency check: don't double enqueue
    if (this.activeJobs.has(idStr) || this.queue.includes(idStr)) {
      console.log(`[Queue] Job ${idStr} is already queued or active.`);
      return;
    }

    this.queue.push(idStr);
    console.log(`[Queue] Enqueued submission ${idStr}. Pending queue depth: ${this.queue.length}`);
    this.processNext();
  }

  /**
   * Process the next job in the queue respecting concurrency limit
   */
  async processNext() {
    if (this.activeJobs.size >= this.concurrencyLimit || this.queue.length === 0) {
      return;
    }

    const submissionId = this.queue.shift();
    this.activeJobs.add(submissionId);

    // Run job with timeout protection
    this.runJobWithTimeout(submissionId)
      .finally(() => {
        this.activeJobs.delete(submissionId);
        this.processNext();
      });
  }

  /**
   * Executes a job with timeout and exponential backoff retry logic
   */
  async runJobWithTimeout(submissionId) {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Evaluation job timed out after 65 seconds')), this.jobTimeoutMs);
    });

    try {
      await Promise.race([
        this.executeEvaluation(submissionId),
        timeoutPromise,
      ]);
    } catch (error) {
      console.error(`[Queue] Job ${submissionId} failed:`, error.message);
      await this.handleJobFailure(submissionId, error);
    }
  }

  /**
   * Core evaluation execution logic
   */
  async executeEvaluation(submissionId) {
    const submission = await Submission.findById(submissionId).populate('taskId');

    if (!submission) {
      console.warn(`[Queue] Submission ${submissionId} not found.`);
      return;
    }

    // Idempotency: if already evaluated, skip
    if (submission.status === 'evaluated') {
      console.log(`[Queue] Submission ${submissionId} is already evaluated.`);
      return;
    }

    // Update status to evaluating
    submission.status = 'evaluating';
    submission.evaluationStartedAt = new Date();
    await submission.save();

    const task = submission.taskId;
    if (!task) {
      throw new Error('Associated task for submission not found');
    }

    console.log(`[Queue] Executing AI evaluation via orchestrator for submission ${submissionId} on task "${task.title}"`);

    // Call AI Provider Orchestrator (Azure -> Gemini -> Nemotron sequential fallback)
    const evaluation = await aiProviderOrchestrator.evaluateSubmission({
      taskTitle: task.title,
      taskDescription: task.description,
      requiredSkills: task.requiredSkills,
      difficulty: task.difficulty,
      evaluationCriteria: task.evaluationCriteria,
      submissionType: submission.submissionType,
      githubMetadata: submission.githubRepo,
      fileMetadata: submission.fileUpload,
      submissionContent: submission.notes || submission.fileUpload?.contentSnippet,
    });

    const result = evaluation.result;

    // Convert skillBreakdown array or map into normalized structure
    const skillBreakdownMap = new Map();
    const verifiedSkillsForUser = [];

    if (Array.isArray(result.skillBreakdown)) {
      result.skillBreakdown.forEach(sb => {
        skillBreakdownMap.set(sb.skill, sb.score);
        verifiedSkillsForUser.push({
          skill: sb.skill,
          score: sb.score,
          verifiedAt: new Date(),
          taskId: task._id,
        });
      });
    }

    // Save SkillVerification record
    const skillVerification = await SkillVerification.findOneAndUpdate(
      { submissionId: submission._id },
      {
        submissionId: submission._id,
        taskId: task._id,
        studentId: submission.studentId,
        overallScore: result.overallScore,
        skillBreakdown: skillBreakdownMap,
        rubricScores: result.rubricScores,
        strengths: result.strengths,
        weaknesses: result.weaknesses,
        improvementSuggestions: result.improvementSuggestions,
        resumeBullet: result.resumeBullet,
        plagiarismRisk: result.plagiarismRisk,
        plagiarismReasons: result.plagiarismReasons,
        taskCompletionPercent: result.taskCompletionPercent,
        verified: result.verified,
        summary: result.summary,
        promptVersion: evaluation.promptVersion,
        tokenUsage: evaluation.tokenUsage,
        aiModel: evaluation.model || 'gpt-4o',
        evaluationProvider: evaluation.evaluationProvider || 'azure',
        evaluationProviderAttempts: evaluation.evaluationProviderAttempts || [],
        aiPrompt: evaluation.prompt,
        aiResponse: evaluation.rawResponse,
        verifiedAt: new Date(),
      },
      { upsert: true, returnDocument: 'after' }
    );

    // Update Submission
    submission.status = 'evaluated';
    submission.evaluatedAt = new Date();
    submission.evaluationResult = skillVerification._id;
    submission.lastError = null;
    await submission.save();

    // Update Student's Verified Skills array in User profile
    if (verifiedSkillsForUser.length > 0) {
      await User.findByIdAndUpdate(submission.studentId, {
        $push: { verifiedSkills: { $each: verifiedSkillsForUser } },
      });
    }

    // Recompute student's multi-platform + WorkMark category scores
    await recomputeAndSaveCategoryScores(submission.studentId).catch((err) =>
      console.warn('[EvaluationQueue] Category score recomputation skipped:', err.message)
    );

    console.log(`[Queue] Successfully evaluated submission ${submissionId}. Score: ${result.overallScore}/100`);
  }

  /**
   * Handle failure with exponential backoff retries
   */
  async handleJobFailure(submissionId, error) {
    try {
      const submission = await Submission.findById(submissionId);
      if (!submission) return;

      const currentRetries = submission.retryCount || 0;

      if (currentRetries < this.maxRetries) {
        submission.retryCount = currentRetries + 1;
        submission.status = 'pending';
        submission.lastError = `Retry ${submission.retryCount}: ${error.message}`;
        await submission.save();

        const delayMs = Math.pow(2, submission.retryCount) * 1500;
        console.log(`[Queue] Scheduling retry ${submission.retryCount} for ${submissionId} in ${delayMs}ms...`);
        
        setTimeout(() => {
          this.enqueue(submissionId);
        }, delayMs);
      } else {
        submission.status = 'failed';
        submission.lastError = error.message;
        await submission.save();
        console.error(`[Queue] Submission ${submissionId} reached max retries. Marked as failed.`);
      }
    } catch (dbErr) {
      console.error('[Queue] Error updating failed submission status in DB:', dbErr);
    }
  }

  /**
   * Recover and re-queue any orphaned pending or evaluating jobs on server boot
   */
  async recoverOrphanedJobs() {
    try {
      const orphaned = await Submission.find({
        status: { $in: ['pending', 'evaluating'] },
      }).limit(20);

      if (orphaned.length > 0) {
        console.log(`[Queue] Recovering ${orphaned.length} orphaned submission jobs...`);
        for (const sub of orphaned) {
          this.enqueue(sub._id);
        }
      }
    } catch (err) {
      console.warn('[Queue] Failed to recover orphaned jobs on boot:', err.message);
    }
  }
}

const evaluationQueue = new EvaluationQueue();
export default evaluationQueue;

