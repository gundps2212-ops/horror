using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

public static class MidnightSetup {
    [MenuItem("MIDNIGHT/Build Playable Campaign Scene")]
    public static void BuildScene() {
        if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
        if (!AssetDatabase.IsValidFolder("Assets/Scenes")) AssetDatabase.CreateFolder("Assets", "Scenes");
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        new GameObject("Midnight Campaign").AddComponent<MidnightCampaign>();
        string path = "Assets/Scenes/Campaign.unity";
        EditorSceneManager.SaveScene(scene, path);
        EditorBuildSettings.scenes = new [] {new EditorBuildSettingsScene(path,true)};
        PlayerSettings.productName = "MIDNIGHT THE CURSE";
        PlayerSettings.companyName = "Darkcore Studios";
        PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
        PlayerSettings.SetApplicationIdentifier(BuildTargetGroup.Android,"com.darkcore.midnightcurse");
        Debug.Log("Campaign created. Press Play. For Android switch platform in Build Settings.");
    }
}
