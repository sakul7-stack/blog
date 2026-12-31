---
title: "Radiosonde Hunting: Track the weatherr Balloon"
summary: A balloon goes up from Kirtipur every day at 5:45 AM. Track it with a RTL SDR and a homemade antenna and hunt it.
---

Every day at **5:45 AM** (00:00 UTC), a weather balloon launches from
Kirtipur, carrying a radiosonde that transmits position and weather
data by radio. The balloon bursts at altitude. The sonde parachutes
down somewhere in the hills.

With a USB RTL SDR dongle and a few pieces of wire, you can receive it, track it live, and go looking for it. 

![Weather balloon with radiosonde payload](/media/sonde/radiosonde.jpg)

## Radiosondes in Nepal

Nepal first flew radiosondes in 1978, but the Kirtipur station closed
the same year. Regular flights returned decades later, run by the
Department of Hydrology and Meteorology (DHM) at Tribhuvan
University. That system, by GRAW of Germany, used 402.1 MHz.

Models and frequencies can change. Treat 402.1 MHz as a starting
point, and confirm on your own waterfall.

## The iMet-54

| Item | Value |
|---|---|
| Frequency | 400.15 to 406 MHz |
| Power | 150 mW |
| Modulation | GFSK, 480 bit/s |
| Weight | 80 g |
| Size | 235 × 70 × 30 mm |
| Battery | Lithium, 180+ minutes |

It measures temperature and humidity, and uses GPS for position and
wind. `radiosonde_auto_rx` supports it as `IMET5`, e.g.
`IMET5-55095407`.

150 mW is tiny. It reaches far while the balloon is high, because
nothing blocks the path. In a valley, you only hear it up close.

## What You Need

- RTL-SDR dongle (Blog V3 or V4 recommended)
- computer or Raspberry Pi
- Quarter-wave antenna (below)
- Short coax (cheap thin cable loses much signal at 400 MHz)
- For the hunt: phone with GPS/offline maps, power bank, handheld Yagi

## Quarter-Wave Antenna

A quarter-wave element is about:

```text
length = 74,948 / frequency (MHz) x 0.95
```

0.95 accounts for wire thickness. At 402.1 MHz: 177 mm vertical,
186 mm radials. One antenna cut for 402–403 MHz covers the band.

**Parts:** SO-239/SMA chassis socket, ~1 m stiff copper/brass wire
(1.5–2 mm), coax, soldering iron, cutter, ruler, PVC mast.

**Build:**

1. Cut one wire ~185 mm, four radials ~195 mm. Extra length is for soldering and trimming.
2. Solder the single wire to the centre pin. That is the vertical element.
3. Attach one radial to each of the four socket holes (the shield).
4. Bend radials down 45°. Impedance lands near 50 ohms.
5. Trim: vertical to 177 mm from the socket, radials to ~186 mm.
6. Multimeter check: centre pin must not connect to the radials.
7. Seal joints against rain. Mount element straight up.

<div class="row">

![Homemade quarter-wave ground plane antenna](/media/sonde/quarter-wave-antenna.jpg)
**Homemade quarter-wave antenna**

![Quarter-wave antenna diagram](/media/sonde/quarter-wave-antenna-diagram.jpg)
**Radials bent down 45 degrees**

</div>

**Tune & place:** with a NanoVNA, aim for SWR under 1.5. Start long,
trim 1–2 mm at a time. Roof placement, clear of metal, water tanks,
and walls. A weak spot straight overhead is normal.

## Receiver Setup

```sh
git clone https://github.com/projecthorus/radiosonde_auto_rx.git
cd radiosonde_auto_rx/auto_rx
./build.sh
cp station.cfg.example station.cfg
```

In `station.cfg`, set your location and range:

```ini
station_lat = 27.68
station_lon = 85.28
min_freq = 400.05
max_freq = 406.0
```

Use your own coordinates. Run `python3 auto_rx.py`, open
`http://localhost:5000`. Start by 5:30 AM to catch the launch.

## Share Data: Nepal Tracker

[sonde.kushal-kc.com.np](https://sonde.kushal-kc.com.np/) tracks
radiosondes live: map, telemetry, predicted path, burst calculator,
history, 3D view, KML, Skew-T diagrams, chase mode, recovery reports,
API. Source (MIT): [github.com/sakul7-stack/sonde](https://github.com/sakul7-stack/sonde).

![Nepal sonde tracker live map](/media/sonde/sondekushal.png)

To feed it your station:

1. Register on the dashboard. Copy your API key.
2. `pip install python-socketio requests`
3. Download `forwarder.py`. Set `API_KEY` and `SONDE_SOURCE_URL` (e.g. `http://localhost:5000`).
4. Run `python3 forwarder.py` while auto_rx runs.

Keep the key private. More receivers in different valleys means
better coverage near landing.

Skew-T for one flight, no key needed:
https://sonde.kushal-kc.com.np/data/skewt/?sonde_id=IMET5-55093438

## Predict the Landing

Use the [predictor](https://sonde.kushal-kc.com.np/predict/) the
evening before:

1. Launch site: Kirtipur (**Set from Map**).
2. Date + 00:00 UTC (= 5:45 AM same date, Nepal).
3. Standard ascent/descent profile.
4. Starting guess: 5 m/s up, 5 m/s down, 30,000 m burst. Replace with recent flights.
5. **Run Prediction.** Check landing point and range.

Re-run after launch with fresh data. Winter westerlies usually carry
balloons far east. Monsoon paths differ. 

## The Hunt

1. **Watch:** burst height and descent.
2. **Last packet:** best clue. Still 1 km up? It drifted further.
3. **Terrain:** 2 km on the map may mean across a river or valley.
4. **Go to high ground** near the estimate with receiver and antenna.
5. **Direction-find:** same frequency, slow turns with a Yagi, follow the strongest signal. Close in, lower gain.
6. **Search on foot:** parachute, string, small box, especially in trees.

## Safety

Never touch a sonde near electric wires, ask before entering fields,
homes, or forest, and skip cliffs or risky trees for an 80 g box and if you recover one, report it to DHM.

![DHM return sticker](/media/sonde/return-sticker.png)

## Troubleshooting

| Problem | Check |
|---|---|
| No signal | Late/cancelled launch? Scan 400–406 MHz. |
| Signal, no decode | Antenna position, gain, frequency correction. Update auto_rx. |
| Lost early | Mountains block path. Raise the antenna. |
| Forwarder silent | auto_rx URL, API key, sonde actually decoding. |

## Join In

Build the antenna. Receive one morning flight. Share the
data. Your rooftop may hear the part nobody else does.

Happy hunting!
