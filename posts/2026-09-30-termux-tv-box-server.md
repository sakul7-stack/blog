---
title: Turn an Android TV Box into a Server with Termux
summary: No Armbian image for your box? Keep Android, run Termux. SSH, 24/7 boot script, debloat, website, files, remote access.
---

No Armbian image for your box? Keep Android. Run Termux on top. No
root. No bricking risk.

![Termux on an Android TV box: Android 13.1, 32-bit ARM, 2 GB RAM, Ethernet](/media/termux/ssh_termux.png)

My box: `dolphin Q96`, 32-bit ARM, 2 GB RAM, ~4.4 GB storage, Ethernet
at `192.168.1.37`.

> **Better option if available:** if a Debian/Armbian image exists for
> your chip, use it. Proper kernel, `systemd`, no Android fighting
> background processes. See my
> [ViaTV S905X guide](https://blog.kushal-kc.com.np/posts/flash-viatv-linux/).
> Termux is for boxes that cannot be flashed.

## Limits

| Works | Does not work |
|---|---|
| SSH, SFTP | Docker |
| Nginx/PHP sites | Ports under 1024 without root |
| Python, Node.js, bots | `systemd` |
| MariaDB (small) | Heavy databases, transcoding |
| Tunnel access | Full hardware control |

## You need

- Android 7+, ideally 2 GB RAM+
- Ethernet cable
- Keyboard/mouse for setup
- Computer on the same network
- Airflow, reliable power adapter

> **Safety:** no-name boxes may ship with malware. Factory reset,
> remove unknown apps, keep private data off the box. Strange ads or
> unknown traffic? Do not use it.

## 1. Install Termux

Get Termux and Termux:Boot from F-Droid or the official GitHub. Not
the Play Store. Same source for both, or they will not work together.

```sh
pkg update && pkg upgrade -y
pkg install -y openssh nano wget curl git htop net-tools termux-services
exit   # close Termux fully, reopen it
```

## 2. SSH

```sh
passwd
whoami         # e.g. u0_a67
sv-enable sshd
ifconfig       # find the box IP
```

From your computer:

```sh
ssh u0_a67@192.168.1.37 -p 8022
```

Use your username/IP. Port is 8022. Reserve the IP in your router.

## 3. Run 24/7

Open Termux:Boot once. Then:

```sh
mkdir -p ~/.termux/boot
nano ~/.termux/boot/start-server
```

```sh
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock
. $PREFIX/etc/profile
```

```sh
chmod +x ~/.termux/boot/start-server
```

In Android settings: battery optimization **off** for Termux and
Termux:Boot. Disable sleep/screensaver power-off.

Android 12+ kills Termux child processes (signal 9). Fixes:

- **Android 14+:** Developer options → Disable child process restrictions.
- **Android 12L/13:** enable debugging, run from your computer:

```sh
adb shell settings put global settings_enable_monitor_phantom_procs false
```

- **Android 12:**

```sh
adb shell "/system/bin/device_config set_sync_disabled_for_tests persistent"
adb shell "/system/bin/device_config put activity_manager max_phantom_processes 2147483647"
```

Turn debugging off. Reboot. Test SSH. Still dead? Open Termux once by
hand. Some firmware blocks auto-start.

## 4. Debloat

No root needed. ADB from your computer. Disable, never delete.

Developer options on (tap Build number 7 times). Debugging on. Then:

```sh
adb connect 192.168.1.37:5555
adb devices
adb shell pm list packages -3   # added apps
adb shell pm list packages -s   # system apps
adb shell pm disable-user --user 0 com.netflix.ninja
adb shell pm disable-user --user 0 com.google.android.youtube.tv
adb shell pm disable-user --user 0 com.google.android.videos
adb shell pm disable-user --user 0 com.google.android.music
adb shell pm enable com.netflix.ninja   # undo
```

> **Never disable:** Termux, Termux:Boot, Settings, System UI, your
> launcher, keyboard, Wi-Fi/Ethernet/Bluetooth. Unknown package? Leave it.

Kill animations:

```sh
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
```

Also: remove widgets/live wallpapers, turn off Play Store auto-updates,
no "task killer" apps, no strict background process limit.

```sh
adb shell dumpsys meminfo   # compare before/after
free -h; htop               # in Termux
```

Stop services you do not need: `sv-disable nginx`. Debugging off.

## 5. Website

```sh
pkg install -y nginx
sv-enable nginx
echo '<h1>Hello from my TV box!</h1>' > $PREFIX/share/nginx/html/index.html
```

Open `http://192.168.1.37:8080`. Add `php`, `php-fpm`, `mariadb` only
if needed. RAM is limited.

## 6. File server

```sh
termux-setup-storage
```

Allow permission. Files: `~/storage`. Connect via SFTP (FileZilla/
WinSCP): box IP, port 8022, Termux username/password. USB drives
usually appear at `~/storage/external-1`, writable only in Termux's folder.

## 7. Remote access

Do not port-forward. Use a tunnel:

- **Private:** Tailscale app on box and phone/laptop, same account,
  SSH to the Tailscale IP.
- **Public website:** Cloudflare Tunnel:

```sh
pkg install -y cloudflared
cloudflared tunnel --url http://localhost:8080
```

Temporary URL for testing. Named tunnel + your domain for permanent.

## Optional: Debian

```sh
pkg install -y proot-distro
proot-distro install debian
proot-distro login debian
```

Not a VM. Shares Android kernel. Still no `systemd`, no Docker.

## Secure it

```sh
ssh-keygen -t ed25519   # on your computer
cat ~/.ssh/id_ed25519.pub
```

Put that line in `~/.ssh/authorized_keys` on the box. Test key login.
Then set `PasswordAuthentication no` in `$PREFIX/etc/ssh/sshd_config`:

```sh
sv restart sshd
pkg upgrade   # regularly
```

## Troubleshooting

| Problem | Fix |
|---|---|
| SSH refused | `sv up sshd`, port 8022 |
| Dies after a while | Wake lock, battery settings, Step 3 |
| Download errors | `termux-change-repo`, pick another mirror |
| App will not install | `uname -m`; 32-bit boxes lack some software |
| Hot / reboots | Better airflow, better power adapter |

