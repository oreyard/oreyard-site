---
title: How much RAM does a Minecraft server need?
description: How much RAM a Minecraft server needs: common ranges for a few friends, bigger groups, plugins and modpacks, and why giving it too much memory doesn't help.
short: How much RAM?
keywords: how much ram for a minecraft server, minecraft server ram, how much ram does a minecraft server need, minecraft server memory, ram for minecraft server with friends, minecraft server ram calculator
updated: 2026-12-28
---

For a few friends on Vanilla or Paper, 2 to 4 GB of RAM is usually enough. Bigger groups and servers with plugins often use 4 to 8 GB, and big modpacks can need 6 to 10 GB or more. Giving a server much more than it needs doesn't make it faster, and on a home PC it takes memory away from Windows and from your own game.

## Common ranges

These are common guidance ranges, not measurements. Every world is different: a big, well-explored world with lots of farms needs more than a fresh one.

| Your server | Common range | Notes |
|---|---|---|
| 1–5 friends, Vanilla or Paper | 2–4 GB | 2 GB is fine for a fresh world; 3–4 GB once it's big |
| 5–10 friends | 4–6 GB | Paper helps a lot here |
| 10–20 friends or more | 6–8 GB | Use Paper; check view distance |
| Paper with a handful of plugins | Add 1–2 GB | Depends on the plugins; maps and big world tools use more |
| Small modpack | 4–6 GB | Follow the pack's own advice |
| Large modpack (hundreds of mods) | 6–10 GB or more | The pack's page usually says how much |

Two well-known sources show how wide the advice is. The [Minecraft Wiki's server requirements](https://minecraft.wiki/w/Server/Requirements) list 1 GB as the minimum for 1–4 players, 2 GB as recommended for 5–10, and 4 GB for 10 or more, on a fresh world with default settings. It adds that an advanced world "can more than double the requirements". At the other end, Paper's own guide to its [recommended Java settings](https://docs.papermc.io/paper/aikars-flags) suggests "at least 6-10GB, no matter how few players". That advice is written for dedicated server machines with memory to spare. On a home PC you also play on, the middle of the table is a sensible place to start.

## Why more is not better

It's tempting to give the server everything. That usually backfires.

**Java has to clean up after itself.** A Minecraft server runs on Java. As the game runs, Java fills its memory with things it no longer needs, and every so often it stops to clear them out. This is called garbage collection. Java tends to fill whatever memory it's given before it cleans up, so a much bigger share doesn't mean less work. Paper's guide puts it plainly: "more memory does not mean better performance above a certain point."

**Your PC needs memory too.** Windows, macOS or Linux, your browser, Discord and anything else that's open all need room. If the server takes too much, the PC starts moving memory to the disk, and everything slows down, including the server. Paper's guide says to leave room "for the operating system to use memory too."

**You might be playing on the same PC.** If you host and play on one computer, your own Minecraft game needs a few GB of its own. A PC with 8 GB in all can't give the server 6 GB and still run the game smoothly.

A simple rule for a home PC: give the server no more than about half of your PC's memory, and less if you play on the same PC.

| Your PC's memory | A sensible server size if you also play on it |
|---|---|
| 8 GB | 2–3 GB |
| 16 GB | 3–6 GB |
| 32 GB | 4–8 GB |

## RAM isn't the only thing: CPU and view distance

Lag is often not about memory at all.

**The CPU matters a lot.** The Minecraft Wiki notes that the server does most of its work on one CPU core, and asks for "a CPU with strong single-core performance". Lots of mobs and redstone use CPU, not just memory.

**Paper does the same work with less.** [Paper](https://papermc.io/) is a version of the Minecraft server "designed to greatly improve performance". For the same group of friends, it usually uses less CPU than Vanilla, and it can run plugins. Vanilla is plain Minecraft, exactly as Mojang makes it. If your server lags on Vanilla, trying Paper is the first thing to do.

**View distance is the biggest dial.** The server keeps the world loaded around every player. [`view-distance`](https://minecraft.wiki/w/Server.properties) sets how far, in chunks, and defaults to 10. `simulation-distance` (also 10 by default) sets how far mobs and crops keep moving. Each player loads their own area, so friends who spread out across the map multiply the load. Lowering these to 6 or 8 in `server.properties` cuts memory and CPU use a lot, and most players barely notice.

**Exploring makes worlds heavier.** Flying fast with elytra makes the server create new land quickly, which is hard work. Trimming exploration, or pre-making the land with a plugin, helps.

## How to see if you gave it enough

Signs the server needs more memory:

- It crashes with an "OutOfMemoryError" in the log.
- Lag spikes that get worse the longer the server runs.

Signs your PC needs more room, not the server:

- The whole PC gets slow, not just the game.
- Your own game stutters while the server is fine for your friends.

Signs it's the CPU, not memory:

- Lag when lots of mobs or redstone are loaded, even with memory free.

## Setting memory in Oreyard

Oreyard has a **Memory** slider when you make a world, in **Make your world**. You can change it later in **Settings → Server**. The slider moves in half-GB steps and goes up to about half of your PC's memory, so you can't accidentally starve your PC. A new value is used from the world's next start.

To see how your PC is coping, open **This PC** on Home. It shows how much the server and the whole PC are using.

Oreyard runs Paper, Vanilla and Fabric servers. A Fabric world with many mods needs more, like the modpack rows above: raise **Memory** in Settings → Server. For view distance, stop the world, open **Server folder** in Settings → Server, and edit `view-distance` in `server.properties`.

If you are setting up a server for the first time, see [how to make a Minecraft server](/learn/how-to-make-a-minecraft-server), or compare [free hosts and your own PC](/learn/free-minecraft-server-hosting). Free hosts often give 1 GB, which is tight for more than a few friends.

## Questions

### How much RAM do I need for a Minecraft server with friends?

For 1 to 5 friends on Vanilla or Paper, 2 to 4 GB is usually enough. Start at 2 or 3 GB and raise it if the world gets big or laggy. Leave enough for your PC, and for your own game if you play on the same PC.

### Is 2 GB enough for a Minecraft server?

Usually yes, for a few friends on a fresh Vanilla or Paper world. The Minecraft Wiki lists 2 GB as recommended for 5 to 10 players with default settings. Big worlds, plugins and mods need more.

### Is 8 GB of RAM enough to host and play on the same PC?

It can work, but it's tight. Give the server 2 to 3 GB, close other programs, and consider lowering view distance. With 16 GB in all, you have much more room.

### Can giving a Minecraft server too much RAM cause lag?

It can. Java fills the memory it's given and cleans it up in batches, and memory the server takes is memory your PC and your own game don't have. Paper's guide says more memory doesn't mean better performance above a certain point.

### How much RAM does a modded Minecraft server need?

Small modpacks often run in 4 to 6 GB, and large ones need 6 to 10 GB or more. Check the pack's own page, which usually says.
