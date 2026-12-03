package dev.rock.automation;

import dev.rock.core.Engine;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Private owner-authored data. No network, executable code, licence grant or new Tool authority. */
final class OwnedSkyAgent {
    static final String LICENSE = "LicenseRef-Owner-Private";
    static String ownerPrefix(String owner) {
        if (owner == null || !owner.matches("android-user:[0-9]+")) throw new SecurityException("OWNED_AGENT_OWNER_REQUIRED");
        return "rockstaros://owner/" + Engine.digest(owner) + "/agents/";
    }
    static boolean localSource(String source) {
        return source != null && source.matches("rockstaros://owner/[a-f0-9]{64}/agents/[a-f0-9]{64}");
    }
    static boolean matchesRecipe(String source, JSONObject recipe) {
        return localSource(source) && source.endsWith("/" + Engine.digest(recipe.toString()));
    }
    static JSONObject definition(String owner, String name, String instructions, String task) throws Exception {
        SkyAddonStore.clean(name, 80); SkyAddonStore.clean(instructions, 600);
        if (!Set.of("planning", "writing", "summary", "translation", "code").contains(task))
            throw new SecurityException("OWNED_AGENT_TASK_UNSUPPORTED");
        if (instructions.getBytes(StandardCharsets.UTF_8).length > 1100)
            throw new IllegalArgumentException("OWNED_AGENT_INSTRUCTIONS_TOO_LONG");
        String id=Engine.digest(name+"\n"+instructions+"\n"+task);
        JSONObject recipe=new JSONObject().put("schema","rock-sky-agent/1").put("id","owner.sky.agent."+id)
            .put("version",1).put("name",name.trim()).put("instructions",instructions.trim()).put("task",task)
            .put("licenseId",LICENSE).put("permissions",new JSONArray()).put("runner","local-text/1");
        return SkyAddonStore.agent(recipe,ownerPrefix(owner)+Engine.digest(recipe.toString()));
    }
}
