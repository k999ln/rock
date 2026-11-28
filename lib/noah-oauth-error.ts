import { NoahAgentError } from './noah-agent-upload.ts';
/** This owner's authorization failed; it says nothing about the public service. */
export class NoahOAuthRequired extends NoahAgentError {
  constructor() {
    super(
      '接続先での認証が必要です。操作の設定から接続を確認してください。',
      409,
    );
  }
}
