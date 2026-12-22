# ❄ Cozy Snow

**A cozy snowy-cabin theme for Claude Code.** A little log cabin sits at the edge of a pine wood. Its window glows warm, the trees are strung with twinkling Christmas lights, and the snow keeps falling while you work.

<p align="center">
  <img src="assets/desktop-dark.png" alt="The Claude desktop app with Cozy Snow in dark mode: a moonlit snowy night with pines in Christmas lights and a lit cabin behind the chat" width="100%">
</p>
<p align="center">
  <img src="assets/desktop-light.png" alt="The same chat in light mode: an overcast snowy morning behind a frosted reply card" width="100%">
</p>
<p align="center"><sub>The Claude desktop app with Cozy Snow. Dark mode: a moonlit night. Light mode: an overcast snowy morning.</sub></p>

## What you get

**In the Claude desktop app**

<p align="center">
  <img src="assets/scene-dark.svg" alt="The full scene at night: snow falling on a log cabin with a lit window, pines strung with Christmas lights and a snowman" width="49%">
  <img src="assets/scene-light.svg" alt="The full scene by day, under an overcast sky" width="49%">
</p>
<p align="center"><sub>The whole scene behind the chat, uncovered.</sub></p>

- 🏔 **A live snowy scene** behind the conversation, drawn in a light pixel-art style: stepped mountains, a pine wood, a snowman in a red scarf, smoke rising from the chimney.
- ❄ **Heavy, gentle snowfall.** Every flake is a small pixel snowflake, all the same size, falling in three layers at different speeds.
- 🎄 **Christmas lights** in red, gold, green and blue on the pines and along the cabin's eaves. They twinkle slowly and never flash. Gold stars sit on top of the tallest trees.
- 🦌 **Passers-by, now and then.** A deer and her fawn walk past the wood every few minutes, and Santa flies over with his sleigh about every five. With the sound on, a faint, far-off "ho ho ho" comes at random.
- 🎨 **Frost-and-ember colors.** Frosty blue-gray surfaces, a warm hearth-orange accent, cranberry for errors, pine green for success and honey for warnings. Both light and dark mode are covered.
- 💬 **Cozy messages.** Your messages sit in a warm cocoa-cream bubble with fresh snow on top. Claude's replies sit on a frosted card, in a serif font.
- 🔥 **Optional sound.** Press the speaker icon in the session's title bar for soft wind, a crackling fire and a wind chime now and then. Short sounds play too: a sleigh-bell-like chime when Claude finishes, a soft knock when you send, a tiny crackle on each tool call. Click the empty snowy scene to play a bell note.
- ☃ **Snow on the message box.** It piles up on the top edge. Move the pointer through it to roll a snowball, which stays where you leave it. Click to throw it, push it off either side of the box, or keep rolling until it gets too big and falls apart. Every few minutes a short storm scatters the snow.
- ☕ **A cocoa mug for your usage limit.** It empties as the 5-hour limit is used, with a small level beside the model name. Point at the mug, or press the level, to see how much is left and when it refills, in English or Turkish. The language is picked for you, and the theme's **Cocoa mug language** option changes it.

**In the terminal**

<p align="center">
  <img src="assets/terminal.png" alt="Claude Code in Windows Terminal: three rows of snowflakes drifting down just above the prompt" width="100%">
</p>

- 🌨 **A snow band** just above the prompt: three rows of flakes (`·` `*` `❄`) drifting down slowly. It runs on the terminal's own frame clock, so it doesn't slow the session down. It pauses when the window is unfocused or when reduced motion is on, where your Claude Code reports those.
- Press **Ctrl+X Ctrl+A** or the `[-]` beside the band to collapse it.

