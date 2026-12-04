# The Folded Atlas · 折叠地图集

一本可以在浏览器里亲手翻开的 3D 纸艺立体故事书。

橙色纸狐狸 Pip 背着一只绿色挎包，要在黄昏前穿过纸页群岛，把「两次短闪」的信号送到灯塔。五个章节、五座立体纸页、五枚可以收进地图的印章。

![The Folded Atlas desktop preview](docs/preview-desktop.jpg)

![The Folded Atlas mobile preview](docs/preview-mobile.jpg)

## 运行

需要 Node.js 20.19+ 或 22.12+（开发环境使用 Node 24）。

```bash
npm install
npm run dev
```

打开 <http://localhost:5178/>。

生产构建与本地预览：

```bash
npm run build
npm run preview
```

预览地址：<http://localhost:4178/>。

### 离线模式

#### 方式一：单文件离线版（推荐，完全不需要服务器）

直接双击打开 [`offline/The-Folded-Atlas.html`](offline/The-Folded-Atlas.html)。

这是一个约 1.3 MB 的完整单文件版本：JavaScript、CSS、字体与 favicon 全部内联，不会发出任何网络请求。断网、没有 Node.js、没有本地服务器都可以玩完整的五章，印章进度同样保存在浏览器 localStorage 中。

重新生成：

```bash
npm run build:offline
```

#### 方式二：PWA 离线缓存（适合部署到静态网站）

生产构建会自动生成一个预缓存 Service Worker（`dist/sw.js`），把 HTML、CSS、JavaScript、字体、PWA 图标与 Manifest 全部装入离线缓存。

1. 用 `npm run preview`（或任意静态服务器）打开生产版并等待首屏加载完成一次；
2. 看到「离线模式已准备好」后，断网刷新页面仍然可以进入并继续翻页、完成任务；
3. 在支持的浏览器中还可通过地址栏的安装按钮把这本书安装为 PWA，从桌面/主屏幕直接打开。

> Vite 开发服务器（5178）不会注册 Service Worker，避免热更新被缓存；请使用生产预览地址验证离线功能。

所有贴图、纸纹、角色剪影、地形与 SVG 地图均在运行时由 Canvas / Three.js 几何体生成；字体通过 `@fontsource` 打包在本地，不依赖远程素材服务。离线包同样不请求任何远程接口。

## 操作

| 操作 | 反馈 |
| --- | --- |
| 拖动纸页（鼠标 / 触摸） | 翻页；松手停在半途时，纸页保持当前弧度 |
| 拖动背景桌面 | 水平旋转镜头，并允许有限的俯仰 |
| 右下角箭头 / `←` `→` | 上一章 / 下一章；翻页进行中可完成或取消当前翻页 |
| 右下滑块 | 从中点向左/右拖动，连续控制当前翻页 |
| `R` / Reset view | 平滑回到初始视角 |
| `M` / Map | 打开羊皮纸地图，点击地标切换章节 |
| 声音按钮 | 用户主动开启 Web Audio；偏好写入 localStorage |
| 阅读本页 | 打开章节故事、页边手记、任务选项或辅助完成入口 |

所有三维机关同时提供纸面直接操作与弹窗内的无障碍辅助路径。

## 章节与机关

1. **The Lantern Gate / 灯笼之门** — 点击黄铜铃，回答守门人的问题；答对后双扇灯笼门打开，获得「两声铃印」。
2. **The Ribbon Bridge / 丝带之桥** — 从河岸的线轴拖出红丝带，铺到对岸铜环；桥板随着拖动进度逐块长回，获得「丝带桥印」。
3. **The Folded Library / 折页图书馆** — 打开带火漆印的纸页，依次掀开潮汐、风向、灯语三张线索，选出「两次短闪」，获得「灯语书印」。
4. **The Signal Windmill / 信号风车** — 点击风车选择闪光次数，再绕风车轴转动叶片；两枚星形信号被压印出来，获得「双闪星印」。
5. **The Last Light / 最后的灯光** — 向上拖动红色灯杆解锁，再点击灯室；灯塔送出两次短闪，海上的小船以两次微光回应，故事完成，获得「暮光灯塔印」。

