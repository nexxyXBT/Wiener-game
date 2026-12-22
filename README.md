# $WIENER DOGE RUNNER (v8.4 — Skin Shop, Movement Animations & Dog-Whine Bonk)

Fullscreen Telegram Mini App endless runner hosted on **Vercel** with **Supabase** global leaderboards, a 6-skin Wiener Doge wardrobe with live animated Shop previews, and cartoon bonk + "awhu awhu awhu" puppy whine audio.

## What's New in v8.4
- **Bonk + Dog Whine SFX (`playBonkWhine`):** Web Audio crash impact followed by 3 cascading formant-filtered puppy whimpers ("awhu, awhu, awhu") that respect the mute toggle.
- **Skin Shop & Live Preview Stage:** New **Shop** tile in the 5-button 2D arcade dock (`Ranks`, `Shop`, `Play`, `Profile`, `Share`). Tap any of the 6 skins (**Classic**, **Hotdog** 150, **Cyber** 200, **Astro** 250, **Ninja** 300, **Royal King** 350) to watch it gallop live and test its jump pose before buying or equipping.
- **15 Aligned Skin Animation Sprites (`public/assets/skins/<id>/`):** Every custom skin ships with its own aligned extended stride (`run_1.png`), gathered coil stride (`run_2.png`), and leaping pose (`jump.png`), plus costume-preserving belly-slides and animated dizzy stars on crash.
- **Hotdog Wallet Persistence:** Hotdogs collected during runs accumulate into your spendable wallet without lowering your lifetime leaderboard count.

## Quick Local Test
```bash
unzip wiener-doge-runner-v8.4.zip -d ~
cd ~/wiener-doge-runner-v8.4
python3 -m http.server 3000 --directory public
```
Open `http://127.0.0.1:3000` in your browser.

- Removed the **Inspect or swap sprites** button and dev modal from **Runner Profile**.
- Added looping background music (`public/assets/bgm.mp3`) synced to the mute toggle and tab visibility.
- Increased every purchasable skin price by +100 hotdogs (`150` / `200` / `250` / `300` / `350`).
- Lowered background music volume (`0.28` -> `0.10`) so jump, hotdog, and bonk/whine SFX stand out clearly.
# Wiener-game
