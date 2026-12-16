# 引擎怎么用

一个文件 `engine/papercity.js`，没有任何依赖。页面里先放它，再放城市和片子：

```html
<canvas id="c"></canvas>
<script src="../../engine/papercity.js"></script>
<script src="city.js"></script>   <!-- 定义 window.CITY，可以没有 -->
<script src="film.js"></script>   <!-- 调用 PaperCity.film({...}) -->
```

单位是米。**x 向东，y 向南，z 向上。** 原点是 `tools/osm.py` 给的那个经纬度。

## 城市 `city`

```js
{
  roads: [{ p: [[-80, 0], [80, 0]], w: 7, walk: 2, cars: 16 }],
  buildings: [{ p: [[5, 8], [17, 8], [17, 20], [5, 20]], h: 10 }],
  trees: [[3, 6]], lamps: [[0, 6]], greens: [[...]], waters: [[...]]
}
```

| 项 | 说明 |
|---|---|
| `roads[]` | `p` 折线；`w` 路宽；`walk` 人行道宽；`cars` 每公里每车道几辆车，不写就没车；`people` 每百米几个人；`oneway` 单行；`foot` 步行街；`bus` 有公交 |
| `buildings[]` | `p` 轮廓（几个点都行）；`h` 高；`type`：`block` 普通楼、`house` 坡顶小房（只能四个点）、`glass` 玻璃楼；`wall`、`roof` 颜色，不写就从色卡里挑 |
| `trees[]` | `[x, y, 半径]`，半径可不写 |
| `lamps[]` | 路灯 `[x, y]`，天黑会亮 |
| `greens[]` `waters[]` | 草地、水面的轮廓 |
| `palette` | 现成配色：`mediterranean` 橙瓦暖墙、`japan` 灰蓝瓦、`jiangnan` 白墙黛瓦、`nordic` 彩墙、`brick` 红砖。**第一件该选的就是它** |
| `walls` `roofs` `paint` | 自己定墙、屋顶、车的颜色（数组），会盖过 `palette`。看着实景照片取色最像 |
| `drive` | `'right'` 或 `'left'`，车靠哪边开 |
| `colors` | 改地面颜色：`land` `walk` `road` `mark` `green` `water` `leaf` `glass` `lamp` |
| `credit` | 右下角的来源文字 |

车会自己排队、等红绿灯。两条有车的路相交，就会自动画斑马线。

## 片子 `PaperCity.film({...})`

```js
PaperCity.film({
  city: CITY, duration: 12, width: 1080, height: 1080, fps: 30,
  grow: { t: 0.2, d: 4, x: 0, y: 0, r: 300 },       // 从 (x,y) 长出来；不要就写 false
  dusk: t => Math.max(0, Math.min(1, (t - 8) / 3)),  // 0 白天，1 晚上
  subtitles: [[4, 7, '一句字幕']],                    // 开始、结束、文字
  labels: [{ t: 5, end: 8, text: '看这里', at: [12, -30, 0], pos: [300, 190], color: 'coral' }],
  shots: [
    { t: 0, cam: [{ t: 0, x: 0, y: 0, zoom: 15, turn: 40, tilt: 34 },
                  { t: 8, x: 0, y: 0, zoom: 8,  turn: 44, tilt: 38 }] },
    { t: 8, cut: 'card', d: 0.7, board(A, t) { A.paper(); A.pill(540, 300, '图板', A.C.yellow, A.pop(t, 0.3), 60); } }
  ]
});
```

- **镜头**：`x, y` 看哪里；`zoom` 一米几个像素（远景 6，街道 12，近看 25）；`turn` 转方向；`tilt` 俯角。时间都是全片的秒数。
- **`turn` 怎么选**：街道在屏幕上斜着走最好看。正南正北的路用 40 左右；本来就斜 45 度的路（像巴塞罗那）用 5 左右。
- **标签**：`at` 是街上的位置（米），`pos` 是标签在画面上的位置（按宽 1080 算的像素）。
- **图板** `board(A, t)`：在纸上随便画，`t` 从这个镜头开始算，画面坐标按宽 1080 算。`A.g` 就是 canvas 的画笔。

### 自己画一个东西放到街上

```js
props: [{ x: 10, y: 4, r: 6, draw(A, t, k) {          // k 是长出来的进度，0 到 1
  A.box(9, 3, 11, 5, 0, 3 * k, '#F0A39C');            // 一个盒子
  A.part.person(12, 4, A.C.cobalt, '#4B4860', t * 6);  // 借用现成的人
} }]
```

会动的东西，把 `x, y` 换成 `at: t => [x, y]`，前后遮挡会跟着它走。例子：`examples/amsterdam` 的船、`examples/bangkok` 的轻轨。

能用的画笔：`A.poly(点, 颜色)`、`A.wire(点)`、`A.box(x0, y0, x1, y1, z0, z1, 颜色)`、`A.dot`、`A.stick`、`A.P(x, y, z)`（街上的点换成画面上的点）。现成的零件：`A.part.tree / car / person / lamp / building`。前后遮挡按 `x, y` 自动排，要压在最下面就加 `bias: -900`。

## 声音

`video --sound` 会照着片子里发生的事配上音乐和音效：楼长出来、标签弹出、切换、亮灯，都在画面动的那一刻出声。全部是现场合成的，没有素材版权问题。

- 片子里写 `bpm: 84`，标签、字幕、切换会自动对到最近的半拍。一拍是 60 / 84 秒，自己写的动画也按拍子来排，最贴。
- 自己加的动作要自己报时间：`sounds: [{ t: 5, kind: 'pop' }, { t: 8, end: 18, peak: 14, kind: 'train' }]`。`kind` 可以是 `pop` 弹出、`label` 标签、`sweep` 扫过、`train` 列车、`water` 水声；`pan` 从 -1 到 1，表示左右。
- 片长留出最后一个和弦的余音。84 拍时一小节 2.857 秒，片长取小节数 × 2.857，再加 1.5 秒左右。
- 只改声音不用重新渲染画面：`python3 tools/render.py <片子文件夹> sound`。
- 有人声旁白时用 `--audio`，不要同时用 `--sound`。

## 工具

| 命令 | 做什么 |
|---|---|
| `python3 tools/osm.py --lat … --lon … --radius 200 --out …/city.js` | 从 OpenStreetMap 取真实街道。只用 Python 自带的库。`--drive left` 靠左行驶；`--palette japan` 选配色；地图上没有树时会自动种一些（示意），不要就加 `--no-plant`；`--levels 5` 地图没写层数时按几层算 |
| `python3 tools/render.py <片子文件夹> stills 1 4 8` | 出静帧和一张总览图 |
| `python3 tools/render.py <片子文件夹> video --sound` | 出 mp4，带音乐和音效。需要 `pip install playwright pillow numpy` 和 ffmpeg；不要声音就去掉 `--sound` |

直接用浏览器打开 `index.html` 就能看，点一下暂停，左右方向键跳一秒。
