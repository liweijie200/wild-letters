# 山野来信 · Wild Letters

这是一个纯静态的中文旅行网站，收录五处风景、旅行手记、可旋转地球、六款小游戏和旅行护照。无需登录即可玩。照片、插画、字体、地图和游戏都随站点发布。底部的“影像与致谢”列出了摄影师、照片原页、字体授权和地图来源。

[看风景](https://liweijie200.github.io/wild-letters/) · [进游乐室](https://liweijie200.github.io/wild-letters/#play) · [每日挑战](https://liweijie200.github.io/wild-letters/#daily) · [刮旅行卡](https://liweijie200.github.io/wild-letters/#scratch) · [打开护照](https://liweijie200.github.io/wild-letters/#passport)

## 玩法

| 游戏 | 操作 | 获得勋章 |
|---|---|---|
| [纸飞机邮差](https://liweijie200.github.io/wild-letters/#game-flight) | 点按、上下拖动或按方向键控制高度，空格暂停。躲开红气球，金色信封算两封。可选观光和疾风模式。 | 收集 5 封信 |
| [邮票翻翻乐](https://liweijie200.github.io/wild-letters/#game-memory) | 任选 4、6、8 对。双人共用一台设备，配对成功可以继续，失误后换人。 | 配齐所有邮票 |
| [星空一笔画](https://liweijie200.github.io/wild-letters/#game-stars) | 选择星星或沿虚线拖动，相同的线不能重复。共有 8 关，可以撤销和查看提示。 | 点亮任意一张星图 |
| [风景拼图](https://liweijie200.github.io/wild-letters/#game-puzzle) | 五张风景，2×2 至 5×5。点击两块或拖动交换，可查看原图、打开编号和撤回。 | 拼完任意一幅 |
| [这是哪里](https://liweijie200.github.io/wild-letters/#game-guess) | 观察放大的局部照片并猜目的地。每局五题，猜对得 5 分，使用线索后得 3 分。 | 一局取得 15 分 |
| [山谷回声](https://liweijie200.github.io/wild-letters/#game-echo) | 记住亮起的山峰，点击或按数字键 1 至 4 复现顺序。可选慢速和提示音。 | 连续完成 3 轮 |

- 每天按设备本地日期轮换挑战。游戏右上角的分享按钮可复制同题链接，好友打开后可以独立挑战相同的题目和难度。链接里只有游戏参数，不包含成绩或明信片内容。
- 每日旅行卡可用手指或鼠标刮开，也能点“直接揭晓”。在五封手记末尾分别盖上邮戳，集齐 5 枚邮戳和 6 枚游戏勋章后，从护照打开第六封信。护照可导出为 1440 × 1680 PNG。
- 记录、收藏和草稿都保存在当前网站的浏览器存储中，不会在设备间同步。清除网站数据会清空进度。

## 打开

打开 https://liweijie200.github.io/wild-letters/ 可访问正式网站。解压后，保留整个目录并打开 index.html 即可本地浏览。使用网址访问可确保明信片导出正常。

开发时请在此目录运行以下命令，再访问 `http://127.0.0.1:8736/`。如果已有预览正在运行，可以直接刷新。直接从磁盘打开拆分版的 index.html，部分浏览器会限制画布导出。

```sh
python -m http.server 8736 --bind 127.0.0.1
```

## 浏览

- 使用方向键、滑动或选择邮票切换风景。再点一次盖了邮戳的邮票，就能读信。
- 在目的地列表上点地名可旋转地球。点右边的箭头查看行程。
- 可以切换明信片的照片和三种纸张配色。浏览器禁用存储时只保留当前页面的数据。
- 右上角的声波开关会合成风声与水声，默认关闭。按 Esc 关闭弹窗。

## 修改

- `trips.js` 存放五条示例路线、各地的介绍、原创虚构书信与明信片默认内容。经纬度按经度在前、纬度在后的顺序排列。
- `index.html` 和 `style.css` 定义页面结构、布局、字体及移动端样式。
- `app.js` 处理交互、收藏、地图投影、自然声和明信片绘制。导出分辨率为 1600 × 1100 像素。
- `field.js`、`field.css` 处理游乐室、每日挑战、护照、同题分享和按需加载。
- `arcade.js`、`arcade.css` 定义游戏界面和规则。`airmail.js` 绘制和控制纸飞机，`scratch.js` 处理旅行卡涂层。游戏海报和星空背景是 `images/` 中的独立 SVG。
- `earth.js` 是从 Natural Earth 公共领域陆地轮廓中抽样得到的点集。
- `credits.js` 保存照片出处和字体许可证。字体位于 `fonts/`，英文字体为 WindSong、DM Sans，中文标题使用 Noto Serif SC 子集，未收录的字会回退到系统字体。
- `images/` 存放照片、缩略图、纹理和图标。按原名替换 WebP 文件即可换图。换封面时请同时更新对应的方形缩略图和照片出处，并在 `trips.js` 和 `index.html` 中检查图片说明。

| 目的地 | 封面及明信片 | 邮票与列表 | 旅行手记 |
|---|---|---|---|
| 多洛米蒂 | dolomites.webp | dolomites-thumb.webp | valley.webp |
| 冰岛南岸 | skogafoss.webp | skogafoss-thumb.webp | river.webp |
| 富士山 | fuji.webp | fuji-thumb.webp | pagoda.webp |
| 罗弗敦 | lofoten.webp | lofoten-thumb.webp | reine.webp |
| 纳米布 | namib.webp | namib-thumb.webp | trail.webp |

五张缩略图均为 224 × 224 像素。初次进入首页使用第一张大图和缩略图。其他高清封面根据目的地、明信片和游戏的需要再加载。地图数据和旅行手记照片在滚动接近对应区域时加载。所有文件可以直接托管，不需要构建工具、第三方脚本或服务器端数据库。

