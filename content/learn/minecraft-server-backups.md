---
title: How to back up a Minecraft server (and restore it)
description: How to back up a Minecraft server or world: the safe manual way with save-off and save-all, which folders to copy, how often, and how to restore a backup.
short: Back up your server
keywords: how to back up a minecraft server, minecraft server backup, how to backup minecraft world, minecraft world backup, restore minecraft server backup, save-off save-all backup
updated: 2026-12-14
---

To back up a Minecraft server, stop it (or run `save-off` and `save-all flush` while it runs), copy the world folders to somewhere safe, ideally as a dated .zip, and turn saving back on. If there are `world_nether` and `world_the_end` folders next to `world` (Spigot and older Paper versions make them), copy those too. To restore, stop the server and put the copied folders back in place of the current ones.

## Why backups matter

Worlds get lost more often than people expect. A friend burns down a base. A creeper gets into the storage room. A power cut hits while the server is saving and the world file breaks. A host deletes a server that wasn't used for a while. In each case a backup turns "the world is gone" into "we lost an evening".

## What to copy

A Minecraft world is a folder. Which folders you need depends on the server type:

| Server | Folders to copy |
|---|---|
| Vanilla | `world` (the Nether and the End are inside it, in `DIM-1` and `DIM1`) |
| Spigot, and older Paper versions | `world`, `world_nether` and `world_the_end` |

If you changed `level-name` in `server.properties`, the folders use that name instead of `world`.

Worth copying too, because they are small and annoying to rebuild:

- `server.properties` (your settings)
- `whitelist.json`, `ops.json`, `banned-players.json` (who's allowed in, who's an admin, who's banned)
- the `plugins` folder on Paper, which holds plugin settings and data

You don't need the server `.jar`, the `logs` folder or the `libraries` folder. Those can be downloaded again.

## The manual way, with the server stopped

This is the simplest and safest way.

1. Stop the server with the `stop` command and wait until it has fully closed.
2. Open the server folder.
3. Select the world folders (see the table above) and the small files you want.
4. Right-click and make a .zip of them. On Windows: **Send to → Compressed (zipped) folder**.
5. Rename the .zip with the world name and the date, like `survival-2026-12-14.zip`.
6. Move it somewhere that isn't the server folder.

## The manual way, while the server runs

Copying a world while the server is writing to it can give you a broken copy. Minecraft has [three commands](https://minecraft.wiki/w/Commands/save) to stop that. Type them in the server console (or in game, as an admin):

1. `save-off` stops the server writing world files. Changes are kept in memory for now.
2. `save-all flush` writes everything to disk at once. The server freezes for a moment. Wait for the "Saved the game" message.
3. Copy or zip the world folders, as above.
4. `save-on` turns saving back on. Don't forget this step: with saving off, a crash loses everything since step 1.

## Where to keep backups

A backup on the same disk as the server protects against mistakes in the game, but not against a dead disk, a stolen laptop or a virus. A simple plan:

- Keep recent backups on the PC, for quick restores.
- Every week or so, copy one backup somewhere else: a USB stick, an external drive, or a cloud drive such as Google Drive or OneDrive.
- Keep a few old ones, not just the newest. If the world broke a few days ago without anyone noticing, the newest backup has the problem too.

## How often to back up

A good rule: **back up after every session where people played**, and before anything risky.

Always back up before:

- updating to a new Minecraft version (you can't safely go back to an older version with the same world)
- changing from Vanilla to Paper, or the other way round
- adding or removing plugins
- big changes like a world edit or a reset of the Nether

How many to keep depends on your disk space. Something like "everything from the last two days, then one a day for two weeks" covers most mistakes without filling the disk.

## How to restore a backup

1. Stop the server.
2. Move the current world folders somewhere else, rather than deleting them. If the backup turns out to be the wrong one, you still have them.
3. Unzip the backup and put its world folders where the old ones were, with the same names.
4. Start the server and check the world.

Players will be wherever they were when the backup was made, with the items they had then.

## Oreyard's way: backups by themselves

If you run your server with [Oreyard](/download), you don't need to remember any of this.

- **After every stop.** In the **Backups** tab, **Back up when it stops** decides what happens when the world stops: **If played** (the default) makes a backup only if someone joined, **Always** makes one every time, and **Never** turns it off.
- **Keep for.** Choose **1 week**, **2 weeks** or **1 month**. Older backups are thinned out by themselves, and the newest few are always kept.
- **Back up now.** Makes one whenever you like, even while the world is on. Oreyard tells the server to pause saving and write everything first, the same as the manual `save-off` way, so the copy isn't broken.
- **Restore.** Pick a backup and press **Restore**. Before Oreyard goes back, it saves the world as it is now, so going back can be undone.

Oreyard's backups are kept on the same PC, in its own folder. For a world you really care about, also copy the world from **Server folder** (in Settings → Server) to a USB stick or cloud drive now and then, as above.

Want to bring in a world you already have? In **Make your world**, choose **A world you have**: a single-player world on this PC, a folder or a .zip. Oreyard works on a copy, so the original is never changed. See [single-player world to multiplayer](/learn/singleplayer-world-to-multiplayer).

## Questions

### How do I back up a Minecraft server world?

Stop the server, then copy the world folders (`world`, plus `world_nether` and `world_the_end` if they're there) into a dated .zip, and keep it outside the server folder. If the server must stay on, run `save-off` and `save-all flush` first, then `save-on` after copying.

### Can I back up a Minecraft server while it is running?

Yes, if you stop it writing first. Run `save-off`, then `save-all flush`, wait for "Saved the game", copy the folders, and run `save-on`. Copying without this can give you a broken world.

### Where are Minecraft server worlds saved?

In the server's folder, in a folder named after `level-name` in `server.properties`, which is `world` by default. Spigot and older Paper versions keep the Nether and the End in separate folders next to it, `world_nether` and `world_the_end`.

### How often should I back up my Minecraft server?

After every session where people played, and always before an update, a change of server type, or adding plugins. Keep a few older backups too, and copy one to another drive every week or so.

### How do I restore a Minecraft server backup?

Stop the server, move the current world folders aside, unzip the backup into the server folder with the same folder names, and start the server. In Oreyard, pick the backup in **Backups** and press **Restore**; it saves the current world first.
