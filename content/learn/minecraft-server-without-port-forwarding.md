---
title: Minecraft server without port forwarding (2026)
description: Let friends join your Minecraft server without port forwarding. Why router setup often fails, how a free relay like playit.gg works, and how Oreyard uses it.
short: No port forwarding
keywords: minecraft server without port forwarding, minecraft server no port forward, playit.gg minecraft, cgnat minecraft server, minecraft server different wifi, host minecraft server without router
updated: 2026-12-28
---

You can run a Minecraft server without port forwarding by using a relay: a free service like playit.gg gives you a public address and passes your friends' connections to your PC through a link your PC opens itself. You never touch your router, it works even when your internet provider blocks port forwarding, and players don't see your home's IP address. Oreyard sets this up for you with one button, "From anywhere".

## What port forwarding is

Your home has one connection to the internet, through your router. Every phone, laptop and console in the house shares it. When a message comes in from outside, the router has to know which device it is for.

For things you start yourself, like a website, the router remembers and sends the answer back to the right device. But when a friend tries to join your Minecraft server, nothing in your house asked for that connection. The router doesn't know where it goes, so it drops it.

Port forwarding is a rule you add to the router: "send everything that arrives on port 25565 to this PC." 25565 is Minecraft's default port. With that rule, your friends join with your home's public IP address.

## Why it often doesn't work

Port forwarding is the classic way, and the [Minecraft Wiki explains it](https://minecraft.wiki/w/Tutorial:Setting_up_a_Java_Edition_server). It still fails for a lot of people:

- **You can't get into the router.** You need its admin password. In a shared flat, a school, a dorm or a parent's home, you may not have it, or shouldn't change it.
- **Every router is different.** The setting is named differently on each brand, and some internet providers lock it.
- **CGNAT.** Many internet providers, and most mobile data, share one public address between many homes. Your router doesn't own a public address at all, so a rule on it has nothing to forward. Nothing you do at home can fix that.
- **Your PC's local address changes.** The rule points at your PC's local address, like `192.168.1.20`. If the router gives your PC a new one, the rule quietly stops working.
- **The firewall.** Windows, macOS or Linux may block Java even when the router is right.

## Why it can be risky

Port forwarding opens a door from the whole internet to your PC. Bots scan the internet all day for open Minecraft servers. If your server has no whitelist (a list of players allowed in), strangers can walk in and grief your world. You also give your home's public IP address to everyone who joins, and that address can show roughly where you live and can be used to flood your connection.

None of this is a reason to panic. A server with a whitelist and an up-to-date Java is fairly safe. But you should know what you are opening. See [is it safe to host a Minecraft server](/learn/is-it-safe-to-host-a-minecraft-server).

## How a relay like playit.gg works

A relay turns the connection around. Instead of your friends trying to get in, your PC reaches out:

1. A small program on your PC connects out to the relay's servers. Routers almost always allow connections that start inside your home, so this works behind any router and with CGNAT.
2. The relay gives you a public address on its own servers.
3. Your friend types that address into Minecraft. Their game connects to the relay.
4. The relay passes the connection along the link your PC already opened, to your Minecraft server.

Your friends only ever see the relay's address, not yours. And they install nothing: to their Minecraft, it's a normal server address.

[playit.gg](https://playit.gg/) is a popular relay with a free plan. According to [its help page](https://playit.gg/support/playit-premium/), free accounts get 4 ports, and the paid plan raises that to 16. One port is enough for one Minecraft world.

The catch: every packet takes a detour through the relay's servers, so the ping can be a little higher than a direct connection, depending on where you and the relay are. For most friend groups it's fine.

## Doing it by hand with playit.gg

You can use playit.gg with any server, including one you set up yourself (see [how to make a Minecraft server](/learn/how-to-make-a-minecraft-server)):

1. Start your Minecraft server on your PC as usual.
2. Download the playit program from [playit.gg](https://playit.gg/) and run it.
3. It shows a link. Open it, log in or make a free account, and add the program to your account.
4. On playit.gg, create a tunnel of the Minecraft Java type that points to your server's port, 25565.
5. playit.gg shows the address for your server. Send it to your friends.

Keep both your server and the playit program running while friends play.

## How Oreyard does it: "From anywhere"

Oreyard, a free app for Windows, Mac and Linux that runs a Minecraft Java server on your PC, has playit.gg built in. You don't install the playit program separately.

1. Make your world in Oreyard (the [guide](/guide) shows how).
2. Press **"From anywhere"** at the top.
3. Your browser opens playit.gg. Make a free account or log in, and approve Oreyard. The button shows **"Approve on playit.gg"** while it waits.
4. Back in Oreyard, the address changes to one that works from anywhere.
5. Press **Copy** and send it to your friends.

You only approve it once. After that, every time the world starts, the same address works again. **Settings** shows the connection and can disconnect it.

Two things to know:

- The address only works while Oreyard and your world are on. Your world is on while your PC is on. If you need a world that's on when your PC is off, a hosted server is the better choice (see [free Minecraft server hosting](/learn/free-minecraft-server-hosting)).
- Keep your friend list in Oreyard's **Friends** tab short and real. Only people on it can join, which matters more once the address works from anywhere.

## When a relay address doesn't work for a friend

Sometimes one friend gets "Unknown host" while everyone else gets in. According to [playit.gg's help page](https://playit.gg/support/minecraft-java-unknown-host/), this happens when the friend's internet provider can't look up the address. The fix is on the friend's side: change their computer's DNS server. Trying their phone's hotspot is a quick test. If it works there, their home internet is the problem.

For every other error, see [my friend can't join my Minecraft server](/learn/friend-cant-join-minecraft-server).

## Other ways without port forwarding

- **A hosted server** (Realms, Aternos, paid hosts): the world runs on someone else's computer, so no port forwarding at all.
- **The e4mc mod**: shares your single-player world over the internet while you play. See [play Minecraft Java with friends](/learn/play-minecraft-java-with-friends).
- **VPN tools** like Radmin VPN or Hamachi: they also avoid port forwarding, but every friend has to install them and join your network. See [Hamachi alternatives for Minecraft](/learn/hamachi-alternative-for-minecraft).

## Questions

### Can you host a Minecraft server without port forwarding?

Yes. A relay like playit.gg gives your server a public address and passes connections to your PC through a link your PC opens itself. Hosted servers like Realms or Aternos also need no port forwarding, because they don't run on your PC.

### Is playit.gg free?

playit.gg has a free plan. According to playit.gg's own help page, free accounts get 4 ports and the paid plan gives 16. One Minecraft Java world needs one port.

### Does playit.gg hide my IP address?

Yes, from the players. Your friends connect to playit.gg's address, and playit.gg passes the connection to your PC, so they don't see your home's public IP address.

### Why doesn't port forwarding work on my internet?

The most common reason is CGNAT: your internet provider shares one public address between many customers, so your router has no public address of its own to forward. Locked routers and a firewall blocking Java are other common reasons. A relay avoids all of them.

### Do my friends need to install playit.gg?

No. Only the PC running the server needs it. Your friends just type the address into Minecraft. With Oreyard, the host doesn't install it separately either, because it's built in.
