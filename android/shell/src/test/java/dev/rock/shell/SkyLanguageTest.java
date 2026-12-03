package dev.rock.shell;
import org.junit.Test;
import static org.junit.Assert.*;

public final class SkyLanguageTest {
    @Test public void unknownAndRemoteCompletionNeverBecomeConfirmedWork() {
        assertEquals("確認済み", SkyLanguage.workState("completed", false, false));
        assertEquals("成果の確認待ち", SkyLanguage.workState("review", false, false));
        assertEquals("結果を確認できません", SkyLanguage.workState("future_state", false, false));
        assertEquals("結果を確認できません", SkyLanguage.workState(null, false, false));
        assertEquals("相手側の処理が終了", SkyLanguage.executionState("remote_completed"));
        assertEquals("処理が終了", SkyLanguage.executionState("completed"));
        assertEquals("停止できたか未確認", SkyLanguage.executionState("cancel_unconfirmed"));
        assertTrue(SkyLanguage.nextAction("future_state").contains("同じ操作を重ねず"));
    }
    @Test public void errorsDoNotEchoCodesPathsOrCredentials() {
        for(String error: new String[]{null, "UNKNOWN_TOKEN_SECRET", "/private/owner/source.txt", "Bearer private"}) {
            String shown=SkyLanguage.issue(error);
            assertFalse(shown.contains("SECRET")); assertFalse(shown.contains("private"));
            assertTrue(shown.contains("履歴と接続"));
        }
        assertTrue(SkyLanguage.issue("LOCAL_GENERATION_TIMED_OUT").contains("制限時間"));
        assertTrue(SkyLanguage.issue("WORK_LIMIT_REACHED").contains("これまでの成果は残っています"));
    }
    @Test public void ordinaryTextIsNeverRewrittenAndKnownArtifactTextIsEscapedByNativeTextView() {
        String text="本人が書いたProviderとrevisionという文字\n<script>資料の文字</script>";
        assertEquals(text,SkyResultText.read(text));
        String document="{\"artifacts\":[{\"name\":\"案内文\",\"textParts\":[\"集合は10時です\"]}],\"truncated\":true}";
        assertTrue(SkyResultText.read(document).contains("集合は10時です"));
        assertTrue(SkyResultText.read(document).contains("一部の文章"));
        assertFalse(SkyResultText.read(document).contains("textParts"));
        assertTrue(SkyResultText.read("{\"token\":\"private\"}").contains("詳しい記録"));
        assertFalse(SkyResultText.read("{\"token\":\"private\"}").contains("private"));
    }
    @Test public void bracketedTextAndDisplayLimitsRemainExplicit() throws Exception {
        assertEquals("[資料] 本人の文章",SkyResultText.read("[資料] 本人の文章"));
        org.json.JSONArray parts=new org.json.JSONArray();for(int i=0;i<129;i++)parts.put("文章"+i);
        String json=new org.json.JSONObject().put("artifacts",new org.json.JSONArray().put(new org.json.JSONObject().put("textParts",parts))).toString();
        assertTrue(SkyResultText.read(json).contains("一部の文章"));
        assertFalse(SkyResultText.read(json).contains("文章128"));
    }
    @Test public void standaloneExportIsPlainTextWithoutChangingTheOriginal() {
        String original="確認用の案内文です。";
        assertTrue(SkyResultText.export(original).contains(original));
        assertTrue(SkyResultText.export(original).contains("Skyを開かずに読めます"));
        assertEquals("確認用の案内文です。",original);
    }
    @Test public void sameFixtureAsWebPreservesTheMeaningOfEveryState() throws Exception {
        try(java.io.InputStream input=getClass().getClassLoader().getResourceAsStream("sky-language-fixture.json")) {
            assertNotNull(input);
            org.json.JSONObject fixture=new org.json.JSONObject(new String(input.readAllBytes(),java.nio.charset.StandardCharsets.UTF_8));
            for(String scope:new String[]{"work","execution"}) {
                org.json.JSONArray rows=fixture.getJSONArray(scope);
                for(int i=0;i<rows.length();i++) {
                    org.json.JSONObject row=rows.getJSONObject(i);
                    assertEquals(row.getString("label"),"work".equals(scope)?SkyLanguage.workState(row.getString("state"),false,false):SkyLanguage.executionState(row.getString("state")));
                }
            }
        }
    }

}
