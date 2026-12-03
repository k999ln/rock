/** Noah composes the saved role; Eve supplies shared inference. This is not a billing grant. */
export type NoahEveRun = {
  schema: 'noah.eve-run/1'; agentId: string; agentRevision: number; agentName: string;
  requestDigest: string; profileId: string; model: string; executionKind: 'local-test' | 'local-model' | 'os-cloud'; artifactSha256?: string; finishReason?: 'stop' | 'length';
  state: 'sending' | 'observed' | 'unconfirmed'; outputLimit: number;
  startedAt: number; finishedAt?: number; responseId?: string;
  usage?: { inputTokens: number; outputTokens: number; totalTokens: number; elapsedMs: number };
  result?: string; error?: string;
  providerJobId?: string; reportedModel?: string; costBasis?: 'anonymous-classic-free-tier';
  chargeMinor: 0 | null; invoiceVerified: false;
};
export type NoahEveConnection = {
  state: 'unconfigured' | 'deployment_pending' | 'local_test_available' | 'local_model_available' | 'os_cloud_available';
  model: string | null; profileId: string | null; executionKind: 'local-test' | 'local-model' | 'os-cloud' | null;
  maxRuns: number; maxInputBytes: number; maxOutputTokens: number; expiresAt: number | null;
  message: string;
};
export type NoahEveRecord = { id: string; status: string; revision: number; run: NoahEveRun };
export type NoahEveOverview = {
  ownerScope: string; connection: NoahEveConnection; records: NoahEveRecord[];
  totals: { runs: number; localModelRuns: number; measuredRuns: number; unconfirmedRuns: number; inputTokens: number; outputTokens: number; totalTokens: number; cloudRuns: number; cloudUnconfirmedRuns: number; chargeMinor: number | null };
};
