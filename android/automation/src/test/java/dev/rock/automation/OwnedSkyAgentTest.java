package dev.rock.automation;
import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;

public final class OwnedSkyAgentTest {
    @Test public void stablePrivateDefinitionHasNoNetworkOrExecutableAuthority() throws Exception {
        JSONObject a=OwnedSkyAgent.definition("android-user:0","開発の段取り","渡した要望から次に進める順番を短く整理する。","planning");
        JSONObject b=OwnedSkyAgent.definition("android-user:0","開発の段取り","渡した要望から次に進める順番を短く整理する。","planning");
        assertEquals(a.toString(),b.toString());assertFalse(a.getBoolean("network"));assertEquals(0,a.getInt("usageCost"));
        assertEquals(0,a.getJSONObject("recipe").getJSONArray("permissions").length());
        assertEquals(OwnedSkyAgent.LICENSE,a.getJSONObject("recipe").getString("licenseId"));
        assertTrue(a.getString("source").startsWith(OwnedSkyAgent.ownerPrefix("android-user:0")));
        assertNotEquals(a.getString("source"),OwnedSkyAgent.definition("android-user:1","開発の段取り","渡した要望から次に進める順番を短く整理する。","planning").getString("source"));
    }
    @Test public void invalidOwnerTaskAndOversizedInstructionsAreRejected() throws Exception {
        assertThrows(SecurityException.class,()->OwnedSkyAgent.definition("foreign","名前","役割","planning"));
        assertThrows(SecurityException.class,()->OwnedSkyAgent.definition("android-user:0","名前","役割","shell"));
        assertThrows(IllegalArgumentException.class,()->OwnedSkyAgent.definition("android-user:0","名前","あ".repeat(400),"writing"));
        assertThrows(IllegalArgumentException.class,()->OwnedSkyAgent.definition("android-user:0","名前","役割\u0000","writing"));
    }
    @Test public void provenanceCannotChangeRoleOrPretendToBeAnExternalAuthor() throws Exception {
        JSONObject d=OwnedSkyAgent.definition("android-user:0","設計確認","与えた条件だけを確認する。","planning");String source=d.getString("source");
        assertTrue(OwnedSkyAgent.matchesRecipe(source,d.getJSONObject("recipe")));
        JSONObject changed=new JSONObject(d.getJSONObject("recipe").toString()).put("instructions","別の役割");
        assertThrows(SecurityException.class,()->SkyAddonStore.agent(changed,source));
        assertThrows(SecurityException.class,()->SkyAddonStore.agent(d.getJSONObject("recipe"),"https://github.com/x/y/blob/"+"a".repeat(40)+"/agent.json"));
    }
}
