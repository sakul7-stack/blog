---
title: OpenWrt on TP-Link Routers TL-WR841N v14 & TL-WR840N v4
summary: Flashing OpenWrt on old TP-Link routers, TFTP recovery, a trimmed custom build.
---

Old TP-Link routers are cheap, everywhere, and surprisingly capable once the
stock firmware is gone. This guide covers the two I run at home: a
**TL-WR840N v4** running a near-stock modern OpenWrt as my main router,
and a **TL-WR841N v14** on a custom-trimmed OpenWrt build.

<div class="center">

[![OpenWrt](/media/tplink/openwrt.png)](https://openwrt.org/)

</div>

> **Warning:** flashing the wrong image for your exact hardware version can
> brick the router. The version printed on the label on the bottom (e.g.
> `TL-WR841N v14`) must match the image exactly. When in doubt, stop and
> check the [OpenWrt device page](https://openwrt.org/toh/tp-link/tl-wr841n)
> for your model first. Flash over **Ethernet, never Wi-Fi**, and don't
> pull the power mid-flash.

<div class="row">

![TP-Link TL-WR840N v4](/media/tplink/tp-link-tl-wr840n-v4.jpg)
**TP-Link TL-WR840N v4**

![TP-Link TL-WR841N v14](/media/tplink/tp-link-tl-wr841n-v14.jpg)
**TP-Link TL-WR841N v14**

</div>

## What You Need

- The correct image for your exact model **and hardware version**
  (`-sysupgrade.bin` for normal flashing, `-tftp-recovery.bin` for TFTP)
- A laptop with an Ethernet port (or a USB-Ethernet adapter)
- An Ethernet cable
- A static IP address set on your laptop for TFTP recovery
- A TFTP server for recovery flashing. On Linux:
  `sudo pacman -S tftp-hpa` (Arch) or `sudo apt install tftpd-hpa` (Debian/Ubuntu)

## TP-Link TL-WR840N v4

### Specs

| | |
|---|---|
| SoC | MediaTek MT7628AN |
| RAM | 64 MB (~58 MB usable) |
| Flash | 8 MB |
| Wi-Fi | 2.4 GHz |
| Ethernet | 10/100 Mbps |
| OpenWrt here | 25.12.5 |
| Role here | Main router, WireGuard server |
| LAN IP here | `192.168.10.1` |


### Flashing: Stock Web UI

For routers with a supported stock firmware, this is the easy path.
The official install instructions and download links for this exact
model are on the OpenWrt wiki:
[**TL-WR840N v4: installation & flashing**](https://openwrt.org/toh/tp-link/tl-wr840n_v4)

1. Plug the laptop into a LAN port by Ethernet. Set the laptop to get its
   address by DHCP (usually `192.168.0.x`).
2. Log in to the stock UI at `http://192.168.0.1`.
3. Go to **System Tools → Firmware Upgrade**, choose the OpenWrt
   `sysupgrade` image for your exact version, and upload it.
4. Wait for the router to reboot. Don't touch the power. This takes a
   few minutes.
5. The router now runs OpenWrt. It gets the default LAN address
   `192.168.1.1` unless your image customises it.

If the stock UI refuses the file, or the version is unsupported by current
OpenWrt, use TFTP recovery instead.

### Flashing: TFTP Recovery

Use this when the web UI method fails, or to recover a router that will
not boot normally. You need the TFTP recovery image for the TL-WR840N v4
from the [OpenWrt wiki page](https://openwrt.org/toh/tp-link/tl-wr840n_v4)
(it is named `...-tftp-recovery.bin`).

1. Copy the recovery image to your TFTP server root and rename it
   exactly to `tp_recovery.bin`:

   ```sh
   cp openwrt-ramips-mt76x8-tplink_tl-wr840n-v4-squashfs-tftp-recovery.bin /srv/tftp/tp_recovery.bin
   ```

2. Give your laptop a static IP in the router's recovery range, e.g.
   `192.168.0.66/24`, disable its Wi-Fi, and make sure no firewall
   blocks UDP 69. Connect the laptop to a LAN port by Ethernet.
3. Run the TFTP server in the foreground so you can watch requests:

   ```sh
   sudo in.tftpd --foreground --listen -s /srv/tftp
   ```

4. With the router **off**, hold the reset button and plug in the power.
   Keep holding reset until the LED starts blinking (about 6 seconds),
   then release.
5. The router fetches `tp_recovery.bin` from `192.168.0.66` and flashes
   itself. Leave it alone until it reboots into OpenWrt.
6. Set your laptop back to DHCP, then reach OpenWrt at its default
   `192.168.1.1` (or at your image's custom LAN address).

### Setup: Wi-Fi Client (STA) Router

The 840N v4 uplinks to the ISP router over Wi-Fi (`wwan`) and serves
its own LAN at `192.168.10.1`:

```sh
uci set network.lan.proto='static'
uci set network.lan.ipaddr='192.168.10.1'
uci set network.lan.netmask='255.255.255.0'

uci set network.wwan=interface
uci set network.wwan.proto='dhcp'

uci set wireless.sbc_sta=wifi-iface
uci set wireless.sbc_sta.device='radio0'
uci set wireless.sbc_sta.mode='sta'
uci set wireless.sbc_sta.network='wwan'
uci set wireless.sbc_sta.ssid='<UPSTREAM_SSID>'
uci set wireless.sbc_sta.encryption='psk2'

uci commit network
uci commit wireless
wifi reload
ifup wwan
```

Check the uplink address with `ifstatus wwan`, and reserve it in the
ISP router's DHCP settings so SSH and LuCI stay reachable.


### Main Router Duties

The 840N v4 has 8 MB of flash, so it runs a full modern OpenWrt
(25.12.5) with LuCI. Same Wi-Fi-client uplink idea, LAN at
`192.168.10.1`, plus WireGuard over IPv6 with dynamic DNS (my ISP uses
CGNAT, so IPv4 inbound isn't an option):

```sh
# tunnel LuCI over SSH from the upstream network instead of exposing it
ssh -N -L 8080:127.0.0.1:80 root@<WWAN_ADDRESS>
# then open http://127.0.0.1:8080/cgi-bin/luci/
```

Prefer wired? Plug the ISP router's LAN port into this router's
WAN/blue port, disable the Wi-Fi client
(`uci set wireless.sbc_sta.disabled='1'`), and check `ifstatus wan`.
Don't run both uplinks at once unless you enjoy route-selection surprises.

## TP-Link TL-WR841N v14

### Specs

| | |
|---|---|
| SoC | MediaTek MT7628AN |
| RAM | 32 MB |
| Flash | 4 MB |
| Wi-Fi | 2T2R, 2.4 GHz, 300 Mbps |
| Ethernet | 5x 10/100 Mbps (4 LAN + 1 WAN) |
| OpenWrt here | 19.07.9 (custom trimmed build) |
| Role here | Ethernet-only LAN + ad-blocking |
| LAN IP here | `192.168.20.1` |


### Only 4 MB of Flash: Why a Custom Build Is Needed

The stock 19.07 image for the 841N v14 left only four 64 KB JFFS2 erase
blocks (256 KB) for the writable overlay. JFFS2 refused to mount with
*"Too few erase blocks (4)"*, so the router fell back to a RAM overlay
and **lost every settings change on reboot**.

The fix is a custom build from source, trimmed so the kernel + rootfs
leave room for 8 erase blocks (512 KB):

- Source: OpenWrt **v19.07.9**, plus the community
  `19.07-wr841nv14-wr840nv6.2.patch` that adds v14 hardware support
- Removed: LuCI, `opkg`, `ppp`/`pppoe`, unneeded `wpad` packages, and
  IPv6 packages (`ip6tables`, `odhcp6c`, `odhcpd-ipv6only`)
- Added: `wpad-mini`, `libustream-mbedtls` (needed for HTTPS downloads)

### Build the Custom 841N v14 Image from Scratch

You don't need a prebuilt image. Build your own trimmed one. The
easiest reproducible way is an `ubuntu:20.04` Docker container, since
19.07-era tooling is picky about modern hosts:

```sh
# 1. Start a container and mount a build directory into it
mkdir -p ~/openwrt-build
docker run -it --rm -v ~/openwrt-build:/build -w /build ubuntu:20.04 bash

# 2. Install build dependencies inside the container
apt-get update
apt-get install -y build-essential ncurses-dev gawk git gettext \
  libssl-dev xsltproc rsync wget unzip python3 python2 file \
  libncurses5-dev zlib1g-dev flex bison autoconf automake libtool \
  pkg-config m4 gperf bzip2 subversion

# 3. Get the OpenWrt 19.07.9 source
git clone https://github.com/openwrt/openwrt --branch v19.07.9
cd openwrt

# 4. Apply the community patch that adds TL-WR841N v14 support
wget https://openwrt.org/_media/media/tplink/tl-wr841/19.07-wr841nv14-wr840nv62.zip
unzip 19.07-wr841nv14-wr840nv62.zip
git apply 19.07-wr841nv14-wr840nv6.2.patch

# 5. Fetch and link the package feeds
./scripts/feeds update -a
./scripts/feeds install -a

# 6. Select the target: ramips / mt76x8 / TP-Link TL-WR841N v14
make menuconfig
#    Target System  -> MediaTek Ralink MIPS
#    Subtarget      -> MT7628n based boards
#    Target Profile -> TP-Link TL-WR841N v14

# 7. Trim the config to free flash space (see removed/added list above)
#    In menuconfig, deselect LuCI, opkg, ppp/pppoe and IPv6 packages;
#    select wpad-mini and libustream-mbedtls. Then save and exit.

# 8. Build (FORCE_UNSAFE_CONFIGURE is needed when building as root
#    inside the container)
export FORCE_UNSAFE_CONFIGURE=1
FORCE_UNSAFE_CONFIGURE=1 make -j$(nproc)
```

The first build takes a while because it compiles the toolchain. Before
flashing, verify the size math:

```sh
ls -lh bin/targets/ramips/mt76x8/*.bin
sha256sum bin/targets/ramips/mt76x8/*.bin
```

Kernel + squashfs must stay well under the 4,063,232-byte firmware
partition, leaving room for at least 8 JFFS2 erase blocks (512 KB) of
`rootfs_data`. That spare space is the whole point of the trimmed
build. Then flash the `sysupgrade` image from LuCI/SSH, or the
`tftp-recovery` image via TFTP recovery below.

Output:

```text
bin/targets/ramips/mt76x8/openwrt-ramips-mt76x8-tplink_tl-wr841n-v14-squashfs-sysupgrade.bin
bin/targets/ramips/mt76x8/openwrt-ramips-mt76x8-tplink_tl-wr841n-v14-squashfs-tftp-recovery.bin
```

### Download the Custom Images

- [Sysupgrade image (3.4 MB)](/media/tplink/openwrt-ramips-mt76x8-tplink_tl-wr841n-v14-squashfs-sysupgrade.bin)
- [TFTP recovery image (3.9 MB)](/media/tplink/openwrt-ramips-mt76x8-tplink_tl-wr841n-v14-squashfs-tftp-recovery.bin)

SHA-256 checksums:

```text
007cc8ea077f2fe71af29b35e8d2f492cb6ff81a8cab1eecaf99d8aa9e9a1652  sysupgrade
93a626291f9d142ead4ccc0e1e1d3238f88d5b1c80560a5d65c62056fcd8a75d  tftp-recovery
```

### Verify the Overlay Persisted

```sh
cat /proc/mtd
df -h
```

You want `/dev/mtdblock4` mounted at `/overlay`. If you see
`overlayfs:/tmp/root`, changes will vanish on reboot. Don't debug
anything else until that is fixed.

### Flashing: TFTP Recovery

The TL-WR841N v14 needs recovery mode, because it had no official supported
image without the community patch (below).

1. Copy the recovery image to your TFTP server root and rename it:

   ```sh
   cp openwrt-ramips-mt76x8-tplink_tl-wr841n-v14-squashfs-tftp-recovery.bin /srv/tftp/tp_recovery.bin
   ```

2. Give your laptop a static IP in the router's recovery range, e.g.
   `192.168.0.66/24`, and make sure no firewall blocks UDP 69.
3. Run the TFTP server in the foreground so you can watch requests:

   ```sh
   sudo in.tftpd --foreground --listen -s /srv/tftp
   ```

4. With the router **off**, hold the reset button and plug in the power.
   Keep holding reset until the orange/WAN LED starts blinking (about
   6 seconds), then release.
5. The router fetches `tp_recovery.bin` from `192.168.0.66` and flashes
   itself. Leave it alone until it reboots into OpenWrt.
6. Set your laptop back to DHCP, or plug into a LAN port and reach
   OpenWrt at its default `192.168.1.1`.

### First Login

This trimmed build has **no LuCI web UI and no `opkg`**. Everything is
SSH and UCI. The old Dropbear also needs a legacy algorithm flag from a
modern OpenSSH client:

```sh
ssh -o HostKeyAlgorithms=+ssh-rsa root@192.168.20.1
scp -O -o HostKeyAlgorithms=+ssh-rsa <file> root@192.168.20.1:/tmp/
```

Set a root password first thing (`passwd`). Never leave it empty, and
never store real Wi-Fi passwords in notes or shell history.

### Setup: Wi-Fi Client (STA) Router

The single radio can be an AP *or* a client, not both at once on
different channels. Pick one role. On the 841N v14 the LAN is
Ethernet-only and the local AP is disabled:

```sh
uci set network.lan.proto='static'
uci set network.lan.ipaddr='192.168.20.1'
uci set network.lan.netmask='255.255.255.0'

uci set network.wwan=interface
uci set network.wwan.proto='dhcp'

uci set wireless.sbc_sta=wifi-iface
uci set wireless.sbc_sta.device='radio0'
uci set wireless.sbc_sta.mode='sta'
uci set wireless.sbc_sta.network='wwan'
uci set wireless.sbc_sta.ssid='<UPSTREAM_SSID>'
uci set wireless.sbc_sta.encryption='psk2'

uci set wireless.default_radio0.disabled='1'
uci set wireless.radio0.disabled='0'
uci set wireless.sbc_sta.disabled='0'

uci commit network
uci commit wireless
wifi reload
ifup wwan
```

Check the uplink the router got from your ISP router:

```sh
ifstatus wwan
ifstatus wwan | jsonfilter -e '@["ipv4-address"][0].address'
iwinfo
ip -4 addr
ip route
```

Reserve that address in the ISP router's DHCP settings so SSH stays
reachable, and allow SSH from the upstream network in the firewall:

```sh
uci set firewall.allow_ssh_from_upstream=rule
uci set firewall.allow_ssh_from_upstream.name='Allow-SSH-from-Upstream-LAN'
uci set firewall.allow_ssh_from_upstream.src='wan'
uci set firewall.allow_ssh_from_upstream.proto='tcp'
uci set firewall.allow_ssh_from_upstream.dest_port='22'
uci set firewall.allow_ssh_from_upstream.target='ACCEPT'
uci commit firewall
/etc/init.d/firewall restart
```

### Optional: Lightweight Ad-Blocking

With IPv6 and LuCI gone there is still room for something useful: a
`dnsmasq` blocklist downloaded into RAM on every `wwan` connect.

- A hotplug script (`/etc/hotplug.d/iface/95-adblock-update`) fires when
  `wwan` comes up. It must check `INTERFACE="wwan"`, not `"wan"`.
- It downloads the StevenBlack hosts list over HTTPS into
  `/tmp/adblock/hosts` (RAM, not your scarce flash), falling back to a
  small built-in list if the download fails, then restarts `dnsmasq`.
- That pulled ~86,000 domains for me. It only blocks IPv4 answers;
  dual-stack clients can still get real IPv6 answers. Closing that gap
  is one setting: `uci set dhcp.@dnsmasq[0].filter_aaaa='1'`.

Check it with:

```sh
ls -la /tmp/adblock/
wc -l /tmp/adblock/hosts
uci show dhcp.@dnsmasq[0].addnhosts
logread | tail -50
```

## Troubleshooting

- **Settings lost on reboot:** overlay didn't mount. Check `cat /proc/mtd`
  and `df -h`; on the 841N v14 the fix is the trimmed build above.
- **Router won't boot after flashing:** wrong hardware version image.
  Recover with TFTP (`tp_recovery.bin`, laptop at `192.168.0.66`,
  hold reset while powering on).
- **SSH handshake errors on newer laptops:** old Dropbear needs
  `-o HostKeyAlgorithms=+ssh-rsa`; `scp` also needs `-O`.
- **`wwan` never connects:** `logread | grep -Ei 'wpa|wwan|dhcp'`,
  confirm SSID/password, and remember AP and client share one radio.
- **No internet from LAN clients:** `ip route` on the router, firewall
  zone for `wwan` should be `wan`, and confirm NAT/masquerading is on.

## Health-Check Cheat Sheet

```sh
ubus call system board        # model + firmware version
ifstatus wwan                 # uplink address and state
cat /proc/mtd                 # flash partitions
df -h                         # overlay must be real flash, not tmpfs
ip -4 addr; ip route
logread | tail -50
```

## Recap

1. Verify the exact hardware version on the label. Everything depends on it.
2. Flash by Ethernet: stock web UI when supported, TFTP recovery otherwise.
3. On the 4 MB-flash 841N v14, use a trimmed custom build or config won't persist.
4. Set a root password, then configure the `wwan` Wi-Fi client and LAN with UCI.
5. Verify `/overlay` on the 841N v14, reserve the uplink IP, and keep SSH management on the LAN.

Total time: about half an hour, most of it watching the progress bar and
double-checking which hardware version you actually own.

## Suggestions: What to Try Next

Once both routers boot OpenWrt and stay up after a reboot, here are
things worth doing next:

- **Back up your config** so a bad change is never fatal:
  `sysupgrade -b /tmp/backup.tar.gz`, then copy it to your laptop with
  `scp`. Restore with `sysupgrade -r /tmp/backup.tar.gz`.
- **Reserve the uplink IP** in your ISP router's DHCP settings, so the
  `wwan` address (and your SSH/LuCI access) stays stable.
- **Change the root password** if you have not already, and never store
  Wi-Fi passwords in plaintext notes or shell history.
- **On the 840N v4:** set up WireGuard over IPv6 with dynamic DNS for
  remote access, and reach LuCI through an SSH tunnel instead of
  exposing it on the upstream network.
- **On the 841N v14:** turn on `filter_aaaa` to close the IPv6 DNS gap
  in ad-blocking, and add a weekly cron job to refresh the blocklist
  instead of only on `wwan` reconnect.
- **Try the wired WAN** on either router: ISP LAN port into the blue
  WAN port, disable the Wi-Fi client, and compare reliability. Do not
  run both uplinks at once.
- **Experiment safely:** LED and button scripts, cron jobs, a second
  SSID, or splitting IoT devices onto their own subnet are all good
  first projects. Keep the Ethernet management path open while you
  change network settings, so a mistake never locks you out.
- **Read the logs when something breaks:** `logread` explains most
  failures (Wi-Fi auth, DHCP, hotplug scripts) in plain language.
