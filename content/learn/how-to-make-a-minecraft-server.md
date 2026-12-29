---
title: How to make a Minecraft server (Java Edition, 2026)
description: How to make a Minecraft Java server for free on your own PC, step by step. The easy way with Oreyard, or by hand with server.jar, eula.txt and ports.
short: Make a Minecraft server
keywords: how to make a minecraft server, mc server, make a minecraft server for free, minecraft server on pc, minecraft java server, host a minecraft server
updated: 2026-12-28
---

To make a Minecraft Java server for free, you run Minecraft's server program on your own PC and give your friends its address. You can do it by hand with the official `server.jar` from minecraft.net, or let a free app like Oreyard set it up for you. Either way, the world is on while your PC is on, and your friends join through Multiplayer.

## What a Minecraft server is

A server is a program that holds a Minecraft world and lets other players into it. When you play single player, your game runs the world just for you. A server runs the world on its own, so friends can join, leave and come back, even when you aren't playing yourself.

A server needs three things:

1. A computer that is switched on. That can be your own PC or one you rent.
2. The server program, which is free from Mojang (the makers of Minecraft).
3. An address your friends can reach. On the same Wi-Fi that is easy. From other homes it takes a bit more.

## The three ways to get a server

| Way | Cost | Good for | Catch |
|---|---|---|---|
| Rent a server from a host, or use Realms | Monthly fee | A world that is on all the time, even when your PC is off | You pay every month. Realms has no mods or plugins |
| A free host, like Aternos or Minehut | Free, with ads or limits | Trying things out, a world that runs while your PC is off | Queues at busy times, small memory, and the server stops when nobody is on |
| Your own PC | Free | Playing with friends you know, with all your PC's memory | The world is only on while your PC is on |

There is no single best choice. If your PC is often off or slow, a free host like Aternos is a fair pick. If your PC is decent and you mostly play together at the same times, your own PC gives you the most for free. You can read more in [free Minecraft server hosting](/learn/free-minecraft-server-hosting) and [Aternos alternatives](/learn/aternos-alternative).

The rest of this page is about the third way: a server on your own PC.

## The easy way: with Oreyard

Oreyard is a free, open-source app for Windows, Mac and Linux that does all the server steps for you. For mods it runs Fabric (not Forge).

1. **Download Oreyard** from the [download page](/download) and install it. On Windows, the installer is not signed yet, so Windows may say it protected your PC. Click **More info**, then **Run anyway**. On a Mac, open the .dmg and drag Oreyard to Applications; the first time, macOS won't open it because it isn't signed by Apple, so go to **System Settings → Privacy & Security** and click **Open Anyway**. On Linux, open the .deb (Ubuntu, Debian, Mint) or the .rpm (Fedora, openSUSE), or allow the AppImage to run and double-click it.
2. **Tell it your Minecraft name.** The first time, Oreyard asks **"What's your Minecraft name?"**. You become the world's admin and the first player on its list.
3. **Make your world.** On the **"Make your world"** screen, give it a **Name** and pick **"A new world"** or **"A world you have"** (one of your single-player worlds, see [singleplayer world to multiplayer](/learn/singleplayer-world-to-multiplayer)).
4. **Answer "Does everyone own Minecraft?"** Pick **"Yes, everyone"** if all your friends bought the game. Pick **"Some use TLauncher"** if some play without a bought copy. In that mode, names aren't checked, so share the address only with friends.
5. **Choose the Server type.** **Paper** ("Faster, with plugins"), **Vanilla** (plain Minecraft) or **Fabric** (for mods). Plugins and mods are added later, on the world's Plugins or Mods page.
6. **Choose the Memory and the Minecraft version.** Pick the version your friends play. See [how much RAM a Minecraft server needs](/learn/how-much-ram-for-a-minecraft-server) if you are unsure.
7. **Agree to Minecraft's rules (EULA)** and create the world. Oreyard downloads a safe Java and the server by itself.
8. **Add your friends.** In the **Friends** tab, type each friend's exact Minecraft name and add them. Only people on this list can join.
9. **Share the address.** Press **Copy** and send it. On the same Wi-Fi that works straight away. For friends at their own homes, press **"From anywhere"** and approve a free playit.gg account once in your browser. Then the address works from anywhere, with no port forwarding.

Oreyard also makes a backup every time the world stops (if someone played), shows the chat, and tells you when a friend joins. The [guide](/guide) walks through every screen.

## The manual way: step by step

This is how a server works under the hood. It is worth knowing even if you use an app.

### 1. Install Java

