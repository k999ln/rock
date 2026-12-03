package dev.rock.shell;

import org.json.JSONArray;
import org.json.JSONObject;

/** Known text fields only. Original bytes remain in the Broker and optional detail view. */
final class SkyResultText {
    static String read(String original) {
        if (original == null || original.isEmpty()) return "保存された成果の本文はありません。";
        String trimmed = original.trim();
        if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return original;
        if (trimmed.startsWith("[")) {
            String first = trimmed.substring(1).stripLeading();
            if (!trimmed.endsWith("]") || first.isEmpty() || "\"{[-0123456789tfn]".indexOf(first.charAt(0)) < 0) return original;
            try { new JSONArray(trimmed); }
            catch (Exception ordinaryText) { return original; }
            return "成果はデータの一覧です。元のデータを詳しい記録で確認してください。";
        }
        try {
            JSONObject document = new JSONObject(trimmed);
            StringBuilder text = new StringBuilder();
            JSONArray artifacts = document.optJSONArray("artifacts");
            boolean omitted = artifacts != null && artifacts.length() > 16;
            if (artifacts != null) for (int i = 0; i < Math.min(16, artifacts.length()); i++) {
                JSONObject artifact = artifacts.optJSONObject(i); if (artifact == null) continue;
                append(text, artifact.opt("name")); append(text, artifact.opt("description"));
                JSONArray parts = artifact.optJSONArray("textParts");
                omitted |= parts != null && parts.length() > 128;
                if (parts != null) for (int j = 0; j < Math.min(128, parts.length()); j++) append(text, parts.opt(j));
            }
            if (artifacts == null) {
                for (String key : new String[]{"summary", "body", "text", "answer", "resultText"}) append(text, document.opt(key));
            }
            if (omitted || document.optBoolean("truncated") || document.optInt("omittedNonTextParts") > 0)
                append(text, "一部の文章や添付は、この成果に含まれていません。");
            return text.length() == 0 ? "成果を受け取りました。文章として読める部分がないため、元のデータを詳しい記録で確認してください。" : text.toString();
        } catch (Exception invalid) { return "成果の形式を確認できません。元のデータを詳しい記録で確認してください。"; }
    }
    private static void append(StringBuilder text, Object value) {
        if (!(value instanceof String) || ((String)value).isBlank()) return;
        if (text.length() > 0) text.append("\n\n"); text.append((String)value);
    }
    static String export(String original) {
        return "保存した成果\n\n" + read(original) + "\n\n内容を元の資料と比べて確認してください。この文章はSkyを開かずに読めます。\n";
    }
}
