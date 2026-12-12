# XX大学校园二手交易平台

校园二手交易平台的静态前端演示，使用 HTML、CSS 和原生 JavaScript 展示页面及表单校验。

> 当前项目没有后端和数据库。首页和分类页保留静态示例。发布、编辑和下架使用 localStorage，仅在当前浏览器的同一站点可见；联系表单不会发送数据。

## 功能截图

截图使用本地演示商品。发布的商品和备份导入记录均保存在当前浏览器。

### 首页浏览

首页的“本机发布”显示在售商品，下方可浏览热门分类。

![校园二手平台首页，展示一件本机发布的高等数学教材及热门分类](docs/screenshots/home-listings.jpg)

### 发布闲置

填写物品标题、分类、预期价格和描述，即可发布到本机列表。

![发布闲置表单，已填写高等数学教材的标题、分类、价格和描述](docs/screenshots/publish-listing.png)

### 我的发布与备份

管理页可编辑或下架商品。展开“备份和导入”可下载 JSON 备份，或从已有备份恢复。

![我的发布管理页，展示在售教材、已下架台灯以及下载和导入备份按钮](docs/screenshots/manage-and-backup.png)

## 近期更新

- “我的发布 → 备份和导入”可下载 JSON，在另一浏览器还原在售和下架记录。导入会跳过已有记录。 [PR #8](https://github.com/doudou0308/campus-second-hand/pull/8)
- 新增浏览器内发布、编辑和下架。保存后按浏览器后退键会回到打开表单前的页面，减少重复发布。 [PR #5](https://github.com/doudou0308/campus-second-hand/pull/5) · [PR #6](https://github.com/doudou0308/campus-second-hand/pull/6)
- 浏览器测试采用支持 Node.js 24 的 GitHub Actions 组件。 [PR #7](https://github.com/doudou0308/campus-second-hand/pull/7)

## 本地预览

克隆或下载仓库后，在项目根目录运行 `python -m http.server 8000`，然后在浏览器打开 `http://localhost:8000/`。请使用同一地址和端口体验跨页保存；直接打开本地文件时，各页面可能无法共享浏览器存储。

## 项目结构

```C
├── css/
│   └── style.css          # 样式表
├── js/
│   └── script.js          # 表单验证脚本
├── img/
│   ├── DSC00355.jpg       # 首页横幅图
│   ├── DSC00371_1.jpg     # 备用图片
│   └── DSC00454.jpg       # 备用图片
├── index.html             # 首页
├── fabu.html              # 发布闲置
├── fenlei.html            # 分类浏览
├── xuzhi.html             # 交易须知
├── wenti.html             # 常见问题
├── wode.html              # 我的发布
├── lianxi.html            # 联系我们
├── guanyu.html            # 关于我们
└── README.md
```

## 页面说明

| 页面   | 文件          | 说明                      |
| ---- | ----------- | ----------------------- |
| 首页   | index.html  | 平台入口，横幅大图、热门分类、热门商品、侧边栏 |
| 发布闲置 | fabu.html   | 发布二手物品，含表单验证            |
| 分类浏览 | fenlei.html | 按类别浏览商品，共五大类30件         |
| 交易须知 | xuzhi.html  | 交易流程、安全指南、违规物品清单        |
| 常见问题 | wenti.html  | FAQ问答列表                 |
| 我的发布 | wode.html   | 管理本机发布的物品              |
| 联系我们 | lianxi.html | 演示留言表单与邮箱格式检查          |
| 关于我们 | guanyu.html | 平台介绍与特色说明               |

## 技术栈

- HTML5
- CSS3（Flex 弹性布局）
- JavaScript（原生表单验证）

## 表单测试

使用 Node.js 18 或更高版本，在仓库根目录运行 `node --test tests/forms.test.cjs`。该测试验证联系表单的必填字段、邮箱格式和不发送留言的演示行为。商品分类、价格及本地发布流程由浏览器测试验证。

## 设计说明

- 主色调：#052659（深蓝）、#5483B3（蓝灰）、#C1E8FF（浅蓝）
- 页面宽度：桌面端最大 1200px 居中，窄屏布局随视口调整
- 布局方式：Flex 弹性布局
- 导航栏和页脚在所有页面中保持一致

## 作者

doudou0308


## 验证本地发布

发布一件物品，在“我的发布”刷新页面，编辑价格后打开首页检查“本机发布”。回到“我的发布”下架该物品，首页应不再展示，管理页仍保留下架记录。清除站点数据会删除本机记录。

清理浏览器或迁移到另一台设备之前，在“我的发布 → 备份和导入”下载 JSON 备份。在目标浏览器打开同一个管理页，选中备份文件并点击“导入备份”。导入会保留发布和下架状态，并跳过当前浏览器已有的记录。遇到无效备份时，已有数据会保留。备份文件包含商品标题和描述，请妥善保存。

在仓库根目录运行 `npm ci --ignore-scripts`、`npx --no-install playwright install chromium` 和 `npm test`，可复现 CI 的浏览器回归测试。可设置 `CHROME_BIN` 指向本机 Chrome。测试自行启动回环 HTTP 服务，使用独立浏览器上下文，不读取日常浏览数据。静态站点运行时不需要安装这些工具。