The Minecraft server is a Java program, so you need Java on your PC. Each Minecraft version needs a certain Java version. The [Minecraft Wiki's server tutorial](https://minecraft.wiki/w/Tutorial:Setting_up_a_Java_Edition_server) lists which one. Use a recent build from a trusted source like [Adoptium](https://adoptium.net/), and keep it updated.

### 2. Download the server

Get `server.jar` from the official page: [minecraft.net/download/server](https://www.minecraft.net/en-us/download/server). It is free. Make a new, empty folder for your server, for example `my-server`, and put the file in it. If the file has a longer name, rename it to `server.jar`.

### 3. Start it once

Open a terminal (on Windows, Command Prompt or PowerShell) in that folder and run:

```
java -Xmx2G -Xms2G -jar server.jar nogui
```

What each part means:

- `-Xmx2G` is the most memory the server may use (here 2 GB). `-Xms2G` is how much it starts with.
- `-jar server.jar` runs the server program.
- `nogui` skips the server's own small window, so it runs in the terminal.

The first time, the server stops almost at once. That is normal. It has made some files, including `eula.txt`.

### 4. Agree to the EULA

Open `eula.txt` in a text editor. Change `eula=false` to `eula=true` and save. This means you agree to [Minecraft's EULA](https://www.minecraft.net/en-us/eula). The server won't run without it.

### 5. Set up server.properties

Open `server.properties`. A few useful lines:

| Line | What it does |
|---|---|
| `motd=` | The text friends see under your server's name |
| `max-players=` | How many can be on at once |
| `white-list=true` | Only players on your list can join |
| `server-port=25565` | The port. 25565 is Minecraft's default |
| `level-name=world` | The name of the world folder |
| `online-mode=true` | Checks that every player owns Minecraft. Leave it on unless you know why not |

Save, then start the server again with the same `java` command. This time it builds the world.

### 6. Add your friends and yourself

While the server runs, type commands into its terminal (no `/` needed there):

```
whitelist on
whitelist add YourName
whitelist add FriendName
op YourName
```

`whitelist add` puts a player on the list of people allowed in. `op` makes someone an admin, so they can use commands in the game. Only op people you trust. To stop the server safely, type `stop`. Closing the window instead can lose the last few minutes of play.

### 7. Let friends connect

- **Same Wi-Fi:** friends use your PC's local address, like `192.168.1.20`. You can find it in your network settings.
- **Other homes:** the usual way is port forwarding. You log in to your router and send port 25565 to your PC's local address. Then friends join with your public IP address.

Port forwarding often does not work. Many internet providers share one public address between many homes (this is called CGNAT), and then nothing you change on the router helps. It also gives your home's IP address to everyone who joins. A free relay like playit.gg avoids both problems. Read more in [Minecraft server without port forwarding](/learn/minecraft-server-without-port-forwarding) and [is it safe to host a Minecraft server](/learn/is-it-safe-to-host-a-minecraft-server).

### 8. Back up

Copy the world folder somewhere safe while the server is stopped. Do it often. See [Minecraft server backups](/learn/minecraft-server-backups).

## Which way should you pick?

If you like knowing how things work, the manual way teaches you a lot and costs nothing. If you just want your friends in tonight, an app saves you the Java, the files, the commands and the router. And if your PC can't stay on when your friends want to play, a hosted server is the better choice, free or paid.

If a friend still can't get in, go through [my friend can't join my Minecraft server](/learn/friend-cant-join-minecraft-server).

## Questions

### Can I make a Minecraft server for free?

Yes. The server program from minecraft.net is free, and you can run it on your own PC at no cost. Free hosts like Aternos also exist, with ads, queues and limits. A server on your own PC only runs while your PC is on.

### Do my friends need to own Minecraft to join my server?

With a normal server, yes: it checks every player's account. You can turn that check off (`online-mode=false`, or "Some use TLauncher" in Oreyard), but then names aren't checked, so anyone who knows a friend's name and your address could join as them. Share the address only with people you trust.

### What port does a Minecraft server use?

A Minecraft Java server uses port 25565 by default. You can change it with `server-port` in `server.properties`. With a relay like playit.gg you don't need to open this port on your router.

### Can I host a Minecraft server on my PC and play on the same PC?

Yes. Run the server, then open Minecraft on the same PC and join `localhost`. Your PC needs enough memory for both the game and the server.

### Can phone or console players join a Java server?

Not on their own. Minecraft Java and Bedrock (phones, consoles, Windows Bedrock) use different servers. Extra plugins can bridge them, but Oreyard does not support that.