Motion stays calm and slow throughout. If you've asked for reduced motion, the desktop scene is drawn still.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install cozy-snow --marketplace Emir-pek/cozy-snow
```

Answer `y` to add the marketplace, then press Enter to pick the user scope. The theme is active straight away, and in every session you start after that.

From a shell:

```
claude plugin install cozy-snow --marketplace Emir-pek/cozy-snow
```

**In the Claude desktop app**, where `/plugin` doesn't run: click **+** next to the prompt box, choose **Plugins**, then **Add marketplace** with `Emir-pek/cozy-snow`, then **Add plugin**. A theme installed from a terminal at the user scope also shows in the desktop app's local sessions.

You need a recent Claude Code that supports plugin hooks modules (mods). The full look (scene, message styles and sound) shows in the Claude desktop app. The terminal gets the snow band.

## Uninstall

Run `/plugin`, pick **cozy-snow** and uninstall it. The app's own look comes back in new sessions.

## How it's built

Cozy Snow is a Claude Code mod: a hooks module with no dependencies.

| File | What it does |
| --- | --- |
| `hooks/register.tsx` | Sets the colors, message styles and sound with `$.theme.set`, and draws the snowy scene as an animated SVG for the `Backdrop`. It also places the terminal band above the prompt. |
| `hooks/snow-band.tsx` | The terminal snow band: a small surface module with its own frame timer. |
| `hooks/snow-drift.tsx`, `hooks/snow-pile.ts` | The snow on the message box: the drawing and pointer, and the physics of the pile, the balls and the storm. |
| `hooks/mug.tsx`, `hooks/mug-art.ts`, `hooks/limit.ts` | The cocoa mug: the drawing, its pixels, and the limit's figures and texts. |
| `hooks/make-colors.js` | The helper that turns a few anchor colors into a full palette for the desktop app. |
| `assets/` | Screenshots and still previews of the scene for this README. |

Want to tweak it? Snow density is `flakes(rand, 130)` and its two neighbors in `buildScene()`. The terminal band's density is `countFor()` in `snow-band.tsx`. Colors are in the `makeColors({ ... })` call at the top of `register.tsx`.

## Türkçe

**Claude Code için sıcacık, karlı bir kulübe teması.** Çam ormanının kıyısında, penceresinden sıcak bir ışık sızan küçük bir kulübe. Ağaçlarda yanıp sönen yılbaşı ışıkları var ve sen çalışırken kar yağmaya devam ediyor.

- **Masaüstü uygulamasında:** Sohbetin arkasında hafif piksel tarzında, hareketli bir karlı sahne var. Kar taneleri piksel kar tanesi şeklinde ve hepsi aynı boyutta. Ağaçlarda ve saçakta yavaşça yanıp sönen ışıklar var. Kırağı mavisi ve közün turuncusuyla renklendirilmiş bir tema, karlı mesaj balonları ve isteğe bağlı sesler (rüzgâr, çıtırdayan şömine) de var.
- **Arada bir geçenler:** Birkaç dakikada bir bir geyikle yavrusu ormanın önünden yürüyor, yaklaşık beş dakikada bir de Noel Baba kızağıyla gökyüzünden geçiyor. Ses açıksa ara sıra uzaktan hafif bir "ho ho ho" duyuluyor.
- **Mesaj kutusunda kar:** Kutunun üstünde kar birikiyor. Fareyi içinde gezdirince kar topu oluyor, bıraktığın yerde kalıyor. Tıklayınca fırlıyor, yanlardan aşağı itilebiliyor, aşırı büyürse dağılıp yığın oluyor. Birkaç dakikada bir kısa bir fırtına karı dağıtıyor.
- **Kakao kupası:** 5 saatlik kullanım limitin azaldıkça boşalıyor. Üstüne gelince ne kadar kaldığını ve ne zaman yenileneceğini Türkçe ya da İngilizce gösteriyor. Dil kendiliğinden seçiliyor, temanın **Cocoa mug language** ayarından değiştirebilirsin.
- **Terminalde** (yukarıdaki ekran görüntüsündeki gibi): Yazı kutusunun üstünde, 3 satırlık bir şeritte yavaşça kar yağıyor. **Ctrl+X Ctrl+A** ile gizleyebilirsin.

Kurmak için bir Claude Code terminal oturumunda şunu yaz:

```
/plugin install cozy-snow --marketplace Emir-pek/cozy-snow
```

Çıkan soruya `y` ile cevap ver, ardından Enter'a bas.

Masaüstü uygulamasında ise yazı kutusunun yanındaki **+** düğmesine tıkla, **Plugins** → **Add marketplace** yolunu izle, `Emir-pek/cozy-snow` yaz ve ardından **Add plugin**'e bas.

## License

[MIT](LICENSE)
