# Stick Sniper X Agent

A mission-based stick-figure sniper game in the spirit of *Lone Wolf*: look through the scope, read the range and the wind, hold your breath and take the one clean shot, without raising the alarm.

Runs in any modern browser (desktop and phone), no build step.

## Run

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Controls

| Action | Desktop | Touch |
|---|---|---|
| Aim | drag / WASD / arrows | drag |
| Zoom | wheel, Q / E, + / - | ＋ / － |
| Hold breath | Shift | wave button |
| Fire | Space / F | ◎ |
| Reload | R | ⟳ |
| Pause | Esc | ☰ |

## Mechanics

- Scope with rangefinder, zoom, sway, breath hold and bolt-action recoil.
- Wind drifts the bullet sideways, distance drops it.
- Headshots kill instantly; armoured guards need two body hits; cars, vans, crates and walls block bullets.
- **Detection:** guards who witness a kill or hear an unsuppressed shot raise the alarm; at 100% the mission fails. Civilians flee; an escaped target also fails the mission.
- 5 missions (day / dusk / night), 1-3 star ratings, money and upgrades (zoom, steady breath, magazine, reload, suppressor). Progress is saved in `localStorage`.

## Layout

```
index.html  style.css
src/config.js   missions, upgrades, constants
src/world.js    scenery, people, AI, cover, hit detection
src/game.js     scope, input, rules, rendering, HUD
src/audio.js    synthesized sound effects
src/main.js     menus and save data
```
