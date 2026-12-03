package dev.rock.shell;

import android.app.Activity;
import android.app.Instrumentation;
import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.view.accessibility.AccessibilityNodeInfo;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.SystemClock;
import android.provider.MediaStore;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.TextView;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Owner's real device and real signed Broker. Only synthetic new article jobs are changed. */
@RunWith(AndroidJUnit4.class)
public final class SkyLanguagePhysicalTest {
    private final Instrumentation instrument = InstrumentationRegistry.getInstrumentation();
    private Context context() { return instrument.getTargetContext(); }
    private void ui(Runnable run) { instrument.runOnMainSync(run); }
    private static Object field(Object target,String name) {
        try { Field f=target.getClass().getDeclaredField(name); f.setAccessible(true); return f.get(target); }
        catch(Exception error) { throw new AssertionError(error); }
    }
    private static void set(Object target,String name,Object value) {
        try { Field f=target.getClass().getDeclaredField(name); f.setAccessible(true); f.set(target,value); }
        catch(Exception error) { throw new AssertionError(error); }
    }
    private static Object call(Object target,String name,Class<?>[] types,Object... args) {
        try { Method m=target.getClass().getDeclaredMethod(name,types); m.setAccessible(true); return m.invoke(target,args); }
        catch(Exception error) { throw new AssertionError(error); }
    }
    private MainActivity launch() { return (MainActivity)instrument.startActivitySync(new Intent(context(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
    private static Button button(View root,String name) {
        if(root instanceof Button && name.equals(((Button)root).getText().toString()))return (Button)root;
        if(root instanceof ViewGroup)for(int i=0;i<((ViewGroup)root).getChildCount();i++){Button b=button(((ViewGroup)root).getChildAt(i),name);if(b!=null)return b;}
        return null;
    }
    private static String visibleText(View view) {
        if(view.getVisibility()!=View.VISIBLE)return "";
        StringBuilder text=new StringBuilder();if(view instanceof TextView)text.append(((TextView)view).getText()).append('\n');
        if(view instanceof ViewGroup)for(int i=0;i<((ViewGroup)view).getChildCount();i++)text.append(visibleText(((ViewGroup)view).getChildAt(i)));
        return text.toString();
    }
    private File folder() {File f=new File(context().getExternalFilesDir(null),"sky-language");assertTrue(f.isDirectory()||f.mkdirs());return f;}
    private void capture(String name) throws Exception {
        instrument.waitForIdleSync(); Bitmap bitmap=instrument.getUiAutomation().takeScreenshot();assertNotNull(bitmap);
        try(FileOutputStream out=new FileOutputStream(new File(folder(),name))){assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG,100,out));}finally{bitmap.recycle();}
    }
    private void saveReport(JSONObject report) throws Exception {try(FileOutputStream out=new FileOutputStream(new File(folder(),"physical-report.json"))){out.write(report.toString(2).getBytes(StandardCharsets.UTF_8));}}
    private JSONObject find(JSONObject snapshot,String id) throws Exception {
        JSONArray rows=snapshot.getJSONArray("works");for(int i=0;i<rows.length();i++)if(id.equals(rows.getJSONObject(i).optString("id")))return rows.getJSONObject(i);return null;
    }
    private JSONObject waitState(ShellConnection broker,String id,String expected) throws Exception {
        long end=SystemClock.elapsedRealtime()+60000;JSONObject work=null;
        while(SystemClock.elapsedRealtime()<end){work=find(new JSONObject(broker.snapshot()),id);if(work!=null&&expected.equals(work.optString("state")))return work; if(work!=null&&"review".equals(expected)){JSONArray runs=work.optJSONArray("runs");if(runs!=null)for(int i=0;i<runs.length();i++)if(java.util.Set.of("failed","needs_review").contains(runs.getJSONObject(i).optString("state")))fail("Synthetic Tool stopped: "+runs.toString());} SystemClock.sleep(400);}
        fail("Synthetic work did not reach "+expected+"; last state="+(work==null?"missing":work.optString("state")));return null;
    }
    @Test public void unknownStateAndCloudResultUseOrdinaryWordsWithoutChangingStoredWork() throws Exception {
        ShellConnection broker=new ShellConnection(context());int before=new JSONObject(broker.snapshot()).getInt("totalWorkCount");
        MainActivity activity=launch();
        try {
            JSONObject unknown=new JSONObject().put("id",UUID.randomUUID().toString()).put("state","future_private_state").put("runs",new JSONArray());
            ui(()->{set(activity,"focusedWorkId",unknown.optString("id"));set(activity,"renderedWorkState",null);call(activity,"selectPage",new Class<?>[]{int.class},2);call(activity,"render",new Class<?>[]{JSONArray.class},new JSONArray().put(unknown));
                String shown=visibleText((View)field(activity,"jobs"));assertTrue(shown.contains("結果を確認できません"));assertTrue(shown.contains("最新の状態を読み直し"));assertFalse(shown.contains("future_private_state"));});
            JSONObject cloud=new JSONObject().put("artifacts",new JSONArray().put(new JSONObject().put("document",new JSONObject().put("artifacts",new JSONArray().put(new JSONObject().put("name","確認用メモ").put("textParts",new JSONArray().put("集合は10時です。")))))));
            String rendered=(String)call(activity,"formatCloudTaskDetail",new Class<?>[]{String.class,JSONObject.class},"agent-result",cloud);
            assertTrue(rendered.contains("集合は10時です。"));assertFalse(rendered.contains("textParts"));
            capture("unknown-state.png");
            assertEquals(before,new JSONObject(broker.snapshot()).getInt("totalWorkCount"));
        } finally{ui(activity::finish);}
    }
    @Test public void realArticleJobIsReviewedExportedAndStoppedWithExistingDataPreserved() throws Exception {
        ShellConnection broker=new ShellConnection(context());JSONObject before=new JSONObject(broker.snapshot());
        assertFalse("Existing global pause is preserved; do not resume other jobs",before.getBoolean("paused"));
        MainActivity activity=launch();String id=null,stopId=null;
        JSONObject report=new JSONObject().put("model","Pixel 10").put("scope","real signed Broker, two deterministic article tools, synthetic text; no model inference or cloud dispatch").put("beforeWorkCount",before.getInt("totalWorkCount"));
        try {
            String marker="試験用の案内文";
            ui(()->{call(activity,"selectPage",new Class<?>[]{int.class},2);((View)field(activity,"manualToolPanel")).setVisibility(View.VISIBLE);
                ((EditText)field(activity,"markdown")).setText("# "+marker+"\n\n集合は10時です。（出典: [A](https://example.test/source)）\n\n次の詳しい手順です。会場で案内を確認します。");
                ((EditText)field(activity,"summary")).setText("- 集合は10時\n- 案内を確認\n- 試験用で実際の案内・販売ではありません");
                ((EditText)field(activity,"paid")).setText("会場で確認すること");
                ((EditText)field(activity,"url")).setText("https://note.com/example/n/sky_language_test");
                ((EditText)field(activity,"cutoff")).setText("4");((EditText)field(activity,"price")).setText("500");
                ((CheckBox)field(activity,"consent")).setChecked(true);((CheckBox)field(activity,"sample")).setChecked(false);
                ((Button)field(activity,"articleSubmitButton")).performClick();});
            long end=SystemClock.elapsedRealtime()+15000;
            while(id==null&&SystemClock.elapsedRealtime()<end){final String[] selected={null};ui(()->selected[0]=(String)field(activity,"focusedWorkId"));id=selected[0];if(id==null)SystemClock.sleep(200);}
            assertNotNull("Actual UI submission must produce a new work",id);assertNull(find(before,id));
            waitState(broker,id,"review");String selectedId=id;
            JSONObject reviewSnapshot=new JSONObject(broker.snapshot());
            ui(()->{set(activity,"focusedWorkId",selectedId);set(activity,"renderedWorkState",null);call(activity,"render",new Class<?>[]{JSONArray.class},reviewSnapshot.optJSONArray("works"));});
            long outputEnd=SystemClock.elapsedRealtime()+10000;boolean readable=false;
            while(SystemClock.elapsedRealtime()<outputEnd){final boolean[] found={false};ui(()->found[0]=visibleText((View)field(activity,"jobs")).contains("集合は10時"));if(found[0]){readable=true;break;}SystemClock.sleep(200);}
            assertTrue("The visible result must contain the actual article text",readable);
            ui(()->{String shown=visibleText((View)field(activity,"jobs"));assertTrue(shown.contains("成果の確認待ち"));assertTrue(shown.contains("次にすること"));assertFalse(shown.contains(selectedId));});
            capture("review.png");
            ui(()->{
                View jobs=(View)field(activity,"jobs");fillReview(jobs);
                Button confirm=button(jobs,"確認して完了");assertNotNull(confirm);confirm.performClick();});
            waitState(broker,id,"completed");
            JSONObject confirmed=new JSONObject(broker.snapshot());ui(()->{set(activity,"renderedWorkState",null);call(activity,"render",new Class<?>[]{JSONArray.class},confirmed.optJSONArray("works"));});
            capture("confirmed.png");
            ContentValues values=new ContentValues();values.put(MediaStore.MediaColumns.DISPLAY_NAME,"Skyの成果（表示確認）.txt");values.put(MediaStore.MediaColumns.MIME_TYPE,"text/plain");values.put(MediaStore.MediaColumns.RELATIVE_PATH,"Download/");
            Uri destination=context().getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,values);assertNotNull(destination);
            ui(()->{set(activity,"artifactExportWorkId",selectedId);call(activity,"onActivityResult",new Class<?>[]{int.class,int.class,Intent.class},203,Activity.RESULT_OK,new Intent().setData(destination));});
            String saved="";long saveEnd=SystemClock.elapsedRealtime()+10000;
            while(SystemClock.elapsedRealtime()<saveEnd){try(java.io.InputStream input=context().getContentResolver().openInputStream(destination)){saved=new String(input.readAllBytes(),StandardCharsets.UTF_8);}catch(java.io.FileNotFoundException pendingWrite){ /* The export worker has not opened the new file yet. */ }if(saved.contains("Skyを開かずに読めます"))break;SystemClock.sleep(200);}
            assertTrue(saved.contains("集合は10時"));assertTrue(saved.contains("Skyを開かずに読めます"));assertFalse(saved.contains(selectedId));
            try(FileOutputStream out=new FileOutputStream(new File(folder(),"export.txt"))){out.write(saved.getBytes(StandardCharsets.UTF_8));}
            report.put("workId",id).put("confirmed",true).put("exportUri",destination.toString()).put("exportBytes",saved.getBytes(StandardCharsets.UTF_8).length);
            String input=new JSONObject().put("markdown","# 停止確認\n停止するための試験用文章です。").put("summary","- 確認\n- 停止\n- 保存").put("afterChars",4).put("price",500).put("paidContents","試験").put("noteUrl","https://note.com/example/n/stop_test").toString();
            stopId=broker.submit(UUID.randomUUID().toString(),input,true,true);broker.cancel(stopId);waitState(broker,stopId,"cancelled");
            JSONObject finalSnapshot=new JSONObject(broker.snapshot());String stopped=stopId;
            ui(()->{set(activity,"focusedWorkId",stopped);set(activity,"renderedWorkState",null);call(activity,"render",new Class<?>[]{JSONArray.class},finalSnapshot.optJSONArray("works"));assertTrue(visibleText((View)field(activity,"jobs")).contains("停止済み"));});
            capture("stopped.png");
            assertEquals(before.getInt("totalWorkCount")+2,finalSnapshot.getInt("totalWorkCount"));assertEquals(before.getBoolean("paused"),finalSnapshot.getBoolean("paused"));
            report.put("stopWorkId",stopId).put("stopConfirmed",true).put("afterWorkCount",finalSnapshot.getInt("totalWorkCount")).put("globalPausePreserved",true).put("status","passed");saveReport(report);
        } finally {
            if(id!=null){JSONObject row=find(new JSONObject(broker.snapshot()),id);if(row!=null&&java.util.Set.of("active","review").contains(row.optString("state")))broker.cancel(id);}
            if(stopId!=null){JSONObject row=find(new JSONObject(broker.snapshot()),stopId);if(row!=null&&"active".equals(row.optString("state")))broker.cancel(stopId);}
            ui(activity::finish);
        }
    }
    @Test public void existingSyntheticResultExportsThroughTheSystemPickerAndANewJobStopsFromTheScreen() throws Exception {
        ShellConnection broker=new ShellConnection(context());JSONObject before=new JSONObject(broker.snapshot());
        File receiptFile=new File(folder(),"physical-report.json");
        assertTrue("this run synthetic article receipt",receiptFile.isFile());
        JSONObject receipt=new JSONObject(new String(java.nio.file.Files.readAllBytes(receiptFile.toPath()),StandardCharsets.UTF_8));
        String id=receipt.getString("workId");JSONObject row=find(before,id);assertNotNull(row);
        assertTrue(java.util.Set.of("review","completed").contains(row.optString("state")));
        String original=broker.result(id);assertTrue(original.contains("集合は10時"));
        MainActivity activity=launch();String stopId=null;
        String filename="Skyの成果（端末確認"+System.currentTimeMillis()+"）.txt";
        JSONObject report=new JSONObject().put("source","this run synthetic article; read only")
            .put("sourceArtifactSha256",sha256(original)).put("originalState",row.optString("state"))
            .put("filename",filename).put("beforeWorkCount",before.getInt("totalWorkCount"));
        try {
            ui(()->{call(activity,"selectPage",new Class<?>[]{int.class},2);set(activity,"focusedWorkId",id);set(activity,"renderedWorkState",null);call(activity,"render",new Class<?>[]{JSONArray.class},before.optJSONArray("works"));});
            long end=SystemClock.elapsedRealtime()+15000;boolean read=false;
            while(SystemClock.elapsedRealtime()<end){final boolean[] shown={false};ui(()->shown[0]=visibleText((View)field(activity,"jobs")).contains("集合は10時"));if(shown[0]){read=true;break;}SystemClock.sleep(200);}
            assertTrue(read);capture("saved-result.png");
            ui(()->{Button save=button((View)field(activity,"jobs"),"ファイルに保存");assertNotNull(save);save.performClick();});
            android.view.accessibility.AccessibilityNodeInfo edit=null;end=SystemClock.elapsedRealtime()+10000;
            while(edit==null&&SystemClock.elapsedRealtime()<end){edit=findNode(instrument.getUiAutomation().getRootInActiveWindow(),null,true);if(edit==null)SystemClock.sleep(150);}
            assertNotNull("real Android file picker name field",edit);
            android.os.Bundle arguments=new android.os.Bundle();arguments.putCharSequence(android.view.accessibility.AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,filename);
            assertTrue(edit.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_SET_TEXT,arguments));
            clickSystemButton(true, "保存", "Save");
            end=SystemClock.elapsedRealtime()+15000;boolean saved=false;
            while(SystemClock.elapsedRealtime()<end){final boolean[] done={false};ui(()->done[0]=((TextView)field(activity,"message")).getText().toString().contains("確認した保存先へ成果を書き出しました"));if(done[0]){saved=true;break;}SystemClock.sleep(200);}
            String[] exportStatus = {""};
            ui(() -> exportStatus[0] = ((TextView)field(activity, "message")).getText().toString());
            assertTrue("actual system picker must return and the real export must finish: " + exportStatus[0], saved);
            report.put("systemPickerSaved",true);
            assertEquals(original,broker.result(id));assertEquals(row.optString("state"),find(new JSONObject(broker.snapshot()),id).optString("state"));
            String input=new JSONObject().put("markdown","# 停止確認\n新しく作った試験用文章です。").put("summary","- 確認\n- 停止\n- 保存").put("afterChars",4).put("price",500).put("paidContents","試験").put("noteUrl","https://note.com/example/n/stop_test").toString();
            stopId=broker.submit(UUID.randomUUID().toString(),input,true,true);String stopped=stopId;
            JSONObject current=new JSONObject(broker.snapshot());
            ui(()->{set(activity,"focusedWorkId",stopped);set(activity,"renderedWorkState",null);call(activity,"render",new Class<?>[]{JSONArray.class},current.optJSONArray("works"));Button stop=button((View)field(activity,"jobs"),"この仕事を中止");assertNotNull(stop);stop.performClick();});
            clickSystemButton(false, "中止する", "Cancel work");waitState(broker,stopped,"cancelled");
            JSONObject after=new JSONObject(broker.snapshot());ui(()->{set(activity,"renderedWorkState",null);call(activity,"render",new Class<?>[]{JSONArray.class},after.optJSONArray("works"));assertTrue(visibleText((View)field(activity,"jobs")).contains("停止済み"));});capture("stopped-from-screen.png");
            assertEquals(before.getInt("totalWorkCount")+1,after.getInt("totalWorkCount"));assertEquals(before.getBoolean("paused"),after.getBoolean("paused"));
            report.put("newSyntheticJobStoppedFromScreen",true).put("existingArtifactUnchanged",true).put("globalPausePreserved",true).put("afterWorkCount",after.getInt("totalWorkCount")).put("status","passed");
            java.nio.file.Files.write(new File(folder(),"readback-report.json").toPath(),report.toString(2).getBytes(StandardCharsets.UTF_8));
        } finally {
            // A failed picker assertion must not leave a system activity in front of the next test.
            for (int attempt = 0; attempt < 2 &&
                    isDocumentPicker(instrument.getUiAutomation().getRootInActiveWindow()); attempt++) {
                instrument.getUiAutomation().performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK);
                SystemClock.sleep(250);
            }
            try {
                if (stopId != null) {
                    JSONObject own = find(new JSONObject(broker.snapshot()), stopId);
                    if (own != null && "active".equals(own.optString("state"))) broker.cancel(stopId);
                }
            } finally {
                ui(activity::finish);
            }
        }
    }
    private static String sha256(String text) throws Exception {
        byte[] digest=java.security.MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));StringBuilder result=new StringBuilder();for(byte b:digest)result.append(String.format("%02x",b&255));return result.toString();
    }
    private static boolean isDocumentPicker(AccessibilityNodeInfo node) {
        return node != null && node.getPackageName() != null
            && node.getPackageName().toString().endsWith(".documentsui");
    }
    private static AccessibilityNodeInfo findNode(AccessibilityNodeInfo root, String text, boolean edit) {
        if (root == null) return null;
        if (edit && root.isEditable() && root.isVisibleToUser() && isDocumentPicker(root)) return root;
        if (!edit && root.isVisibleToUser()) {
            CharSequence label = root.getText();
            CharSequence description = root.getContentDescription();
            String viewId = root.getViewIdResourceName();
            if ((label != null && text.equalsIgnoreCase(label.toString().trim()))
                || (description != null && text.equalsIgnoreCase(description.toString().trim()))
                || ("Save".equals(text) && isDocumentPicker(root) && viewId != null
                    && (viewId.endsWith(":id/button_save") || viewId.endsWith(":id/action_menu_save")))) return root;
        }
        for (int i = 0; i < root.getChildCount(); i++) {
            AccessibilityNodeInfo found = findNode(root.getChild(i), text, edit);
            if (found != null) return found;
        }
        return null;
    }
    private void clickSystemButton(boolean requirePicker, String... names) {
        android.app.UiAutomation automation = instrument.getUiAutomation();
        AccessibilityServiceInfo info = automation.getServiceInfo();
        int originalFlags = info.flags;
        info.flags |= AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS;
        automation.setServiceInfo(info);
        try {
            long end = SystemClock.elapsedRealtime() + 10_000;
            while (SystemClock.elapsedRealtime() < end) {
                AccessibilityNodeInfo root = automation.getRootInActiveWindow();
                if (!requirePicker || isDocumentPicker(root)) {
                    for (String name : names) {
                        AccessibilityNodeInfo node = findNode(root, name, false);
                        while (node != null && !node.isClickable()) node = node.getParent();
                        if (node != null && node.isEnabled()
                            && node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return;
                    }
                }
                SystemClock.sleep(150);
            }
            fail("Expected system action not found: " + java.util.Arrays.toString(names));
        } finally {
            info.flags = originalFlags;
            automation.setServiceInfo(info);
        }
    }
    private static boolean fillReview(View root) {
        if(root instanceof EditText){((EditText)root).setText("試験用の原稿と内容を確認しました。");return true;}
        if(root instanceof ViewGroup)for(int i=0;i<((ViewGroup)root).getChildCount();i++)if(fillReview(((ViewGroup)root).getChildAt(i)))return true;
        return false;
    }
}
