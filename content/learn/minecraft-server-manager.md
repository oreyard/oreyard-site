---
title: "Minecraft server manager apps compared: Oreyard, auto-mcs, Crafty and more"
description: The free Minecraft server managers compared on what matters for playing with friends: desktop app or web panel, mods, backups, systems, and whether friends can join without port forwarding.
short: Server managers compared
keywords: minecraft server manager, minecraft server manager gui, minecraft server manager windows, minecraft server manager linux, free minecraft server manager, minecraft server software, auto-mcs alternative, crafty controller alternative, mcsmanager alternative, mcss alternative
updated: 2026-12-25
---

A Minecraft server manager is an app that downloads the server, starts and stops it, and handles backups and players for you, so you don't work with command lines and config files. The free ones fall into two kinds: desktop apps you open on your PC (Oreyard, auto-mcs, MCSS, SquidServers) and web panels you reach in a browser (Crafty Controller, MCSManager, Pterodactyl). For playing with friends, the biggest difference is whether friends can join from other houses without port forwarding.

## The two kinds

**Desktop apps** run on the PC that hosts the world. You open them like any program. They're the simplest way to host for friends from your own PC.

**Web panels** run as a service on a PC or rented server, and you manage everything in a browser. They're made for running many servers, for several admins, or for a machine without a screen. They take more setup, and you usually open the panel to your network or the internet yourself.

## Compared

Checked on 15 December 2026, on each project's own website, docs and releases.

| | Kind | Systems | Mods (Fabric, Forge) | Friends join without port forwarding | Licence |
|---|---|---|---|---|---|
| Oreyard | Desktop app | Windows 11, 64-bit Linux | Fabric, with mods from Modrinth; no Forge yet | Yes, playit.gg built in | GPL-3.0, open source |
| [auto-mcs](https://github.com/macarooni-man/auto-mcs) | Desktop app | Windows, macOS, Linux, Docker | Yes, with a mod and modpack manager | Yes, playit.gg built in | GPL-3.0, open source |
| [SquidServers](https://squidservers.com/) | Desktop app | Windows, macOS, Linux | Yes, modpacks too | Yes, playit.gg built in | Closed source, free app with paid extras |
| [MCSS](https://www.mcserversoft.com/) | Desktop app | Windows only | Forge and Fabric | No, a manual playit.gg guide | Closed source, free |
| [Crafty Controller](https://craftycontrol.com/) | Web panel | Windows, macOS, Linux, Docker | No mod browser found in its docs | No, you forward ports | GPL-3.0, open source |
| [MCSManager](https://github.com/MCSManager/MCSManager) | Web panel | Windows, Linux, Docker | Yes, with Modrinth and CurseForge search | No | Apache-2.0, open source |
| [Pterodactyl](https://pterodactyl.io/) | Web panel | Linux with Docker | Yes, through community "eggs" | No, made for rented servers | MIT, open source |

All of them are free to use, and all but one make backups: MCSManager's docs show no backup feature, only scheduled tasks.

## Which one fits

- **You want the most server types, mods and modpacks:** auto-mcs or SquidServers. Both are desktop apps with a lot of features and playit.gg built in, and both run on macOS too.
- **You run several servers, or a server on a machine without a screen:** Crafty Controller or MCSManager on your own PC, Pterodactyl on a rented server.
- **You're on Windows and want a classic, long-running app:** MCSS.
- **You want one world for your friends, set up in a few clicks, on Windows or Linux:** that's what Oreyard is built for. See below.

## What Oreyard does differently

Oreyard is newer and does less than the big managers: Vanilla, Paper and Fabric (no Forge yet), mods and plugins from Modrinth only, and no macOS version yet. It's built around one question instead: are my friends playing?

- **Friends are the main screen.** Who's here now, who came today, each friend's play time, and a chat you can answer from the app.
- **It tells you why a friend can't join.** When someone is turned away, Oreyard shows who and why (not on the list, banned, server full) and can add them in one click. There's a check for "can my friends reach me" too.
- **Friends install nothing.** Press **From anywhere** once and approve it on playit.gg, and the address works from any house. Only the people on your friends list can join.
- **Backups by themselves.** After every game in which someone played, kept for one week, two weeks or a month, plus **Back up now** and restore.
- **No accounts, no panel to secure.** It's an app on your PC. Nothing to open to the internet but the game itself.
- **Free and open source** under [GPL-3.0-or-later](https://github.com/oreyard/oreyard), with no paid plan.

If you need Forge, CurseForge modpacks or macOS today, pick one of the others. Oreyard's own pages say what's coming in the [changelog](/changelog).

## Questions

### What is the best free Minecraft server manager?

It depends on what you need. For mods and many server types, auto-mcs and SquidServers are the most complete desktop apps. For several servers in a browser, Crafty Controller or MCSManager. For one world with friends on Windows or Linux, with friends joining from anywhere and backups by themselves, Oreyard is the simplest.

### Is there a Minecraft server manager with a GUI for Windows?

Yes. Oreyard, auto-mcs, SquidServers and MCSS are desktop apps with a normal window on Windows. Crafty Controller and MCSManager run on Windows too, but you use them in a browser.

### Is there a Minecraft server manager for Linux?

Yes. Oreyard, auto-mcs and SquidServers run as desktop apps on Linux. Crafty Controller, MCSManager and Pterodactyl run there as web panels. MCSS is Windows only.

### Which Minecraft server managers work without port forwarding?

Oreyard, auto-mcs and SquidServers have the playit.gg relay built in, so friends join from other houses without router setup. With the others you forward a port or set up a relay yourself. See [Minecraft server without port forwarding](/learn/minecraft-server-without-port-forwarding).

### Does Oreyard support mods?

Yes, Fabric mods. Make a Fabric world, and its Mods page finds mods on Modrinth and puts them in with the mods they need; friends get the mods as one pack. A Paper world's page does the same with plugins. Forge and CurseForge modpacks aren't supported yet: for those, auto-mcs, SquidServers or MCSS can do it.