## 技术结构

```text
src/
  main.js                  入口、URL、localStorage、WebGL 降级、离线注册、应用编排
  styles.css               版式、羊皮纸界面、响应式、减少动态效果
  data/chapters.js         五章叙事、任务、印章与地图坐标
  core/
    store.js               印章与声音偏好持久化
    audio.js               Web Audio 合成：翻纸、铃、完成、灯塔与海面氛围
    ui.js                  标题、故事、翻页条、地图、阅读/完成弹窗、焦点管理
  three/
    BookScene.js           渲染器、相机、灯光、桌面、输入与射线交互
    Book.js                封面、书脊、纸页厚度、装订缝、书签、可弯曲翻页
    pageArt.js             每章左右页的程序化印刷纹理
    lib.js                 纸张材质、树木、屋顶、云、太阳、星星等纸艺零件
    characters.js          带奶油色裁切的 Canvas 角色纸片
    chapters/              五个章节空间、机关状态与折纸收拢/立起
public/
  manifest.webmanifest     PWA 名称、主题、启动路径与图标
  icons/                   192 / 512 / Apple touch 图标
  app-icon.svg             图标母版
scripts/
  build-offline.mjs        把生产构建内联为可直接双击的单文件
offline/
  The-Folded-Atlas.html    已生成的独立离线版
vite.config.js             构建后生成完整预缓存列表与服务端离线策略
```

### 翻页与镜头

- 书页使用自定义细分 `BufferGeometry`，每帧根据连续进度重建弧线顶点、法线与卡纸边缘。
- 翻转纸页有独立的正面 / 反面纹理；正面是当前右页，反面是目标左页，背后双层几何处理遮挡。
- 章节立体物件沿各自底部折痕绕 X 轴收拢；下一页物件随翻页进度反向展开。
- 鼠标、触摸、箭头、连续滑块共享同一个翻页状态机；停在半途可作为稳定状态保留。
- 初始相机为前上方俯视；桌面拖动使用受约束的球面轨道，Reset 使用阻尼回位。
- 渲染像素比上限、移动端 30fps 静帧节流、1024 阴影贴图与隐藏章节不绘制。

### 可访问性与降级

- 支持 `prefers-reduced-motion`：缩短界面过渡、关闭环境漂浮并加快自动翻页。
- 覆盖层焦点锁定，Esc 关闭，关闭后返回触发控件；地图地标可 Tab / Enter 操作。
- 声音默认关闭，只有用户点击声音按钮或首次手势后（此前偏好为开启）才创建 AudioContext。
- WebGL 不可用时自动切换为纸艺插画模式：保留标题、故事、地图、阅读弹窗、印章与全部章节导航。

### 持久化

`localStorage` 键：`the-folded-atlas:v1`

```json
{
  "stamps": ["lantern-gate", "ribbon-bridge"],
  "sound": true,
  "lastChapter": "ribbon-bridge"
}
```

## 验证清单

已在 Chrome（桌面 1440×900、移动 390×844 触摸环境、横屏 844×390）实际运行检查：

- 五章均可通过地图、方向键、拖动纸页和连续滑块访问。
- 五个机关均可完成，并各自触发印章与完成弹窗。
- 自动翻页与正反向翻页、翻页中途保持、镜头旋转与 Reset 均正常。
- 地图、完成任务选项、阅读弹窗、线索卡与完成反馈均正常。
- 全部印章与声音偏好在刷新后保留。
- 手机端触摸翻页、点击铃铛、打开地图并切换章节正常。
- 生产版首次在线打开后会预缓存 21 个资源；模拟断网后刷新、进入章节画面并翻到下一章均正常。
- PWA Manifest、192/512 图标与 Service Worker 可安装/可激活。
- 单文件离线版通过 `file://` 直接打开验证：字体、WebGL 场景、印章、localStorage、翻页和地图切章均正常。
- 控制台无影响运行的错误或 Three.js 材质警告。

> 若浏览器拦截 Web Audio，声音按钮会保持可用；再次点击即可重新开启。
