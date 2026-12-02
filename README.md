# MIDNIGHT: THE CURSE
Darkcore Studios — Unity C# source prototype for Windows and Android.

## Run in Unity
1. Clone this branch; open the repository root through Unity Hub (Unity 2022.3 LTS, or migrate a copy to a later compatible version).
2. Allow package import. Use a Built-in Render Pipeline project and legacy Input Manager (Project Settings > Player > Active Input Handling: Input Manager or Both). The source uses Standard materials.
3. In the Unity menu select MIDNIGHT > Build Playable Campaign Scene. Save any open scene first. Press Play.
4. Windows: File > Build Settings > Windows, then Build. Android: install Android Build Support + SDK/NDK/OpenJDK via Hub, switch to Android, build APK. Test on physical device.

PC: WASD, mouse, Shift, C, F, E, Esc. Android: left-side drag moves; right-side drag looks; bottom buttons interact, crouch, toggle light and pause. Recover three relics, survive the timer, reach red exit and interact. Gold shapes are relics, cabinets are hiding spots.

## Scope
Seven seeded maze layouts with themed palettes and different mission text, six procedural ghost silhouettes with sight/hearing and BFS navigation, doll freezes when watched, shadow/bride teleport, crawler speed, keeper hearing, final chapter includes all six. Flashlight battery, crouch/sprint, synthetic sound, difficulty, checkpoint, retry, and ending are included as source.
This is an untested gameplay prototype, not a finished Granny-quality game. The geometry, materials, audio and UI are placeholders. No authored hospital/mansion assets, humanoid rig animations, recorded voices, cinematics, Android APK or Windows executable are included. No Unity compilation or device testing was performed. Build scene is generated locally; it is not yet checked into source control.

## Art and gameplay roadmap
Replace procedural walls with optimized modular buildings, unique interior layouts and landmarks; use licensed PBR textures, rigged ghost models and animations; create spatial audio/whispers, doors, furniture collision, real puzzles, story documents, scripted scares, separate survival/escape modes, multiple endings, accessibility and quality settings; profile Android before shipping.
