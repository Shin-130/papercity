# 纸上小城 PaperCity

**给一条真实的街，它就从白纸上长出来。**

![巴塞罗那的一个路口从白纸上长出来，天黑亮灯](docs/demo.webp)

- 街道和楼的轮廓来自真实地图，车会排队等红灯，天黑了窗户一扇扇亮。
- 全部用代码画，不用生图，也不用视频模型，所以每一帧都稳，想改哪里改哪里。
- 自带音乐和音效：楼长出来、标签弹出、天黑亮灯，都在动的那一刻出声。
- 不只是好看：能在街上加标签、字幕、图板，把一件事讲清楚。
- 一个 JS 文件，没有依赖。浏览器打开就能看。

作者：**Shin**。做了几十期城市讲解动画以后，我把这套画风整理了出来。

## 马上看

下载后，用浏览器打开任意一个案例里的 `index.html`，点一下暂停，左右方向键跳一秒。

| | |
|---|---|
| ![曼谷](docs/bangkok.webp) | ![纽约](docs/newyork.webp) |
| **曼谷** `examples/bangkok`<br>20 巷的正对面，为什么是 27 巷。规律直接画在真实的街上 | **纽约** `examples/newyork`<br>熨斗大厦：两条路夹出来的尖角 |
| ![阿姆斯特丹](docs/amsterdam.webp) | ![小村](docs/village.webp) |
| **阿姆斯特丹** `examples/amsterdam`<br>运河、窄房子和会开的船 | **小村** `examples/village`<br>不用地图，自己摆的。想改着玩，从这个开始 |

最上面那张是 `examples/barcelona`，20 秒讲清楚巴塞罗那的路口为什么少了四个角。

## 画你自己的街

**用 AI 做（推荐）**：打开你电脑上的 AI 助手，Claude Code、Codex、Cursor、OpenClaw 都行，只要它能在电脑上跑代码。把这段话发给它，街名换成你想画的：

> 用 https://github.com/Shin-130/papercity ，照里面的 SKILL.md，画哥本哈根新港，天黑的时候亮灯，配上音乐，导出视频。

第一稿哪里不对，接着说就行，比如「水里那几栋楼，改成船」。

常用的话，可以装成 skill，以后说一句「用纸上小城画……」就行。放到你那个助手的 skills 文件夹里，以 Claude Code 为例：

```sh
git clone https://github.com/Shin-130/papercity.git ~/.claude/skills/papercity
```

**自己动手**：

```sh
# 1. 取街道（经纬度在地图 App 里长按就能看到）
mkdir examples/my-street
python3 tools/osm.py --lat 41.3918 --lon 2.1649 --radius 200 --out examples/my-street/city.js

# 2. 复制一个例子来改
cp examples/barcelona/index.html examples/my-street/
#    照 ENGINE.md 写 film.js

# 3. 导出视频（需要 pip install playwright pillow numpy，以及 ffmpeg）
python3 tools/render.py examples/my-street video --sound
```

国内地图 App 给的坐标有几百米偏移。画国内的街，请到 [openstreetmap.org](https://www.openstreetmap.org) 上找到地方再取坐标。另外，国内不少地方的楼还没人画进 OpenStreetMap，取出来楼很少时，可以照小村的例子自己摆。

## 文件

| 文件 | 内容 |
|---|---|
| `STYLE.md` | 画风说明：什么不能变，颜色、镜头、怎么讲一件事 |
| `ENGINE.md` | 数据怎么写、镜头怎么写、怎么加自己的东西 |
| `SKILL.md` | 给 AI 助手看的步骤 |
| `engine/papercity.js` | 画风引擎 |
| `tools/` | 取地图、导出视频 |

## 许可

代码和文档用 MIT 许可，可以商用，保留署名就行。地图数据是 © OpenStreetMap contributors，用 ODbL 许可，片子里请保留那行来源。详见 [NOTICE.md](NOTICE.md)。

## 感谢

项目的组织方式参考了 [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar)。

---

**English.** PaperCity grows a real street out of a blank sheet of paper: real footprints from OpenStreetMap, traffic that queues at the lights, windows that come on at dusk. One JavaScript file, plain Canvas 2D, no dependencies, no image or video models. Open `examples/barcelona/index.html` in a browser, or point your coding agent at `SKILL.md`. MIT licence; map data © OpenStreetMap contributors (ODbL).
