---
name: papercity
description: 把一条真实的街画成会动的等轴小城，从白纸上长出来，再在街上把一件事讲清楚（纯代码逐帧画，不用生图或视频模型）。用户想画自己的街道、老家、学校、店铺位置，想做城市讲解、路线指引、地图动画，或提到「纸上小城」「PaperCity」时使用。Draw a real street as an animated isometric paper city and explain something on it.
---

# 纸上小城 PaperCity

给一个地名，得到一座会动的小城：楼从白纸上长出来，车排队等灯，天黑了窗户一扇扇亮。能在浏览器里直接看，也能导出 mp4。

## 先读什么

| 文件 | 什么时候读 |
|---|---|
| `STYLE.md` | 动手之前。里面是这个画风不能变的部分 |
| `ENGINE.md` | 写 `city.js`、`film.js` 之前。数据怎么写、镜头怎么写 |
| `examples/village/film.js` | 最短的例子，自己摆街道 |
| `examples/barcelona/film.js` | 真实地图，加标签、图板、字幕 |
| `examples/bangkok/film.js` | 从地图里读街名，把规律直接画在街上；自己加高架和列车 |
| `examples/amsterdam/film.js` | 水面上会动的船 |
| `examples/newyork/film.js` | 高楼多的地方怎么选角度，怎么给一栋楼单独换颜色 |

例子只用来学写法。**不要照抄例子的故事、镜头和台词**，按用户的地方和用户要说的事重新设计。

## 怎么做

1. **问清楚，只问一次。** 缺什么问什么：哪个地方（要具体到街或路口）；只是画出来，还是要讲清一件事；发在哪里（决定画面比例，默认 1080×1080）。用户说清楚了就直接开始。
2. **拿到街道。** 查到经纬度，再跑：
   ```
   python3 tools/osm.py --lat 41.3918 --lon 2.1649 --radius 200 --palette japan --out examples/my-street/city.js
   ```
   配色从 `mediterranean`、`japan`、`jiangnan`、`nordic`、`brick` 里挑最像的；都不像就照实景照片自己写 `walls` 和 `roofs`。靠左行驶的地方加 `--drive left`。
   看输出里的街名对不对。楼很少（不到 30 栋）说明这一带地图不全：告诉用户，换半径、换邻近的路口，或者照 `examples/village` 自己摆，并说明哪些是示意。
3. **先看静帧。** 复制 `examples/village/index.html`，写 `film.js`，然后 `python3 tools/render.py examples/my-street stills`，打开 `out/sheet.jpg` 对照 `STYLE.md` 最后的检查表。不过关就改，不要急着出片。
4. **出片。** `python3 tools/render.py examples/my-street video --sound`，会按画面自动配音乐和音效（写法见 `ENGINE.md` 的「声音」，片子里要写 `bpm: 84`）。有人声旁白就改用 `--audio voice.mp3`。把终端里以 `check:` 开头的提醒都处理掉。
5. **交付。** 给 `out/film.mp4`，也告诉用户可以直接打开 `index.html` 看，点一下暂停。

## 不能省的

- 用了地图数据，画面上就要保留「© OpenStreetMap contributors」。引擎会自动写，不要删。
- 讲的事要查过。查不到就说查不到，不要写进片子。
- 不画真实店铺的招牌和商标，不画认得出来的真人。
- 地图上没有的东西（楼的颜色、窗户、车、人，还有工具自动种的树）都是示意，用户问起要说清楚。
