---
title: Is it safe to host a Minecraft server on your PC?
description: Is it safe to host a Minecraft server on your PC? Yes, if you keep a friends list, avoid open ports, keep Java updated and download only from official sites.
short: Is hosting safe?
keywords: is it safe to host a minecraft server, is it safe to host a minecraft server on your pc, minecraft server security, minecraft server port forwarding safe, minecraft whitelist, minecraft server safety
updated: 2026-12-28
---

Yes, hosting a Minecraft server on your own PC is safe for most people, if you do four things: let in only friends on your list, avoid opening ports on your router if you can, keep Java up to date, and download server files and plugins only from official sites. The real risks are not hackers taking over your PC. They are strangers walking into your world, your home address being public, and fake downloads.

## Who can get into your world

A Minecraft server answers anyone who knows its address. What decides who can actually play is the **friends list**, which Minecraft calls the whitelist. When it's on, only names on the list can join, and everyone else is refused.

This matters more than people think. There are programs that scan the whole internet for Minecraft servers. The author of one such scanner [describes it](https://matdoes.dev/matscan.md) as "basically sending a packet to every IP address and seeing which ones respond", and warns that griefing groups run their own scanners too. If your server is reachable and has no list, a stranger can find it, walk in and wreck your builds.

In Oreyard the list is always on. You are added and made admin automatically, and you add each friend in **Friends** by their exact Minecraft name. If someone who isn't on the list tries to join, they show up **At the gate**, and you choose whether to **Let in**.

## Port forwarding vs a relay like playit.gg

There are two common ways for friends at their own homes to reach a server on your PC.

**Port forwarding** means telling your router to send Minecraft traffic (port 25565 by default) straight to your PC. It works, but your friends then join with your home's public internet address. That address is now known to everyone you give it to, and to anyone whose scanner finds the open port. It can show your rough location and can be used to flood your connection. Port forwarding itself doesn't let anyone into your PC; it only opens the door to the Minecraft server. But a mistake in router settings can open more than you meant to.

**A relay**, such as [playit.gg](https://playit.gg/), carries your friends' connection to your PC through its own network. playit.gg says your "router stays untouched and your home IP stays private". Friends join with a playit.gg address instead of your home address.

Oreyard uses the second way. Press **From anywhere**, approve it once on playit.gg in your browser, and friends anywhere can join with the playit.gg address. There is no port forwarding to set up, and friends install nothing but Minecraft. If your friends are on the same Wi-Fi, they don't need either: they use your PC's local address, which only works inside your home. More in [Minecraft server without port forwarding](/learn/minecraft-server-without-port-forwarding).

## Keep Java up to date

A Minecraft server runs on Java, and Java gets security fixes like any other program. This is not just theory. In November 2026, Adoptium [published a fix](https://adoptium.net/news/2026/11/temurin-november-2026-cspu-java4shell) for a flaw nicknamed "java4shell" (CVE-2026-114938) that "allows an unauthenticated remote attacker to achieve arbitrary code execution" on some x64 PCs running Java 17 or newer. An old Java on a server that others can reach is a real risk.

If you set up a server by hand, update Java when fixes come out. Oreyard downloads a safe Java by itself, so you don't have to look for one.

## Friends without a bought game

Some friend groups mix people who bought Minecraft and people who use launchers like TLauncher. A normal server checks every player's account with Mojang. To let friends without a bought game in, the server has to skip that check.

The catch: **when the check is off, names aren't proven.** Anyone can type any name. The scanner's author [notes](https://matdoes.dev/matscan.md) that it "may also use the username of a player that has been online before" on such servers, even with a whitelist. So a stranger who has your address and knows a friend's name could join as that friend.

In Oreyard, this is the **Some use TLauncher** answer to **Does everyone own Minecraft?** in "Make your world". Only friends on your list get in, which stops random visitors. To stay safe in this mode:

- Share the address only with your friends, in a private chat.
- Use **From anywhere** rather than port forwarding, so your home address stays private.
- If everyone in your group owns Minecraft, choose **Yes, everyone**. Then names are checked by Mojang.

## Backups protect against the worst day

Even with a good list, things go wrong: a friend burns down a house, a creeper gets into the storage room, or the world file breaks during a power cut. A backup means you lose an hour, not the world.

Oreyard makes a backup after every stop if someone played, keeps them for 1 week, 2 weeks or 1 month, and has **Back up now**. **Restore** saves the world as it is now before going back, so you can change your mind. See [Minecraft server backups](/learn/minecraft-server-backups).

## Downloads: the most common way to get hurt

Most real harm doesn't come from the server. It comes from what people download to run it.

- **Get the server only from official sites.** Vanilla's server comes from Mojang at minecraft.net. Paper comes from papermc.io. A "pre-made server pack" from a random video description can hide anything.
- **Get plugins and mods only from known sites**, such as Modrinth, CurseForge, Hangar (Paper's plugin site) or the author's own page. A plugin runs with full access to your server, and to the files your user account can read.
- **Skip "free" copies of paid plugins.** Nobody checks what has been added to them, and they run with the same access as any plugin.
- **Check the app you use to run the server.** Oreyard is open source, so anyone can read its code on [GitHub](https://github.com/oreyard/oreyard). Its Windows installer and Mac app aren't signed, so Windows may show a warning the first time, and on a Mac you click Open Anyway in System Settings → Privacy & Security once. Only download it from the [Download page](/download) or GitHub.

## What a server shows to others

Even without joining, anyone who has your address can see in their server list the world's message, its version, how many people are on and often some of their names. Players' own addresses are seen by the server when they join, and stored in its logs on your PC. Your friends don't see each other's addresses.

Oreyard can share anonymous usage numbers if you turn on the switch in Settings (it's off by default in Europe). It never sends names, chat or addresses.

## A quick safety list

1. Keep the friends list on, and add only people you know.
2. Use a relay like playit.gg instead of port forwarding, if you can.
3. Keep Java up to date, or let your app do it.
4. Download server files, plugins and mods only from official sites.
5. Keep backups, and copy an important world somewhere else now and then.
6. If friends play without a bought game, share the address only with them.

## Questions

### Can someone hack my PC through a Minecraft server?

It's rare, but not impossible. The real risks are an old Java with a known flaw, and plugins or server files from untrusted sites. Keep Java up to date and download only from official sites, and the risk is small.

### Does hosting a Minecraft server show my IP address?

With port forwarding, yes: friends join with your home's public address, and anyone you give it to sees it. With a relay like playit.gg, friends join with a playit.gg address and your home address stays private. Friends on your Wi-Fi use a local address that only works inside your home.

### Is port forwarding for Minecraft dangerous?

Opening port 25565 for Minecraft doesn't open your whole PC, but it makes your server and home address public, and scanners will find it. Use a friends list if you do it. A relay like playit.gg avoids it altogether.

### Is a whitelist enough to keep strangers out?

On a normal server, where everyone owns Minecraft, yes: names are checked by Mojang. On a server that lets in friends without a bought game, names aren't checked, so someone using a friend's name could get in. There, keep the address private as well.

### Is it safe to let friends use TLauncher on my server?

It works, but names aren't proven, so the friends list is your main protection and the address should stay private. Choose **Some use TLauncher** in Oreyard only if some friends really need it.
