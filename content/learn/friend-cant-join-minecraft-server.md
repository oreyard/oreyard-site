---
title: My friend can't join my Minecraft server (every fix)
description: Friend can't join your Minecraft world or server? Find the message they see, from Unknown host to Failed to verify username, and fix it step by step.
short: Friend can't join
keywords: my friend can't join my minecraft world, friend can't join minecraft server, minecraft unknown host, minecraft connection timed out, failed to verify username, not white-listed on this server, incompatible client
updated: 2026-12-14
---

When a friend can't join your Minecraft server, the message they see tells you why. Most of the time it's one of three things: a wrong letter in the address, a different Minecraft version, or their name not being on your server's list. If none of those, the problem is often on the friend's side: their internet provider, their account settings or their launcher.

## Start here: what does your friend see?

Ask your friend for the exact words on their screen. Then find them in this table. These are the messages in Minecraft Java Edition today. Older versions said some of them a little differently.

| What your friend sees | What it usually means | Fix |
|---|---|---|
| **Unknown host** | The address is wrong, or their internet provider can't look it up | Paste the address again. If it's right, they change their DNS server or try a hotspot |
| **Connection timed out** or **Timed out** | The server is off, the address leads nowhere, or their network blocks it | Check your world is on. Try a hotspot. With TLauncher, add the port to the address |
| **Connection refused** | Nothing is listening at that address and port | Start your server. Check the port in the address |
| **Can't connect to server** (in the server list) | The server is off or can't be reached | Start it, then press Refresh |
| **Failed to verify username!** | The server checks accounts, and theirs didn't pass | Restart Minecraft and the launcher. Without a bought game, see below |
| **Invalid session** | Their login to Minecraft has expired | Restart Minecraft and the launcher |
| **Incompatible client! Please use 26.3** (or "Outdated client" / "Outdated server" in older versions) | They play a different Minecraft version than the server | Pick the server's version in the launcher |
| **Incompatible version!** (red, in the server list) | Same as above | Same as above |
| **You are not white-listed on this server!** | Their name isn't on your list of allowed players | Add their exact Minecraft name |
| **Multiplayer is disabled. Please check your Microsoft account settings.** | Their Microsoft account doesn't allow multiplayer, common on child accounts | Allow multiplayer in the account's Xbox privacy settings |
| **You are banned from this server** | Someone banned them | `pardon <name>` in the server console |
| **The server is full!** | `max-players` has been reached | Raise `max-players` in `server.properties` |
| A message about mods or missing mods | Their game has different mods than the server | Use the same mods as the server, or none |

## Step-by-step checks

Go through these in order. Each one takes a minute.

### 1. Check the world is on

It sounds obvious, but it's the most common cause. The server must be running, and if it's on your PC, your PC must be awake. Sleep mode stops it too. Check that you can join it yourself.

### 2. Check the address, letter by letter

One wrong letter is enough. Copy it, don't retype it. Send it in a chat app so your friend can copy it too.

- On the same Wi-Fi, the address is your PC's local address, like `192.168.1.20`.
- From other homes, it's your public address (with port forwarding) or a relay address like one from playit.gg. A local `192.168…` address never works from another house.

If the port is not 25565, it goes after a colon: `address:port`.

### 3. Check the Minecraft version

Your friend's game must be the same version as the server. In the Minecraft Launcher, they open **Installations**, make a new one with the server's version, and play that. Minecraft Java versions are numbered by year now, like 26.3. Older ones look like 1.21.10.

### 4. Check your friend is on the list

If your server uses a whitelist (a list of players allowed in), add them in the server console:

```
whitelist add FriendName
```

Use their exact Minecraft name, not their Xbox or Discord name.

### 5. Try a phone's hotspot

Ask your friend to connect their PC to their phone's hotspot and try again. **If it works on your phone's hotspot, the friend's internet provider is blocking it.** It's not your server. They can try changing their DNS server, ask their provider, or play from another network. School and work Wi-Fi often block games on purpose.

### 6. Account checks

"Failed to verify username!" means your server checks that every player owns Minecraft (`online-mode=true` in `server.properties`), and your friend's account didn't pass.

- If they own the game, they should fully close Minecraft and the launcher, open them again, and log in.
- If they play without a bought copy, they can't join a server that checks accounts. You can turn the check off, but then names aren't checked at all. Anyone who knows your address and a friend's name could join as that friend, even with a whitelist. Share the address only with friends.

### 7. TLauncher

Some launchers, like TLauncher, can't follow the short form of some addresses. According to [Aternos's help page](https://support.aternos.org/en/1075-tlauncher-java-edition), TLauncher users should add the port number to the address, as `address:port`, when they get "Connection timed out".

### 8. Child accounts

"Multiplayer is disabled" comes from the Microsoft account, not your server. A parent signs in to the family's Microsoft account, opens the child's Xbox privacy and online safety settings, and allows joining multiplayer games. It can take a while to apply. Then the child signs out and back in.

## If you use a relay like playit.gg

If one friend gets "Unknown host" while others get in, [playit.gg's help page](https://playit.gg/support/minecraft-java-unknown-host/) says their internet provider can't look up the address. The fix is to change the DNS server on that friend's computer. The hotspot test shows it quickly. More in [Minecraft server without port forwarding](/learn/minecraft-server-without-port-forwarding).

## If you use Oreyard

Oreyard, a free app that runs a Minecraft Java server on your PC, has these checks built in, in the **Friends** tab:

- **"Friend can't join?"** first checks that your world can be reached through its address. Then it asks **"What do they see?"**. Pick **Unknown host**, **Timed out**, **Outdated client**, **Failed to verify**, **Multiplayer is disabled** or something else, and it shows the fix. **Copy help** copies it, ready to send to your friend.
- People who try to join but aren't on your list show up **"At the gate"**. Press **Let in** to add them.
- Oreyard can also send you a notification when someone tries to join and can't.

If your friends are on another Wi-Fi, make sure **"From anywhere"** is on, so the address works outside your home. The [guide](/guide) shows each screen.

## Problems no setting can fix

- **Phone and console players** use Bedrock Edition and can't join a Java server without extra plugins. Oreyard doesn't support them.
- **Your PC is off.** A server on your PC is only on while your PC is on. If friends want to play when you're away, a hosted server is the better fit (see [free Minecraft server hosting](/learn/free-minecraft-server-hosting)).

## Questions

### Why can't my friend join my Minecraft world?

The most common reasons are a wrong address, a different Minecraft version, or your friend not being on the server's whitelist. If those are fine, their internet provider may be blocking it: if it works on their phone's hotspot, that's the cause.

### What does "Unknown host" mean in Minecraft?

It means your friend's computer couldn't turn the address into a place to connect to. Either the address has a typo, or their internet provider can't look it up. Paste the address again, then try changing their DNS server or their phone's hotspot.

### What does "Failed to verify username" mean?

The server checks that every player owns Minecraft, and your friend's account didn't pass. If they own the game, they should restart Minecraft and the launcher. Players without a bought copy can't join a server that checks accounts.

### How do I fix "Incompatible client" in Minecraft?

Your friend plays a different Minecraft version than the server. In the Minecraft Launcher, they make an installation with the server's exact version and play that. Older versions of Minecraft called this "Outdated client" or "Outdated server".

### Why can my friend join on a hotspot but not at home?

Their home internet provider or router is blocking the connection or can't look up the address. It's not your server. They can change their DNS server, ask their provider, or keep using another network.
