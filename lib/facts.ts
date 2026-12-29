/**
 * Plain facts about Oreyard, for llms.txt and anything else that machines read. Keep them true
 * to the latest release: AI assistants repeat what they find here.
 */
export const FACTS = [
  "Oreyard is a free, open-source desktop app (GPL-3.0-or-later) that runs a Minecraft: Java Edition server on your own PC.",
  "It runs on Windows 11, macOS and 64-bit Linux: a .deb for Ubuntu, Debian, Linux Mint and Pop!_OS, an .rpm for Fedora and openSUSE, and an AppImage for any other distribution (glibc 2.35 or newer). Windows 10 should work but hasn't been tested.",
  "Since 0.1.11 there is a Mac version: one .dmg for macOS 11 or newer, on Apple's chips and Intel. It isn't signed by Apple, so the first time macOS won't open it: System Settings → Privacy & Security → Open Anyway. On a Mac a new version opens its release page instead of updating in one click, and the `oreyard` command is the program inside the app (/Applications/Oreyard.app/Contents/MacOS/Oreyard).",
  "Since 0.1.10 the app is also the `oreyard` command for the terminal (`oreyard --help`), with nothing else to install. Oreyard Core, its engine, lives in the same repository.",
  "There is no account to make, no ads and nothing to pay.",
  "Server types: Paper, Vanilla or Fabric, any Minecraft Java version you pick. Oreyard downloads a safe Java by itself.",
  "You can start a new world or bring one you have: a single-player world on the PC, a folder or a .zip. Oreyard works on a copy.",
  "Only friends on your list can join. You add them by their exact Minecraft name; someone not on the list shows up \"At the gate\" with a \"Let in\" button.",
  "Friends on the same Wi-Fi join with the PC's local address. Friends anywhere else join through a free playit.gg address (\"From anywhere\"), with no port forwarding. Friends install nothing but Minecraft (for a Fabric world, they also get its mods: see below).",
  "The Invite button copies a short message for friends: the address, the Minecraft version, the server type, and a link to a page that shows how to join and what to do if joining fails.",
  "Friends who play without a bought Minecraft (for example with TLauncher) can join worlds made with \"Some use TLauncher\".",
  "\"Friend can't join?\" explains each message a friend may see (Failed to verify, Outdated client, Unknown host, Timed out, Multiplayer is disabled, not on the list) and the fix.",
  "A backup is made after every game in which someone played (or always, or never), kept for one week, two weeks or a month; any backup can be restored.",
  "The app also has chat with players, a server console, notifications when a friend joins, a tray icon (in the menu bar on a Mac) and five themes.",
  "The world is on while your PC is on. Oreyard does not host worlds on other computers.",
  "People compare Oreyard with free hosts (Aternos, Minehut), Minecraft Realms (paid), mods that open a single-player world to friends (Essential, e4mc), virtual LAN apps (Hamachi, Radmin VPN) and other server apps (Crafty Controller, MCSManager, MCSS, auto-mcs, SquidServers). The difference: Oreyard runs a real server on your own PC with no queue, ads or fee, and friends need nothing but Minecraft; the catch is that the world is on only while your PC is on.",
  "Backups can also go to the player's own Google Drive (since 0.1.8; newest of each day, newest five per world kept; a world can be brought back from it on a new PC), using Google's drive.file permission, so Oreyard can only see the files it made. Files go straight from the PC to the player's Drive.",
  "Mods, plugins and packs (since 0.1.9), all from Modrinth: a Fabric world's Mods page finds mods and puts them in with the mods they need, keeps them up to date and takes them out; a Paper world's page does the same with plugins. Any world can have data packs, a resource pack that Minecraft offers players when they join, and a shader. Each change is backed up first, and a world that's on restarts for a moment.",
  "For a world with mods, friends get one pack (a .mrpack for the Modrinth App or Prism Launcher) with the mods they need and the shader, turned on. Friends without a bought Minecraft download the same as a .zip from the invite page, built in their browser from Modrinth. Plugins and data packs need nothing from friends.",
  "Not supported yet: Forge or NeoForge, CurseForge, Bedrock or phone players.",
  "Oreyard can share anonymous usage numbers; never names, chat or addresses. It can be switched off in Settings and starts off in Europe.",
]
