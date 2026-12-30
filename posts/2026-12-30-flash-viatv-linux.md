---
title: Flashing Linux on a ViaTV Box (S905X)
summary: Turn an old ViaTV OTT 905X Android box into a small Debian server, no internal flashing needed, it just boots Linux from USB or microSD.
---

# Flashing Linux on a ViaTV Box (S905X)

Old Android TV boxes are cheap little computers sitting in a drawer. This one
is a **ViaTV OTT 905X**, and it runs Debian just fine from a USB stick or a
microSD card, Android stays untouched on the internal storage.

![ViaTV box, front](/media/viatv/viatv_box_front.jpg)

![ViaTV box, label: model VIATV OTT 905X, DC 5V 2A](/media/viatv/viatv_box_back.jpg)

## Specs

| | |
|---|---|
| SoC | Amlogic S905X (Meson GXL), 4× Cortex-A53 @ 1.51 GHz |
| RAM | 1 GB |
| GPU | Amlogic Meson GXL Mali (integrated) |
| Power | DC 5V ⎓ 2A, max 6W |
| Ports | 2× USB, microSD slot, HDMI, Ethernet, AV port |
| Running here | Debian 13 (trixie), aarch64, kernel 6.18 |

![fastfetch: Debian 13 trixie, S905X (4) @ 1.51 GHz, kernel 6.18.49-meson64](/media/viatv/viatv_fastfetch.png)

This is a *server*, not a desktop, 1 GB of RAM is plenty for things like
Pi-hole, a VPN, a small web service, or a file server, but don't expect a
snappy desktop environment.

## The image to use

Use the images from
[**devmfc/debian-on-amlogic**](https://github.com/devmfc/debian-on-amlogic):
minimal Debian/Ubuntu images for Amlogic TV boxes with a mainline LTS kernel.
The S905X (Meson GXL) is supported via the generic device tree, so this box
boots without any bootloader hacking.

## Flash it

You need a USB flash drive or a microSD card (USB is more reliable), and a
tool like [BalenaEtcher](https://etcher.balena.io/), Win32DiskImager, or `dd`
on Linux.

1. Download the Debian image for your box from the repo above.
2. Burn it to the USB stick / microSD card.
3. Open **`boot.config`** on the first (FAT) partition of the card with a
   text editor.
4. Uncomment the `box=` line for the S905X / generic GXL box, and save.

That's the whole "install". There is nothing to flash inside the box.

## Boot into Linux

1. With the box **off**, plug the USB stick into USB 1 or USB 2, or put the
   microSD card in the slot.
2. Find the reset hole. On this box it sits **between USB 1 and USB 2**.
   Push it with a toothpick or cotton tip and keep it pressed.
3. **Press and hold the button, then plug in the power** (the box has no
   power switch, so powering on = plugging in).
4. Keep holding for about 7 seconds. Longer doesn't hurt.
5. When you see Linux booting on the screen, **release the button**.

![Login prompt on the TV](/media/viatv/viatv_login.png)

> Every boot into Linux needs this button trick, the image doesn't modify
> the Android bootloader, which is also why it's almost impossible to brick
> the box. Unplug the stick/card and it boots Android again, as before.

### If it just boots Android again

- Try the other USB port, then the microSD slot.
- Hold the button a bit longer.
- Check you actually uncommented the right `box=` line in `boot.config` and
  saved the file.
- Use a different USB stick, some sticks simply don't boot on these boxes.

## Log in

- User: `root`
- Password: `tvbox`

**Change that password straight away:** `passwd`

The first boot takes a little longer to offer SSH, because the system
regenerates its encryption keys. After that you can log in from your PC:

```
ssh root@<box-ip>
```

![SSH login from a PC, followed by fastfetch](/media/viatv/viatv_ssh.png)

## The one annoying part: built-in networking

Do not waste time on the built-in Wi-Fi. The SV6256P (SSV6X5X) chip in this
box has flaky driver support on modern kernels. A ported driver for kernel
6.x+ does exist here:
[**sakul7-stack/armbian_sv6256p**](https://github.com/sakul7-stack/armbian_sv6256p).

Skip it. Buy a **USB-to-Ethernet adapter** or a **USB Wi-Fi dongle** with a
chipset mainline Linux supports well, plug it in, and networking just works.
No driver hunting, no DKMS, no recompiling after kernel updates.

The box has two USB ports. Use one for the boot stick and one for the
adapter. Or boot from microSD and keep both USB ports free.

## Inside the box

For reference, here is the board I have, Amlogic S905X SoC, a small amount
of RAM, and that SSV6X5X Wi-Fi chip:

![PCB, front side](/media/viatv/viatv_pcb_front.jpg)

![PCB, back side](/media/viatv/viatv_pcb_backside.jpg)

## Recap

1. Burn the image to USB/microSD, uncomment the S905X line in `boot.config`.
2. Plug it in, hold the reset hole (between USB 1 and USB 2), plug in power, wait ~7 seconds,
   release when Linux boots.
3. Log in as `root` / `tvbox`, change the password, SSH in.
4. Use a USB network adapter if the built-in Wi-Fi gives you trouble.

Total time: about ten minutes, most of it watching the image copy. Not bad
for a box that was headed for the drawer.
