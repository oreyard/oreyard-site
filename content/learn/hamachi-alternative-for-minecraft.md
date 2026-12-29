---
title: "Hamachi alternative for Minecraft (no VPN for friends)"
description: "A Hamachi alternative for Minecraft: Hamachi, Radmin VPN, ZeroTier and Tailscale compared with a relay address friends join without installing anything."
short: Hamachi alternative
keywords: hamachi alternative for minecraft, hamachi alternative, radmin vpn minecraft, zerotier minecraft server, tailscale minecraft server, minecraft lan over internet, play minecraft lan on different networks, hamachi minecraft not working
updated: 2026-12-28
---

Hamachi, Radmin VPN, ZeroTier and Tailscale all make a private network, so you and your friends seem to be on the same Wi-Fi. They work for Minecraft, but every friend has to install the same program and join your network, and the free plans limit how many can. The alternative is a relay address: your friends type one address into Minecraft and install nothing. Oreyard, a free app for Windows, Mac and Linux, runs a Minecraft Java server on your PC and gives it such an address with one button.

## Why people look for a Hamachi alternative

Hamachi was the classic way to play Minecraft "over LAN" with friends in other houses. It still works, and it still gets updates. But it has limits that friend groups keep running into:

- **Everyone installs it.** Every computer has to join your Hamachi network, so every friend installs Hamachi and keeps it running.
- **Five computers on the free plan.** [Hamachi is free for up to 5 computers](https://vpn.net/) in a network, and you count as one of them. That's you plus four friends.
- **Linux is left behind.** The [Linux version](https://vpn.net/linux) is command line only.
- **The LAN list is fragile.** Minecraft finds "Open to LAN" worlds with a broadcast that a virtual network may not pass on, so friends often have to type your Hamachi address and port by hand.

## Hamachi vs Radmin VPN vs ZeroTier vs Tailscale vs a relay

Checked on 15 December 2026, on each tool's own website.

| | Friends install it | Free plan | Systems |
|---|---|---|---|
| [Hamachi](https://vpn.net/) | Yes | Up to 5 computers per network | Windows, macOS, Linux (command line) |
| [Radmin VPN](https://www.radmin-vpn.com/) | Yes | Free, no player limit stated | Windows only |
| [ZeroTier](https://www.zerotier.com/pricing/) | Yes | 10 devices, one network, non-commercial use | Windows, macOS, Linux, phones |
| [Tailscale](https://tailscale.com/pricing) | Yes | Up to 6 users, or share one machine with friends | Windows, macOS, Linux, phones |
| A relay like [playit.gg](https://playit.gg/) | No, only the host | 4 ports; one Minecraft world needs one | Host's PC; friends just use Minecraft |
| Oreyard (relay built in) | No, only the host | Free and open source, up to 100 players | Host: Windows 11, macOS 11 or newer, or 64-bit Linux |

Free plans change. ZeroTier's free plan, for example, went from 25 devices in 2024 to 10 today, so check before you count on a number.

## What a VPN tool is good at

- **Sharing a single-player world.** With a VPN, you can press **Open to LAN** in your own world and friends join it while you play. You don't need a separate server.
- **More than Minecraft.** The same network works for other LAN games and for reaching your own files.
- **Radmin VPN is simple and free** on Windows, with no small player limit.

## Where a relay address is better

- **Friends install nothing.** To their Minecraft, the relay address is a normal server address. Nobody joins a network, and nobody has to keep a program open.
- **No member limit from the tool.** Nobody counts devices. How many can play depends on your server and your PC.
- **Every system.** A friend on a Mac or a school laptop where they can't install programs can still join.
- **No LAN list to fail.** Friends add the address under **Multiplayer → Add Server**, once, and it's there next time.

The catch is the same as with a VPN: the world runs on your PC, so it's on only while your PC is on. A relay also sends every connection through its own servers, so ping can be a little higher than a direct one. How a relay works is explained in [Minecraft server without port forwarding](/learn/minecraft-server-without-port-forwarding).

## How to switch from Hamachi to Oreyard

Oreyard runs a real Minecraft Java server on your PC (Vanilla or Paper) and has the playit.gg relay built in:

1. [Download Oreyard](/download) and install it.
2. In **Make your world**, pick the Minecraft version your friends play. To keep the world you played over Hamachi, choose **A world you have** next to **Name** and pick it. Oreyard works on a copy.
3. Add your friends by their exact Minecraft name in **Friends**. Only people on the list can join.
4. Press **From anywhere** once and approve it on playit.gg with a free account.
5. Press **Copy** and send the address. Your friends add it in Minecraft and join. They can uninstall Hamachi.

The [guide](/guide) shows each step with pictures. More on keeping a world in [turning a single-player world into a multiplayer one](/learn/singleplayer-world-to-multiplayer).

## Who should use which

**Keep a VPN tool if** you want to share the single-player world you're playing in right now without running a server, if you play other LAN games too, or if your friends already have it set up.

**Use a relay like Oreyard if** you're tired of getting every friend to install and join a network, if you hit the free plan's member limit, or if a friend is on a Mac or a laptop where they can't install things.

For every other way to play together, see [play Minecraft Java with friends](/learn/play-minecraft-java-with-friends).

## Questions

### What is the best Hamachi alternative for Minecraft?

If you want your friends to install nothing, a relay address is the easiest: they type one address into Minecraft. Oreyard gives your server such an address with one button, for free, on Windows, Mac and Linux. If you prefer a virtual LAN, Radmin VPN is free with no small limit but only runs on Windows, and ZeroTier and Tailscale run everywhere but have member limits on their free plans.

### Is Hamachi still free?

Yes. According to Hamachi's website, it's free for up to 5 computers in a network, including yours. Bigger networks need a paid plan.

### Why is Hamachi not working for Minecraft?

Common reasons: a friend isn't online in the Hamachi network, the firewall blocks Java on the host's PC, or the "Open to LAN" world doesn't show up because the network doesn't pass on Minecraft's LAN broadcast. Try typing the host's Hamachi address and the port shown in chat. If friends still can't join, see [my friend can't join my Minecraft server](/learn/friend-cant-join-minecraft-server).

### Can you play Minecraft LAN on different networks without Hamachi?

Yes. Run a server on your PC and give it a relay address, like the one from playit.gg, and friends on any network join with that address. Mods like e4mc can share a single-player world the same way.

### Do my friends need to install anything with Oreyard?

No. Only the PC that runs the world needs Oreyard. Friends just add the address in Minecraft, on Windows, Mac or Linux.
