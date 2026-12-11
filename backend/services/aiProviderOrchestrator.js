import azureOpenAIService from './azureOpenAI.js';
import geminiEvaluator from './geminiEvaluator.js';
import nemotronEvaluator from './nemotronEvaluator.js';

const DEFAULT_PROVIDER_ORDER = ['azure', 'gemini', 'nemotron'];
const SUPPORTED_PROVIDERS = new Set(DEFAULT_PROVIDER_ORDER);

export class AIProviderOrchestrator {
  constructor(options = {}) {
    this.providers = options.providers || {
      azure: azureOpenAIService,
      gemini: geminiEvaluator,
      nemotron: nemotronEvaluator,
    };
    this.isCustomProviders = Boolean(options.providers);
    this.cooldownMs = options.cooldownMs ?? (Number(process.env.AI_CIRCUIT_COOLDOWN_MS) || 5 * 60 * 1000);
    this.failureThreshold = options.failureThreshold ?? (Number(process.env.AI_CIRCUIT_FAILURE_THRESHOLD) || 1);
    this.nowFn = options.nowFn || (() => Date.now());
    this.circuitState = new Map();
    this._ensureCircuitEntries();
  }

  _ensureCircuitEntries() {
    for (const name of Object.keys(this.providers)) {
      if (!this.circuitState.has(name)) {
        this.circuitState.set(name, {
          consecutiveFailures: 0,
          cooldownUntil: null,
          lastError: null,
          lastFailureAt: null,
          lastSuccessAt: null,
          successCount: 0,
          failureCount: 0,
        });
      }
    }
  }

  getProviderOrder() {
    const rawOrder = process.env.AI_PROVIDER_ORDER;
    if (!rawOrder || !rawOrder.trim()) {
      return [...DEFAULT_PROVIDER_ORDER];
    }

    const parsed = rawOrder
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (parsed.length === 0) {
      throw new Error('AI_PROVIDER_ORDER is empty; must specify at least one provider (azure, gemini, nemotron)');
    }

    for (const name of parsed) {
      if (!SUPPORTED_PROVIDERS.has(name) && !this.providers[name]) {
        throw new Error(
          `Invalid provider "${name}" in AI_PROVIDER_ORDER. Supported providers: ${DEFAULT_PROVIDER_ORDER.join(', ')}`
        );
      }
    }

    return parsed;
  }

  /**
   * Fail-fast startup validation. Refuses mock mode or missing provider credentials outside NODE_ENV=test.
   */
  validateStartupConfig() {
    if (process.env.NODE_ENV === 'test') {
      return;
    }

    if (process.env.AI_MOCK === 'true') {
      throw new Error(
        'Startup blocked: AI_MOCK=true is strictly restricted to NODE_ENV=test. Set AI_MOCK=false for live environments.'
      );
    }

    const order = this.getProviderOrder();
    const missingByProvider = [];

    for (const providerName of order) {
      const provider = this.providers[providerName];
      if (!provider) {
        missingByProvider.push(`${providerName}: provider module not registered`);
        continue;
      }
      if (typeof provider.getMissingConfigFields === 'function') {
        const missing = provider.getMissingConfigFields();
        if (missing.length > 0) {
          missingByProvider.push(`${providerName} (missing: ${missing.join(', ')})`);
        }
      } else if (typeof provider.isConfigured === 'function' && !provider.isConfigured()) {
        missingByProvider.push(`${providerName} (not configured)`);
      }
    }

    if (missingByProvider.length > 0) {
      throw new Error(
        `AI provider startup validation failed for AI_PROVIDER_ORDER="${order.join(',')}": ${missingByProvider.join('; ')}`
      );
    }
  }

  _getState(providerName) {
    this._ensureCircuitEntries();
    return this.circuitState.get(providerName);
  }

  isInCooldown(providerName) {
    const state = this._getState(providerName);
    if (!state || !state.cooldownUntil) return false;
    const now = this.nowFn();
    if (now >= state.cooldownUntil) {
      // Cooldown window expired; reset half-open cleanly
      state.cooldownUntil = null;
      state.consecutiveFailures = 0;
      console.log(`[Orchestrator] Provider "${providerName}" cooldown window expired; eligible for retry.`);
      return false;
    }
    return true;
  }

  _recordSuccess(providerName) {
    const state = this._getState(providerName);
    const wasCooledDown = state.cooldownUntil !== null || state.consecutiveFailures > 0;
    state.consecutiveFailures = 0;
    state.cooldownUntil = null;
    state.lastSuccessAt = new Date(this.nowFn()).toISOString();
    state.successCount += 1;
    if (wasCooledDown) {
      console.log(`[Orchestrator] Provider "${providerName}" recovered and exited cooldown.`);
    }
  }

  _recordFailure(providerName, errorMessage) {
    const state = this._getState(providerName);
    const now = this.nowFn();
    state.consecutiveFailures += 1;
    state.failureCount += 1;
    state.lastError = errorMessage;
    state.lastFailureAt = new Date(now).toISOString();

    if (state.consecutiveFailures >= this.failureThreshold) {
      state.cooldownUntil = now + this.cooldownMs;
      console.warn(
        `[Orchestrator] Provider "${providerName}" entered cooldown for ${Math.round(this.cooldownMs / 1000)}s after ${state.consecutiveFailures} consecutive failure(s): ${errorMessage}`
      );
    }
  }

