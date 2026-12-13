<p><img src="assets/icons/forge.svg" width="64" height="64" alt="附魔指令工坊标志"></p>

# 附魔指令工坊 · Enchant Forge

**适用于 Minecraft Java 版与基岩版 · White Dragon Lab**  
[English](README.md)

轻量、可离线的跨版本附魔与状态效果指令生成器。不登录、无后端、不追踪用户，网页运行时无第三方依赖。

**本项目不是 Minecraft 官方产品，未经 Mojang 或 Microsoft 批准，与二者无关联。**

[在线使用](https://vulndreamer.github.io/Enchant-Forge-for-Minecraft/) · [下载离线 HTML](https://github.com/VulnDreamer/Enchant-Forge-for-Minecraft/releases/download/v1.2.1/minecraft_enchantment_forge.html) · [发布说明](https://github.com/VulnDreamer/Enchant-Forge-for-Minecraft/releases/tag/v1.2.1)

## 快速上手

1. 首次使用时确认**游戏版本类型和客户端或服务端的具体版本**。浏览器允许时会在本地记住选择。建议先用原版等级，在测试世界或备份存档里尝试。
2. 选单件装备、四件盔甲/工具套装或预设。可选全附魔、适用附魔或自定义。绑定诅咒和消失诅咒可独立切换。
3. 切换到**状态效果**，可选择正面、负面、中性效果，也可单独设等级、时长、隐藏粒子或清除效果。界面等级 II 对应 amplifier 1。
4. 按粘贴位置选择**聊天栏**（有开头斜杠）、**命令方块**或 **MCFUNCTION**（二者无开头斜杠）。复制单条指令，或在支持时导出 TXT、MCFUNCTION。长指令粘贴前请留意长度提示。函数须放进对应的数据包或行为包；导出并不是完整的包。

运行前开启作弊或获取管理员权限。选择器 `@s` 是执行者；在服务器控制台、命令方块中可能不会选中玩家。

**Java 1.21.5 示例：**

```mcfunction
/give @p minecraft:diamond_sword[minecraft:enchantments={"minecraft:sharpness":5}]
```

**基岩版示例：先手持正确的剑，再执行：**

```mcfunction
/enchant @s sharpness 5
```

基岩版原版不能照搬 Java 的超限附魔、自定义物品名或无限耐久。多件装备须逐组执行 `/give`，再手持对应物品执行每组的 `/enchant`，不要整批当成函数执行。Java 能写入不适用或互斥的附魔，不等于它们都会触发。极限等级可能造成卡顿、异常移动或大量掉落。[兼容性文档](docs/compatibility.md)也记录了用户在 Java 1.20.1 Forge 的实测及其尚不能确认的问题。

## 离线使用

下载[独立 HTML](dist/minecraft_enchantment_forge.html)后，用现代浏览器双击打开即可，不需要网络或本地服务器。网页版可在支持的浏览器里安装：先完成首次 HTTPS 加载，再使用浏览器菜单安装。单文件不依赖缓存。若剪贴板不可用，可选中指令手动复制。语言与主题在浏览器允许时本地保存。

## 开发和验证

需要 Node.js 22 或更新版本，无 npm 依赖。

```sh
npm run build
npm test
CHROMIUM_BIN=google-chrome npm run test:browser
python3 -m http.server 8000
```

访问 `http://localhost:8000/`。构建会更新数据包、离线缓存版本及独立 HTML。浏览器测试使用独立 Chromium 配置和本地服务器，覆盖类似 Pages 的项目子路径。[验证记录](docs/verification.md)区分命令测试、浏览器测试与游戏实测，[架构](docs/architecture.md)说明实现和构建过程。

## 贡献者

- **White Dragon Lab**：项目维护与原始构想。
- **[ChatGPT](https://chatgpt.com/)**：协助代码重构、兼容性研究、测试及文档。

[贡献指南](CONTRIBUTING.md) · [安全报告](SECURITY.md) · [更新日志](CHANGELOG.md) · [MIT 协议](LICENSE) · [Minecraft 使用指南](https://www.minecraft.net/en-us/usage-guidelines)

## 实际界面截图

[桌面端附魔工作台](docs/screenshots/desktop.png) · [移动端工作台](docs/screenshots/mobile.png)

![桌面端附魔工作台](docs/screenshots/desktop.png)
