# Ash & Penance

A 2D gothic dark-fantasy pixel-art Souls-like action-platformer inspired by *Blasphemous* and *Dark Souls*.

## Features
- **Tactical Gothic Combat**: 3-hit light sword combo, upward air-slash (`W + J`), plunging down-strike (`S + J` midair), shield-shattering Heavy Guard-Break Thrust (`L`), timed Parry & Riposte (`K → J`), Shadow Dash (`Shift`) with invulnerability frames, Blood Prayer piercing sanguine wave (`F`), and Bile Flask healing (`Q`).
- **Interconnected Cathedral World**: 6 handcrafted vertical & horizontal chambers (*Courtyard of Silent Ash*, *Sunken Ossuary*, *Cloister of the Iron Bell*, *Bridge of Fallen Relics*, *Vestibule of Tears*, and *Nave of the Weeping Archdeacon*) with a permanent lever-operated portcullis shortcut, 2 Prie-Dieu Shrines (rest, Blade Tempering, Vitality Upgrades, fast travel), 3 equippable Relics, lore plaques, and Guilt Effigy corpse-run recovery.
- **Enemy Archetypes & Two-Phase Boss Encounter**: Distinct articulated pixel-art enemies (Censer Flagellants, Shielded Inquisitors, Bell Wraiths, Wheel Penitents) culminating in a colossal two-phase duel against **Malakor, the Weeping Archdeacon**.
- **In-Game Combat Guide & Interactive World Map**: Automatic Combat Codex on first launch (reopen anytime with `H`) and interactive Cathedral Map (`Tab`).

## Controls
| Action | Keys |
| --- | --- |
| Move | `A` / `D` or `←` / `→` |
| Jump | `Space` |
| Light 3-Hit Combo / Air Arts | `J` (`W + J` Up-Slash, `S + J` midair Plunge) |
| Heavy Guard-Break Thrust | `L` |
| Timed Parry (follow with `J` for Riposte) | `K` |
| Shadow Dash | `Shift` |
| Blood Prayer (Sanguine Wave) | `F` or `U` |
| Bile Flask Heal | `Q` |
| Interact (Shrines / Levers / Lore / Relics) | `E` |
| World Map | `Tab` |
| Combat Guide | `H` |
| Mute Audio / Pause | `M` / `P` or `Esc` |

## Development

```bash
npm install
npm run dev
```

### Build & Tests

```bash
npm run build
npm run lint
npx tsx --test src/game/combat.test.ts src/game/world.test.ts
```
