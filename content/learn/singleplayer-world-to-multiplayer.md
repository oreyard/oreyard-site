---
title: "Make a singleplayer Minecraft world multiplayer (Java, 2026)"
description: "Yes, you can: copy your singleplayer world into a server and friends join with every build and item. Step by step for Minecraft Java, or in one click."
short: Singleplayer to server
keywords: turn singleplayer minecraft world into multiplayer, singleplayer world to server, minecraft world to server, how to put a minecraft world on a server, minecraft saves folder, level-name
updated: 2026-12-28
---

To turn a singleplayer Minecraft Java world into a multiplayer server, copy the world's folder from `.minecraft/saves` into your server's folder and set `level-name` in `server.properties` to that folder's name. The server must run the same Minecraft version as the world, or a newer one. Back the world up first. If you'd rather not do it by hand, Oreyard can bring a singleplayer world into a new server for you.

## Before you start: back up the world

Make a copy of the world folder somewhere safe, like a `.zip` on your desktop, before you do anything else. Opening a world in a newer Minecraft version upgrades it, and you can't easily go back. A server crash during the first start can also damage it. With a backup, none of that matters.

See [Minecraft server backups](/learn/minecraft-server-backups) for how to keep backups going later.

## Where your singleplayer worlds are

Every singleplayer world is a folder inside your Minecraft `saves` folder:

| System | Saves folder |
|---|---|
| Windows | `%APPDATA%\.minecraft\saves` (paste it into the File Explorer address bar) |
| Linux | `~/.minecraft/saves` |
| macOS | `~/Library/Application Support/minecraft/saves` |

Each world has its own folder, like `saves\My World`. The folder name isn't always the name you see in the game. The quick way to find the right one: in Minecraft, select the world, press **Edit**, then **Open World Folder**.

A world folder has a `level.dat` file and a `region` folder inside it. That's how you know you have the right one.

## Which version the server must be

A server can open a world from its own version or an older one. It can't safely open a world from a newer version.

- **Same version as the world:** the safest choice. Nothing changes.
- **Newer version:** works. The world is upgraded on first start. New things only appear in parts of the map nobody has visited yet.
- **Older version:** don't. The server may refuse the world or damage it.

Minecraft Java versions are numbered by year now, like 26.3. Older ones look like 1.21.10. If you're unsure which version you last played the world in, it's usually the one your launcher plays by default.

## The manual way, step by step

This assumes you already have a server that runs. If not, set one up first with [how to make a Minecraft server](/learn/how-to-make-a-minecraft-server).

1. **Stop the server.** Type `stop` in its console. Never copy worlds while it runs.
2. **Close Minecraft**, or at least leave the singleplayer world, so it's not in use.
3. **Copy the world folder** from `saves` into the server's folder, next to `server.jar`.
4. **Point the server at it.** Open `server.properties` and set `level-name` to the folder's name. For a folder called `MyWorld`:

   ```
   level-name=MyWorld
   ```

   Or keep `level-name=world` and rename your copied folder to `world`. Move the server's old `world` folder somewhere else first, so it doesn't get in the way.
5. **Start the server.** It loads your world instead of making a new one.
6. **Join and check.** Look around your base. Then add your friends with `whitelist add FriendName` and make yourself admin with `op YourName`.

Your world's settings come along: the seed, the game rules, your builds. Difficulty and game mode for new players come from `server.properties` (`difficulty=`, `gamemode=`), so set those how you want them.

## Your items and where you stand

Here's a catch many people hit. In singleplayer, your inventory, your spot and your levels are stored inside the world's `level.dat` file. A server keeps each player in its own file in the `playerdata` folder instead, and it doesn't read the singleplayer copy. So when you join your world on a server, you may start at the spawn point with an empty inventory.

Your old items aren't gone, they're just in a place the server doesn't look. You can move them by hand with an NBT editor, which is fiddly. A simpler way: before you move the world, put your important things in a chest in singleplayer, and pick them up again on the server.

## Paper: the Nether and the End

Vanilla keeps the Nether and the End inside the world folder (in `DIM-1` and `DIM1`).

Older Paper versions keep them in separate folders next to the world: `world_nether` and `world_the_end` (the names follow `level-name`). When such a server first opens a singleplayer world, it moves the Nether and the End out into those folders itself. This matters when you move a world off an older Paper server, or back it up: copy all three folders, or the Nether and the End stay behind.

## Worlds with mods

If you played the world with mods, a server without those same mods can't load the modded blocks and items. They disappear. Only move a modded world to a server with exactly the same mods. Oreyard runs Fabric mods: bring the world as a Fabric world and add the same mods on its Mods page. Forge worlds aren't supported.

## The easy way: with Oreyard

Oreyard is a free app for Windows, Mac and Linux that runs a Minecraft Java server on your computer. It can make a server from a world you already have:

1. Open Oreyard and go to **"Make your world"** (for another world, press the + in the sidebar).
2. Next to **Name**, pick **"A world you have"** instead of **"A new world"**.
3. Choose your world. Oreyard lists the singleplayer worlds on this PC. You can also **Choose a folder** or **Choose a zip**, for example a world downloaded from another server.
4. The **Minecraft version** starts on **"Same as your world"**. You can pick a newer one.
5. Pick the rest (Server type, Memory, whether everyone owns Minecraft) and press **"Bring my world"**.

What Oreyard does for you:

- It works on a **copy**. Your original singleplayer world is never changed, so you can still play it alone.
- When the world comes from singleplayer, you **keep your items**: Oreyard moves them to where a server looks for them.
- It downloads the right server and a safe Java by itself.
- If the world was played with mods, it tells you that things from mods stay behind.

Then add your friends in **Friends**, press **"From anywhere"** if they're on another Wi-Fi, and **Copy** the address. Get Oreyard on the [download page](/download), or read the [guide](/guide).

## Questions

### Can I turn my singleplayer world into a server?

Yes. Copy the world folder from your `.minecraft/saves` folder into the server folder, and set `level-name` in `server.properties` to the folder's name. The server must run the same Minecraft version as the world or a newer one. Back up the world first.

### Where are Minecraft singleplayer worlds saved?

On Windows, in `%APPDATA%\.minecraft\saves`. On Linux, in `~/.minecraft/saves`. On macOS, in `~/Library/Application Support/minecraft/saves`. Each world is its own folder in there, with a `level.dat` file inside.

### Why is my inventory empty after moving my world to a server?

In singleplayer, your items are stored in the world's `level.dat`, but a server keeps each player in the `playerdata` folder. The server doesn't read the singleplayer copy, so you start fresh. Move your things into a chest before you move the world, or use a tool that carries them over, like Oreyard.

### Can I open my world on an older server version?

No. Opening a world in an older version than it was last played in can break it. Use the same version, or a newer one. Newer versions upgrade the world, so keep a backup in case you want to go back.

### Can I still play my world in singleplayer afterwards?

Yes, if you moved a copy. The server's copy and your singleplayer copy then grow apart: what you build in one doesn't show up in the other.
