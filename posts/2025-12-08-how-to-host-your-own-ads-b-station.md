---
title: "How to Host Your Own ADS-B Station"
summary: Build a Raspberry Pi ADS-B station to receiver planes
---

My first aircraft came in through a few pieces of wire, an RTL-SDR dongle and a Raspberry Pi. It reached about 20 km inside the Kathmandu Valley. With a proper antenna, I get about 300 km. 

## What ADS-B Is

Most airliners broadcast their position, altitude, speed and identity on 1090 MHz. This is called ADS-B. Anyone with a small receiver can decode these messages and draw the aircraft on a live map. 

## What You Need

- A Raspberry Pi, a good power supply 
- An RTL-SDR USB dongle, or a dedicated ADS-B stick 
- A 1090 MHz antenna, bought or homemade.
- Low-loss coax with connectors that match your antenna and stick.


## Build a Quarter-Wave Antenna

At 1090 MHz, one wavelength is about 27.5 cm, so a quarter wave is about 6.9 cm. Mine was a four-legged ground plane.

**Parts:** one chassis connector (SO-239, N or SMA), about 40 cm of stiff copper wire (1.5–2.5 mm thick) and a soldering iron.

1. Cut five pieces of wire, a little longer than needed.
2. Solder one piece upright into the centre pin. Trim it so 68 mm stands above the connector.
3. Solder or bolt the other four to the corners or body of the connector. These are the radials, each about 70 mm long.
4. Bend the radials down about 45°.
5. Check that the centre element does not touch the radials or the connector body.
6. Seal the joints against rain, and keep water out of the coax connector.

A couple of millimetres matter at this frequency, so measure carefully.

<div class="row">

[![Homemade quarter-wave ground plane antenna](/media/adsb/quarter-wave-antenna.jpg)](/media/adsb/quarter-wave-antenna.jpg)
**My homemade quarter-wave antenna**

[![Quarter-wave antenna diagram](/media/adsb/quarter-wave-antenna-diagram.jpg)](/media/adsb/quarter-wave-antenna-diagram.jpg)
**Radials bent down about 45 degrees**

</div>

## Set Up the Raspberry Pi

Use Raspberry Pi Imager to write Raspberry Pi OS Lite to the card. In the Imager settings, set a username, password and Wi-Fi, and turn on SSH. Boot the Pi, then connect from your computer:

```sh
ssh yourname@raspberrypi.local
sudo apt update && sudo apt full-upgrade -y
```

Plug in the dongle and antenna.

## Install the Decoder and Local Map

The decoder turns radio signals into aircraft data. I suggest `readsb` with the `tar1090` map, using wiedehopf's install script: [Automatic installation for readsb](https://github.com/wiedehopf/adsb-scripts/wiki/Automatic-installation-for-readsb).

```sh
sudo bash -c "$(wget -O - https://github.com/wiedehopf/adsb-scripts/raw/master/readsb-install.sh)"
sudo readsb-set-location YOUR_LATITUDE YOUR_LONGITUDE
sudo readsb-gain auto
sudo reboot
```

Replace `YOUR_LATITUDE` and `YOUR_LONGITUDE` with your own coordinates.

## View It at Home

Find the Pi's address with `hostname -I`. 

```text
http://PI-IP-ADDRESS/tar1090
```

That's is your own flight trackerm your home. It helps to reserve a fixed IP for the Pi in your router. 

## Host It the Easy Way: ADSB.im Feeder Image

Instead of installing separate feeder programs, use the ADSB.im Feeder Image. It is a ready-made image that sets up the decoder, the local map, and sharing to many aggregators.

**Install:**

1. Start with a supported single board computer, an SDR dongle and a 1090 MHz antenna.
2. Download the matching image from [adsb.im](https://adsb.im/) and write it to an SD card.
3. Boot the SBC and wait a few minutes (15–20 minutes on some models).
4. Open `http://adsb-feeder.local` in your browser — or `http://my.adsb.im` if your network has no mDNS, which redirects to your new feeder. If you are using Wi-Fi you did not set while writing the card, connect to the `adsb.im-feeder` hotspot first to enter your Wi-Fi credentials.

**First setup, in the web UI:**

- Give your feeder station a name.
- Enter the antenna's physical location (latitude, longitude, elevation).
- Enter your time zone.
- Select the initial aggregators you want to send data to.
- Click **Setup**. Unless you need multiple SDRs or manual aggregator selection, that is all it takes to get started. The web UI then redirects you to the feeder home page, where you can manage the station.

Once it is running, your station can feed aggregators such as Plane Finder, AirNav Radar, FlightAware, FlightRadar24, ADS-B Exchange, adsb.lol, airplanes.live and more, all from the same Pi and antenna. Keep any sharing keys the aggregators give you private, and claim your station on each aggregator's website as required. For a full walkthrough, see the [ADSB.im HowTo](https://adsb.im/howto) and the project's [Feeder Image GitHub project](https://github.com/dirkhh/adsb-feeder-image).

<div class="row">

[![Antenna feeding my AirNav station](/media/adsb/airnav_antenna.jpg)](/media/adsb/airnav_antenna.jpg)
**The antenna on the roof**

[![AirNav Radar station view](/media/adsb/airnav_screenshot.jpg)](/media/adsb/airnav_screenshot.jpg)
**My AirNav Radar station**

</div>


<div class="center">

[![Plane Finder antenna](/media/adsb/plane-finder-antenna.jpg)](/media/adsb/plane-finder-antenna.jpg)

</div>

##  Range Improvement

At 1090 MHz, signals travel almost in straight lines, so what the antenna can see decides what you receive.

- **Height first.** My antenna is on a 6-foot mast on top of a four-storey building.
- **Clear view.** Hills, walls and water tanks block signals. In a valley like ours, distant low-flying aircraft are the hardest to catch.
- **Short, good cable.** I use a 10 m run. Thin cable such as RG58 can lose around 6 dB over that length. LMR400 or similar loses far less.




Keep the mast well away from power lines. Fix it firmly for windy days, ground it, and unplug or protect the equipment during thunderstorms. Never work on the roof in rain or lightning.

## Troubleshooting

| Problem | Check |
|---|---|
| No aircraft | Antenna connection, then `sudo journalctl -u readsb` for the decoder log. |
| Dongle busy | Only one program can open it. Let readsb use it and connect the feeders over the network. |
| Short range | Antenna position, cable and connectors|
| Random reboots | Try a better power supply. |

## See My Station

- My own live aircraft tracker: [plane.kushal-kc.com.np](https://plane.kushal-kc.com.np/)
- My coverage on Plane Finder: [planefinder.net/coverage/receiver/235188](https://planefinder.net/coverage/receiver/235188)
- My AirNav Radar station, **PGANRB501946**: [airnavradar.com/stations/PGANRB501946](https://www.airnavradar.com/stations/PGANRB501946)

