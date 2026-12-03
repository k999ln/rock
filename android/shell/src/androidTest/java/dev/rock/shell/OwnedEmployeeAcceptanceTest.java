package dev.rock.shell;

import android.app.AlertDialog;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.widget.*;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.lang.reflect.*;
import org.json.*;
import org.junit.*;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Explicit owner opt-in only. Creates the requested real staff and keeps their real results for review. */
@RunWith(AndroidJUnit4.class)
public final class OwnedEmployeeAcceptanceTest {
    final Instrumentation instrument=InstrumentationRegistry.getInstrumentation();
    void ui(Runnable action){instrument.runOnMainSync(action);}
    static Object field(Object target,String name){try{Field f=target.getClass().getDeclaredField(name);f.setAccessible(true);return f.get(target);}catch(Exception e){throw new AssertionError(e);}}
    static void set(Object target,String name,Object value){try{Field f=target.getClass().getDeclaredField(name);f.setAccessible(true);f.set(target,value);}catch(Exception e){throw new AssertionError(e);}}
    static Object call(Object target,String name,Class<?>[] types,Object... args){try{Method m=target.getClass().getDeclaredMethod(name,types);m.setAccessible(true);return m.invoke(target,args);}catch(Exception e){throw new AssertionError(e);}}
    static Button button(View view,String text){if(view instanceof Button&&text.contentEquals(((Button)view).getText()))return(Button)view;if(view instanceof ViewGroup)for(int i=0;i<((ViewGroup)view).getChildCount();i++){Button b=button(((ViewGroup)view).getChildAt(i),text);if(b!=null)return b;}return null;}
    static String text(View view){if(view.getVisibility()!=View.VISIBLE)return "";StringBuilder s=new StringBuilder();if(view instanceof TextView)s.append(((TextView)view).getText()).append('\n');if(view instanceof ViewGroup)for(int i=0;i<((ViewGroup)view).getChildCount();i++)s.append(text(((ViewGroup)view).getChildAt(i)));return s.toString();}
    File folder(){File f=new File(instrument.getTargetContext().getExternalFilesDir(null),"owned-employees");assertTrue(f.isDirectory()||f.mkdirs());return f;}
    void save(String name,String content)throws Exception{java.nio.file.Files.write(new File(folder(),name).toPath(),content.getBytes(StandardCharsets.UTF_8));}
    static JSONObject row(JSONObject snapshot,String id)throws Exception{JSONArray rows=snapshot.getJSONArray("works");for(int i=0;i<rows.length();i++)if(id.equals(rows.getJSONObject(i).optString("id")))return rows.getJSONObject(i);return null;}
    static String sha(String s)throws Exception{byte[] digest=java.security.MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));StringBuilder out=new StringBuilder();for(byte b:digest)out.append(String.format("%02x",b&255));return out.toString();}
    void capture(String name)throws Exception{android.graphics.Bitmap screen=instrument.getUiAutomation().takeScreenshot();assertNotNull(screen);try(java.io.FileOutputStream out=new java.io.FileOutputStream(new File(folder(),name))){assertTrue(screen.compress(android.graphics.Bitmap.CompressFormat.PNG,100,out));}finally{screen.recycle();}}
    AlertDialog waitDialog(MainActivity activity,String tag)throws Exception{
        long until=SystemClock.elapsedRealtime()+90000;AlertDialog[] found={null};
        while(SystemClock.elapsedRealtime()<until){ui(()->{AlertDialog d=(AlertDialog)field(activity,"skyAgentDialog");if(d!=null&&d.isShowing()&&d.getWindow().getDecorView().findViewWithTag(tag)!=null)found[0]=d;});if(found[0]!=null)return found[0];SystemClock.sleep(200);}
        final String[] status={""};ui(()->status[0]=((TextView)field(activity,"addonStatus")).getText().toString());fail("Agent screen did not open: "+tag+"; "+status[0]);return null;
    }
    JSONObject admitted(ShellConnection broker,String name)throws Exception{JSONArray rows=new JSONObject(broker.skyAddons()).getJSONArray("addons");for(int i=0;i<rows.length();i++){JSONObject row=rows.getJSONObject(i),d=row.getJSONObject("definition");if(name.equals(d.optString("name"))&&!row.optBoolean("revoked")&&"owner_created_private_definition_not_reviewed".equals(d.optString("authorProof")))return row;}return null;}
    JSONObject create(MainActivity activity,ShellConnection broker,JSONObject request)throws Exception{
        int works=new JSONObject(broker.snapshot()).getInt("totalWorkCount");
        ui(()->{call(activity,"selectPage",new Class<?>[]{int.class},1);Button create=button(((LinearLayout[])field(activity,"pageContent"))[1],"自分用の担当を作る");assertNotNull(create);create.performClick();});
        AlertDialog editor=waitDialog(activity,"owned-agent-name");
        ui(()->{View form=editor.getWindow().getDecorView();((EditText)form.findViewWithTag("owned-agent-name")).setText(request.optString("name"));((EditText)form.findViewWithTag("owned-agent-instructions")).setText(request.optString("instructions"));((RadioButton)form.findViewWithTag("owned-task-"+request.optString("task"))).setChecked(true);editor.getButton(-1).performClick();});
        AlertDialog admission=waitDialog(activity,"agent-admission-consent");
        ui(()->{View view=admission.getWindow().getDecorView();String shown=text(view);assertTrue(shown.contains(request.optString("name")));assertTrue(shown.contains(request.optString("instructions")));assertFalse(admission.getButton(-1).isEnabled());((CheckBox)view.findViewWithTag("agent-admission-consent")).setChecked(true);admission.getButton(-1).performClick();});
        long until=SystemClock.elapsedRealtime()+15000;JSONObject result=null;while(SystemClock.elapsedRealtime()<until){result=admitted(broker,request.getString("name"));if(result!=null)break;SystemClock.sleep(200);}assertNotNull("Actual UI creation must persist the owner definition",result);assertEquals(works,new JSONObject(broker.snapshot()).getInt("totalWorkCount"));return result;
    }
    String run(MainActivity activity,ShellConnection broker,JSONObject employee,JSONObject request)throws Exception{
        String digest=employee.getString("digest");
        ui(()->{call(activity,"selectPage",new Class<?>[]{int.class},1);set(activity,"focusedWorkId",null);
            call(activity,"openAddonAgent",new Class<?>[]{String.class,String.class},digest,request.optString("name"));});
        AlertDialog input=waitDialog(activity,"agent-real-request");ui(()->{((EditText)input.getWindow().getDecorView().findViewWithTag("agent-real-request")).setText(request.optString("request"));input.getButton(-1).performClick();});
        AlertDialog execution=waitDialog(activity,"agent-run-consent");ui(()->{CheckBox consent=execution.getWindow().getDecorView().findViewWithTag("agent-run-consent");assertFalse(consent.isChecked());assertFalse(execution.getButton(-1).isEnabled());consent.setChecked(true);execution.getButton(-1).performClick();execution.getButton(-1).performClick();});
        long until=SystemClock.elapsedRealtime()+90000;String[] work={null};while(SystemClock.elapsedRealtime()<until){ui(()->work[0]=(String)field(activity,"focusedWorkId"));if(work[0]!=null)return work[0];SystemClock.sleep(200);}fail("Real model work was not accepted; keep the same request ID for recovery");return null;
    }
    JSONObject waitReview(ShellConnection broker,String id)throws Exception{
        long until=SystemClock.elapsedRealtime()+240000;JSONObject work=null;
        while(SystemClock.elapsedRealtime()<until){work=row(new JSONObject(broker.snapshot()),id);if(work!=null){if("review".equals(work.optString("state")))return work;JSONArray runs=work.optJSONArray("runs");if(runs!=null)for(int i=0;i<runs.length();i++)if(java.util.Set.of("failed","needs_review").contains(runs.getJSONObject(i).optString("state")))fail("Actual Agent stopped before producing a valid result: "+runs); }SystemClock.sleep(400);}
        fail("Actual local model did not finish within the bounded trial; last="+(work==null?"missing":work.optString("state")));return null;
    }
    void render(MainActivity activity,JSONObject snapshot,String id){ui(()->{call(activity,"selectPage",new Class<?>[]{int.class},2);set(activity,"focusedWorkId",id);set(activity,"renderedWorkState",null);call(activity,"render",new Class<?>[]{JSONArray.class},snapshot.optJSONArray("works"));});}
    void export(MainActivity activity,String filename)throws Exception{
        ui(()->{Button b=button((View)field(activity,"jobs"),"ファイルに保存");assertNotNull(b);b.performClick();});
        android.view.accessibility.AccessibilityNodeInfo edit=null;long until=SystemClock.elapsedRealtime()+15000;
        while(edit==null&&SystemClock.elapsedRealtime()<until){edit=findNode(instrument.getUiAutomation().getRootInActiveWindow(),null,true);if(edit==null)SystemClock.sleep(150);}assertNotNull("Android file picker",edit);
        android.os.Bundle value=new android.os.Bundle();value.putCharSequence(android.view.accessibility.AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,filename);assertTrue(edit.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_SET_TEXT,value));clickSystem("保存","Save");
        boolean[] done={false};until=SystemClock.elapsedRealtime()+15000;while(SystemClock.elapsedRealtime()<until){ui(()->done[0]=((TextView)field(activity,"message")).getText().toString().contains("確認した保存先へ成果を書き出しました"));if(done[0])break;SystemClock.sleep(150);}assertTrue("File must be written through the real picker callback",done[0]);
    }
    static android.view.accessibility.AccessibilityNodeInfo findNode(android.view.accessibility.AccessibilityNodeInfo root,String text,boolean edit){if(root==null)return null;if(edit&&root.isEditable()&&root.isVisibleToUser()&&root.getPackageName()!=null&&root.getPackageName().toString().contains("documentsui"))return root;if(!edit&&text.contentEquals(root.getText()==null?"":root.getText())&&root.isVisibleToUser())return root;for(int i=0;i<root.getChildCount();i++){android.view.accessibility.AccessibilityNodeInfo found=findNode(root.getChild(i),text,edit);if(found!=null)return found;}return null;}
    void clickSystem(String... labels){long until=SystemClock.elapsedRealtime()+10000;while(SystemClock.elapsedRealtime()<until){for(String label:labels){android.view.accessibility.AccessibilityNodeInfo node=findNode(instrument.getUiAutomation().getRootInActiveWindow(),label,false);while(node!=null&&!node.isClickable())node=node.getParent();if(node!=null&&node.isEnabled()&&node.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_CLICK))return;}SystemClock.sleep(150);}fail("System action missing: "+java.util.Arrays.toString(labels));}
    @Test public void stopOnlyOneActualRunningOwnerModelRequest()throws Exception {
        Assume.assumeTrue("explicit real owner opt-in", "true".equals(InstrumentationRegistry.getArguments().getString("avokadoOwnedEmployeeAcceptance")));
        ShellConnection broker=new ShellConnection(instrument.getTargetContext());
        // Reset only the already-cancelled prior trial before starting this independent stop proof.
        if(!"ready".equals(broker.localAiStatus())){JSONObject preparation=new JSONObject(broker.reloadLocalModel("dev.rock.qwen3-4b-2507-q4km",true));save("stop-preparation.json",preparation.toString());assertEquals(preparation.toString(),"ready",preparation.optString("status"));}
        long idleUntil=SystemClock.elapsedRealtime()+180000;while("busy".equals(broker.localAiStatus())&&SystemClock.elapsedRealtime()<idleUntil)SystemClock.sleep(500);assertEquals("ready",broker.localAiStatus());
        File file=new File(instrument.getTargetContext().getExternalFilesDir(null),"owned-employee-request.json");
        JSONObject request=new JSONObject(new String(java.nio.file.Files.readAllBytes(file.toPath()),StandardCharsets.UTF_8)).getJSONArray("employees").getJSONObject(0);
        JSONObject definition=admitted(broker,request.getString("name"));assertNotNull(definition);
        MainActivity activity=(MainActivity)instrument.startActivitySync(new Intent(instrument.getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        try {String id=run(activity,broker,definition,request);save("stop-only.json",new JSONObject().put("workId",id).put("state","starting").toString());
            long until=SystemClock.elapsedRealtime()+180000;boolean generating=false;
            while(SystemClock.elapsedRealtime()<until){JSONObject w=row(new JSONObject(broker.snapshot()),id);if(w!=null&&"running".equals(w.getJSONArray("runs").getJSONObject(0).optString("state"))&&"busy".equals(broker.localAiStatus())){generating=true;break;}SystemClock.sleep(200);}assertTrue(generating);
            render(activity,new JSONObject(broker.snapshot()),id);long stopStarted=SystemClock.elapsedRealtime();ui(()->{Button b=button((View)field(activity,"jobs"),"この仕事を中止");assertNotNull(b);b.performClick();});clickSystem("中止する");
            until=SystemClock.elapsedRealtime()+180000;String state="busy";while(SystemClock.elapsedRealtime()<until){state=broker.localAiStatus();if(!"busy".equals(state))break;SystemClock.sleep(200);}
            save("stop-only.json",new JSONObject().put("workId",id).put("modelState",state).put("workState",row(new JSONObject(broker.snapshot()),id).getString("state")).put("stopLatencyMs",SystemClock.elapsedRealtime()-stopStarted).toString());assertEquals("ready",state);assertEquals("cancelled",row(new JSONObject(broker.snapshot()),id).getString("state"));
        }finally{ui(activity::finish);}
    }
    @Test public void recoverOnlyTheOwnersUnconfirmedActualRequestWithoutChangingItsIdentity()throws Exception {
        Assume.assumeTrue("explicit real owner opt-in", "true".equals(InstrumentationRegistry.getArguments().getString("avokadoOwnedEmployeeAcceptance")));
        ShellConnection broker=new ShellConnection(instrument.getTargetContext());
        File file=new File(instrument.getTargetContext().getExternalFilesDir(null),"owned-employee-request.json");
        JSONObject request=new JSONObject(new String(java.nio.file.Files.readAllBytes(file.toPath()),StandardCharsets.UTF_8)).getJSONArray("employees").getJSONObject(2);
        JSONObject definition=admitted(broker,request.getString("name"));assertNotNull(definition);
        String pending=instrument.getTargetContext().getSharedPreferences("sky_agent_submission_recovery",0).getString("pending",null);assertNotNull(pending);
        String[] saved=pending.split("\\n");assertEquals(4,saved.length);
        String expected=java.util.UUID.nameUUIDFromBytes(("rockstaros-work-v1\n"+saved[1]+"\n"+saved[2]).getBytes(StandardCharsets.UTF_8)).toString();
        MainActivity activity=(MainActivity)instrument.startActivitySync(new Intent(instrument.getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        try {String id=run(activity,broker,definition,request);assertEquals(expected,id);JSONObject work=waitReview(broker,id);assertFalse(work.getBoolean("sample"));assertFalse(broker.result(id).isBlank());save("recovered-request.json",new JSONObject().put("workId",id).put("state","review").toString());}
        finally{ui(activity::finish);}
    }
    @Test public void ownerRequestedStaffAreCreatedRunAndExportedAndOneActiveModelJobStops()throws Exception{
        Assume.assumeTrue("explicit owner request and real input are required", "true".equals(InstrumentationRegistry.getArguments().getString("avokadoOwnedEmployeeAcceptance")));
        assertEquals("frankel",android.os.Build.DEVICE);ShellConnection broker=new ShellConnection(instrument.getTargetContext());JSONObject before=new JSONObject(broker.snapshot());assertFalse("Do not resume existing paused jobs",before.getBoolean("paused"));
        File inputFile=new File(instrument.getTargetContext().getExternalFilesDir(null),"owned-employee-request.json");JSONObject actual=new JSONObject(new String(java.nio.file.Files.readAllBytes(inputFile.toPath()),StandardCharsets.UTF_8));assertEquals("sky-owned-employee-request/1",actual.getString("schema"));JSONArray requests=actual.getJSONArray("employees");assertEquals(3,requests.length());
        JSONObject report=new JSONObject().put("status","in_progress").put("realOwnerRequest",true).put("modelInference",true).put("generalRelease","on_hold").put("beforeWorkCount",before.getInt("totalWorkCount"));JSONArray staff=new JSONArray();report.put("employees",staff);save("receipt.json",report.toString(2));
        MainActivity activity=(MainActivity)instrument.startActivitySync(new Intent(instrument.getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));String active=null;
        try{
            JSONArray definitions=new JSONArray();for(int i=0;i<requests.length();i++){JSONObject d=create(activity,broker,requests.getJSONObject(i));definitions.put(d);staff.put(new JSONObject().put("name",requests.getJSONObject(i).getString("name")).put("digest",d.getString("digest")));save("receipt.json",report.toString(2));}
            for(int i=0;i<requests.length();i++){
                JSONObject request=requests.getJSONObject(i);String id=run(activity,broker,definitions.getJSONObject(i),request);active=id;JSONObject entry=staff.getJSONObject(i);entry.put("workId",id);save("receipt.json",report.toString(2));
                JSONObject work=waitReview(broker,id);active=null;String output=broker.result(id);assertFalse(output.isBlank());assertFalse(output.contains("<think>"));assertFalse(work.getBoolean("sample"));
                entry.put("state","review").put("model",work.getJSONObject("planner")).put("artifactSha256",sha(output)).put("bytes",output.getBytes(StandardCharsets.UTF_8).length).put("ownerReviewPending",true);save("result-"+i+".txt",output);save("receipt.json",report.toString(2));
                render(activity,new JSONObject(broker.snapshot()),id);long until=SystemClock.elapsedRealtime()+10000;boolean[] loaded={false};String marker=output.substring(0,Math.min(20,output.length()));while(SystemClock.elapsedRealtime()<until){ui(()->loaded[0]=text((View)field(activity,"jobs")).contains(marker));if(loaded[0])break;SystemClock.sleep(150);}assertTrue(loaded[0]);capture("result-"+i+".png");
                ui(()->{Button confirm=button((View)field(activity,"jobs"),"確認して完了");assertNotNull(confirm);confirm.performClick();});assertEquals("review",row(new JSONObject(broker.snapshot()),id).getString("state"));
                String filename="avokado_"+request.getString("name")+"_"+System.currentTimeMillis()+".txt";export(activity,filename);entry.put("exportFilename",filename).put("exported",true);assertEquals(output,broker.result(id));save("receipt.json",report.toString(2));
            }
            String stop=run(activity,broker,definitions.getJSONObject(0),requests.getJSONObject(0));active=stop;long until=SystemClock.elapsedRealtime()+180000;boolean generating=false;
            while(SystemClock.elapsedRealtime()<until){JSONObject current=row(new JSONObject(broker.snapshot()),stop);if(current!=null&&"running".equals(current.getJSONArray("runs").getJSONObject(0).optString("state"))&&"busy".equals(broker.localAiStatus())){generating=true;break;}SystemClock.sleep(200);}assertTrue("Stop must exercise an actual running local model",generating);
            render(activity,new JSONObject(broker.snapshot()),stop);long stopping=SystemClock.elapsedRealtime();ui(()->{Button b=button((View)field(activity,"jobs"),"この仕事を中止");assertNotNull(b);b.performClick();});clickSystem("中止する");
            JSONObject stopped=null;until=SystemClock.elapsedRealtime()+15000;while(SystemClock.elapsedRealtime()<until){stopped=row(new JSONObject(broker.snapshot()),stop);if(stopped!=null&&"cancelled".equals(stopped.optString("state")))break;SystemClock.sleep(150);}assertNotNull(stopped);assertEquals("cancelled",stopped.getString("state"));
            JSONObject draining=new JSONObject(broker.snapshot());JSONObject drainRow=row(draining,stop);render(activity,draining,stop);
            if(drainRow.optBoolean("stopping")){ui(()->assertTrue(text((View)field(activity,"jobs")).contains("停止の確認中")));capture("stopping.png");}
            until=SystemClock.elapsedRealtime()+180000;String state="busy";while(SystemClock.elapsedRealtime()<until){state=broker.localAiStatus();if(!"busy".equals(state))break;SystemClock.sleep(200);}assertEquals("ready",state);
            until=SystemClock.elapsedRealtime()+15000;JSONObject confirmed=null;
            while(SystemClock.elapsedRealtime()<until){confirmed=row(new JSONObject(broker.snapshot()),stop);if(!confirmed.optBoolean("stopping")&&!confirmed.optBoolean("stopUnconfirmed"))break;SystemClock.sleep(100);}
            assertNotNull(confirmed);assertFalse(confirmed.optBoolean("stopping"));assertFalse(confirmed.optBoolean("stopUnconfirmed"));
            JSONArray finalRuns=confirmed.getJSONArray("runs");for(int r=0;r<finalRuns.length();r++)assertEquals("cancelled",finalRuns.getJSONObject(r).getString("state"));
            report.put("stopConfirmationSaved",true).put("noLaterStageOrResult",true);report.put("stopWorkId",stop).put("modelWasActuallyBusy",true).put("modelReadyAfterStop",true).put("stopLatencyMs",SystemClock.elapsedRealtime()-stopping);active=null;
            JSONObject after=new JSONObject(broker.snapshot());assertEquals(before.getInt("totalWorkCount")+4,after.getInt("totalWorkCount"));assertEquals(before.getBoolean("paused"),after.getBoolean("paused"));render(activity,after,stop);capture("stopped.png");report.put("afterWorkCount",after.getInt("totalWorkCount")).put("globalPausePreserved",true).put("status","passed");save("receipt.json",report.toString(2));
        }finally{if(active!=null){JSONObject own=row(new JSONObject(broker.snapshot()),active);if(own!=null&&"active".equals(own.optString("state")))broker.cancel(active);}ui(activity::finish);}
    }
}
