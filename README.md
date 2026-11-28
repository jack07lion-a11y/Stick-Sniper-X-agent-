# Stick Sniper X Agent

A mission-based stick-figure sniper game in the spirit of *Lone Wolf*, set in Tajikistan (Dushanbe bazaar, Rudaki Avenue, Varzob gorge). All in-game text is in Tajik (Cyrillic).

Runs in any modern browser (desktop and phone), no build step.

## Run

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Controls

| Action | Desktop | Touch |
|---|---|---|
| Aim (the scope follows your drag) | drag / WASD / arrows | drag |
| Zoom | wheel, Q / E, + / - | ＋ / － |
| Hold breath | Shift | wave button |
| Fire | Space / F | ◎ |
| Reload | R | ⟳ |
| Pause | Esc | ☰ |

## Mechanics

- Scope with rangefinder, zoom, sway, breath hold and bolt-action recoil.
- The bullet takes time to arrive (flight time grows with range); wind drifts it sideways, distance drops it. Sound is synthesized as two parts (muzzle blast + supersonic crack) with echoes; 4 selectable rifles: .308 bolt-action, .50 cal, semi-auto, integrally suppressed (each with its own sound, recoil and rate of fire).
- **Hit anatomy** (every person has a real skeleton, so hits depend on the pose at the moment of impact):
  - head / heart: instant death; neck / chest: collapses and dies within seconds
  - belly: doubles over, writhes and screams, bleeds out slowly (finish with a second shot)
  - groin: 50% dies from shock, 50% writhes in pain
  - thigh: collapses and writhes; shin / foot: limps; upper arm / forearm: arm hangs, the person flees or raises the alarm
  - armoured guards absorb the first torso hit
- Screams of the wounded alert guards even with a suppressor. Guards who witness a hit or hear a shot raise the alarm; at 100% detection the mission fails. Civilians flee; an escaped target also fails the mission.
- Cars, vans, stalls, crates and walls block bullets.
- 5 missions (day / dusk / night), 1-3 star ratings, money and upgrades. Progress is saved in `localStorage`.

## Sounds

The shot and reload are real recordings (denoised and loudness-matched: shot -16 LUFS, reload -23 LUFS; originals processed with ffmpeg). The classic rifle plays the recording as is; the .50 cal plays it pitched down with a synthesized rumble; the semi-auto plays it pitched up and shortened; a suppressor add-on low-passes it. The built-in suppressed rifle stays synthesized. The reload sound is time-scaled to the reload duration.

## Layout

```
index.html  style.css
src/config.js    missions, upgrades, Tajik UI text
src/people.js    skeletons, walking, anatomy hit zones, wounds, death animations
src/scenery.js   Tajik scenery: mountains, Dushanbe landmarks, bazaar, cars, stalls
src/world.js     world, hit detection, alarm logic
src/game.js      scope, input, bullets, rules, rendering, HUD
src/audio.js     sound: recorded shot/reload samples + synthesized variants
src/samples.js   the recorded sounds as base64 (sources in assets/)
src/main.js      menus and save data
```
