package dev.rock.shell;

/** Display only. Never changes the Broker state, permission, retry policy or stored text. */
final class SkyLanguage {
    static String workState(String value, boolean failed, boolean paused) {
        if (failed || "failed".equals(value)) return "対応が必要";
        if ("review".equals(value)) return "成果の確認待ち";
        if ("completed".equals(value)) return "確認済み";
        if ("cancelled".equals(value)) return "停止済み";
        if ("active".equals(value)) return paused ? "一時停止中" : "作業中";
        return "結果を確認できません";
    }
    static String executionState(String value) {
        if (value == null) return "結果を確認できません";
        switch (value) {
            case "review": return "成果の確認待ち";
            case "completed": return "処理が終了";
            case "remote_completed": return "相手側の処理が終了";
            case "cancelled": case "remote_cancelled": return "停止済み";
            case "cancelled_before_dispatch": return "送信前に取り消し済み";
            case "awaiting_approval": return "あなたの確認待ち";
            case "prepared": case "queued": case "approved_waiting_for_submission": return "実行待ち";
            case "active": case "running": case "working": case "submitted": return "作業中";
            case "dispatching": case "dispatch_submitting": case "sending": return "送信中";
            case "awaiting_remote_input": return "追加の入力待ち";
            case "cancel_requested": case "cancel_submitting": case "cancellation_requested": return "停止の確認待ち";
            case "cancel_unconfirmed": case "cancellation_unconfirmed": return "停止できたか未確認";
            case "remote_failed": return "相手側で作業が失敗";
            case "failed": case "quality_failed": return "作業を完了できませんでした";
            case "remote_rejected": case "rejected": case "blocked": return "作業を始められません";
            case "HELD": case "reserved": return "利用額を予約済み";
            case "SETTLED": case "wallet_settled": return "利用額を確定済み";
            case "RELEASED": case "released": return "利用額の予約を解除済み";
            case "owner_confirmed": return "本人の承認済み";
            case "owner_confirmation_required": return "本人の承認待ち";
            case "broker_authorized": return "端末の実行許可を登録済み";
            case "expired": return "有効時間が過ぎました";
            default: return "結果を確認できません";
        }
    }
    static String nextAction(String value) {
        if ("review".equals(value)) return "元の資料と比べて、合っていれば確認済みにしてください。";
        if ("completed".equals(value)) return "必要な成果を手元に保存してください。外部への送信や支払いは別に確認します。";
        if ("cancelled".equals(value)) return "停止前の成果や費用がある場合は、履歴も確認してください。";
        if ("active".equals(value)) return "進み具合を確認できます。必要ならこの仕事を停止してください。";
        return "同じ操作を重ねず、最新の状態を読み直してください。";
    }
    static String issue(String code) {
        if ("OWNED_AGENT_INSTRUCTIONS_TOO_LONG".equals(code) || "TEXT_REQUEST_TOO_LONG".equals(code)) return "役割と依頼が長いため、処理を始めていません。大事なことに絞り、短くして確認してください。";
        if ("WORK_LIMIT_REACHED".equals(code)) return "保存できる仕事の数が上限に達しました。これまでの成果は残っています。新しい仕事の追加には、保存枠の見直しが必要です。";
        if ("ADDON_CAPACITY_REACHED".equals(code)) return "作成・追加できる数の上限です。使わない役割やモデルを確認してください。保存した成果は残っています。";
        if ("DEVICE_LOCKED".equals(code)) return "端末のロックを解除して、もう一度内容を確認してください。";
        if ("LOCAL_MODEL_RESPONSE_FAILED".equals(code) || "INVALID_LOCAL_DRAFT_TEXT".equals(code) || "INVALID_LOCAL_DRAFT_JSON".equals(code)) return "モデルの回答を成果として確認できず、保存前に止めました。役割や依頼を短くするか、別の導入済みモデルを確認してください。";
        if ("LOCAL_GENERATION_TIMED_OUT".equals(code)) return "文章の作成が制限時間を超えました。途中までの成果と仕事の状態を確認してください。";
        if ("AGENT_TOOL_INPUT_INVALID".equals(code)) return "作った下書きが、次のツールに渡せる形になっていません。内容を確認してください。";
        if ("AGENT_TOOL_AUTHORITY_INVALID".equals(code)) return "このエージェントを使えるか確認できません。Skyで設定と許可を確認してください。";
        if (code != null && (code.startsWith("MODEL_PROFILE") || "LOCAL_AI_NOT_READY".equals(code))) return "この仕事に使うsiを確認できません。端末内siの接続を確認してください。";
        if ("LOCAL_REQUEST_REPLAN_REQUIRED".equals(code)) return "以前の版で作った依頼です。履歴を確認し、新しい依頼として準備してください。";
        if (java.util.Set.of("IDEA_BATCH_COUNT_MISMATCH", "IDEA_NUMBER_MISMATCH", "DUPLICATE_OR_INVALID_IDEA").contains(code == null ? "" : code)) return "作った案の数や重複に問題があり、保存前に停止しました。すでに保存した案を確認してください。";
        return "この作業を進められませんでした。同じ操作を重ねず、履歴と接続を確認してください。";
    }
}