  resetCircuitBreakers() {
    for (const state of this.circuitState.values()) {
      state.consecutiveFailures = 0;
      state.cooldownUntil = null;
      state.lastError = null;
    }
  }

  /**
   * Provider-agnostic single-provider invocation interface
   */
  async evaluateWithProvider(providerName, payload) {
    const provider = this.providers[providerName];
    if (!provider) {
      throw new Error(`Unknown evaluation provider: ${providerName}`);
    }
    const output = await provider.evaluateSubmission(payload);
    return {
      ...output,
      evaluationProvider: output.provider || providerName,
    };
  }

  /**
   * Executes evaluation strictly sequentially along AI_PROVIDER_ORDER.
   * Never calls two providers concurrently for the same submission.
   */
  async evaluateSubmission(payload) {
    // Only honor AI_MOCK in explicit test environment when using default providers
    if (!this.isCustomProviders && process.env.NODE_ENV === 'test' && process.env.AI_MOCK === 'true') {
      const start = this.nowFn();
      const mockEval = azureOpenAIService.generateMockEvaluation({
        taskTitle: payload.taskTitle,
        requiredSkills: payload.requiredSkills,
        difficulty: payload.difficulty,
        submissionType: payload.submissionType,
      });
      return {
        ...mockEval,
        evaluationProvider: 'mock',
        evaluationProviderAttempts: [
          {
            provider: 'mock',
            status: 'succeeded',
            durationMs: Math.max(0, this.nowFn() - start),
          },
        ],
      };
    }

    const order = this.getProviderOrder();
    const attempts = [];

    for (const providerName of order) {
      if (this.isInCooldown(providerName)) {
        const state = this._getState(providerName);
        const remainingSec = Math.max(1, Math.ceil((state.cooldownUntil - this.nowFn()) / 1000));
        const reason = `Skipped due to circuit-breaker cooldown (${remainingSec}s remaining; last error: ${state.lastError || 'unknown'})`;
        console.warn(`[Orchestrator] Skipping "${providerName}" — ${reason}`);
        attempts.push({
          provider: providerName,
          status: 'skipped_cooldown',
          error: reason,
          durationMs: 0,
        });
        continue;
      }

      const start = this.nowFn();
      try {
        console.log(`[Orchestrator] Attempting evaluation via provider "${providerName}"...`);
        const evaluation = await this.evaluateWithProvider(providerName, payload);
        const durationMs = Math.max(0, this.nowFn() - start);
        this._recordSuccess(providerName);

        attempts.push({
          provider: providerName,
          status: 'succeeded',
          durationMs,
        });

        return {
          ...evaluation,
          evaluationProvider: providerName,
          evaluationProviderAttempts: attempts,
        };
      } catch (err) {
        const durationMs = Math.max(0, this.nowFn() - start);
        this._recordFailure(providerName, err.message);
        attempts.push({
          provider: providerName,
          status: 'failed',
          error: err.message,
          durationMs,
        });
        console.warn(`[Orchestrator] Provider "${providerName}" failed (${durationMs}ms): ${err.message}`);
      }
    }

    const summary = attempts
      .map((a) => `${a.provider} [${a.status}]: ${a.error || 'failed'}`)
      .join(' | ');
    const error = new Error(`All AI evaluation providers failed or are in cooldown: ${summary}`);
    error.attempts = attempts;
    throw error;
  }

  getStatus() {
    this._ensureCircuitEntries();
    const order = this.getProviderOrder();
    const now = this.nowFn();

    const providers = order.map((name) => {
      const provider = this.providers[name];
      const state = this._getState(name);
      const inCooldown = this.isInCooldown(name);

      return {
        name,
        configured: typeof provider?.isConfigured === 'function' ? provider.isConfigured() : Boolean(provider),
        model: provider?.model || provider?.deploymentName || 'unknown',
        inCooldown,
        cooldownUntil: state.cooldownUntil ? new Date(state.cooldownUntil).toISOString() : null,
        cooldownRemainingSec: inCooldown ? Math.max(0, Math.ceil((state.cooldownUntil - now) / 1000)) : 0,
        consecutiveFailures: state.consecutiveFailures,
        successCount: state.successCount,
        failureCount: state.failureCount,
        lastError: state.lastError,
        lastFailureAt: state.lastFailureAt,
        lastSuccessAt: state.lastSuccessAt,
      };
    });

    return {
      providerOrder: order,
      mockMode: process.env.NODE_ENV === 'test' && process.env.AI_MOCK === 'true',
      cooldownMs: this.cooldownMs,
      failureThreshold: this.failureThreshold,
      providers,
    };
  }
}

const aiProviderOrchestrator = new AIProviderOrchestrator();

export const evaluateWithProvider = (providerName, payload) =>
  aiProviderOrchestrator.evaluateWithProvider(providerName, payload);

export default aiProviderOrchestrator;

