# TAG 双端分流 2.0

Windows（**FlClash 0.9.6 / Concord Rust 内核**，仅系统代理）用 [FlClash.js](FlClash.js)，iPhone 用 [Shadowrocket.conf](Shadowrocket.conf)。两份文件都依赖设备上已有的 TAG 订阅（支持 `🛫 TAGSS` 与 `🙂 TAG极简`）。仓库只保存分组逻辑与规则，不提供节点或订阅地址。

## 启用与客户端配套设置

1. **Windows（FlClash 0.9.6 最佳配套设置）**
   - 在 FlClash 的 **配置** 中保留现有 TAG 订阅，选中订阅打开 **扩展 / 脚本覆写**，粘贴 [FlClash.js](FlClash.js) 全文并仅关联 TAG，路由模式选 **规则（Rule）**。
   - **关键设置（保护国内 IEPL 专线入口）**：**不要**在 FlClash UI 中开启「覆写 DNS」。TAG 订阅依赖内置的 30 条 `hosts` 与 `proxy-server-nameserver: udp://127.0.0.1:7874` 将节点解析到国内 BGP/IEPL 专线入口；脚本会自动保留 `hosts` 并在未开局域网共享时将 `dns.listen` 安全收紧为 `127.0.0.1:7874`。
   - **仅系统代理（不开 TUN）**：开启 **系统代理** 与 **统一延迟** 即可；脚本已自动补齐 `cfw-bypass` 中的 `*.local`、`*.lan` 与 `172.16.*`~`172.31.*` 内网绕过。
   - **终端 CLI 代理补充**：如果 PowerShell / Git / Node / Python CLI 不读 Windows 系统代理，可在需要走代理的终端中按需设置（端口与订阅 `mixed-port` 一致）：
     ```powershell
     $env:HTTP_PROXY="http://127.0.0.1:7890"
     $env:HTTPS_PROXY="http://127.0.0.1:7890"
     $env:NO_PROXY="localhost,127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,.local,.lan"
     ```
   - 要恢复时取消脚本关联并重新应用原订阅即可。

2. **iPhone（Shadowrocket）**
   - 保留首页 TAG 订阅，将 [Shadowrocket.conf](Shadowrocket.conf) 导入「配置」并设为当前使用配置，首页全局路由选 **配置**。

## 出口策略总览

核心原则：**能用香港家宽全走香港家宽；锁港服务按区域特性自动替补；2x~10x 高倍率家宽严格隔离在手选组。**

两端均将含 `bestvike` 的域名放在首条优先直连，同时显式直连国服英雄联盟 / WeGame / 腾讯 ACE 反作弊及常见大体积下载 CDN。

| 场景 | Windows 默认出口 | iPhone 默认出口 | 说明与调整方式 |
| --- | --- | --- | --- |
| 日常上网、影音视频、开发下载、海外社交、谷歌通用 | `香港优先1x`（`fallback`） | `香港家宽1x` | 只要 4 个香港家宽有任一存活即 100% 走 `香港家宽1x`（桌面端 `smart` 按站点粘滞 1 小时、失败 5 秒内自动切线）；4 个全挂时自动降级 `香港普通1x` → `台日新1x` 并恢复回切 |
| 海外 AI（`AI统一` / OpenAI / Claude / 谷歌AI / 编程助手 / Muse） | `美国常规1x`（`smart` 美西提权） | `美国常规1x` | 避开香港锁区；可在桌面端或手机端一键改选 `非港家宽1x`（加拿大/马来 1x 家宽）、`低倍家宽2至3x`（台湾 2x / 日本 3x）或 `美国家宽5x` |
| 第三方验证与结账（`共享组件`） | 跟随 `AI统一` | 跟随 `AI统一` | 覆盖 Stripe、Cloudflare Turnstile、Arkose、WorkOS、LiveKit 语音、`auth.meta.com` 等；单 AI 切美国家宽时可同步切至此服务 |
| 谷歌账号（`谷歌账号`） | `香港家宽1x` | `香港家宽1x` | 保持登录与付款地区稳定，临时切换后建议恢复首项 |
| `TikTok` | `台日新1x`（`smart`） | `台日新1x` | 已从影音视频独立拆出，彻底避开香港 IP 封锁 |
| `台湾媒体`（巴哈姆特动画疯 / LiTV / KKTV / 4gTV 等） | `台湾1x`（`smart`） | `台湾1x` | 解锁台湾地区限定番剧与流媒体，默认只耗 1x 流量 |
| `微软服务` | `DIRECT` | `DIRECT` | 更新、商店与常规服务直连，Copilot 仍归入 `编程助手` |
| `广告拦截` | `REJECT` | `REJECT` | 拦截高频广告主机与国内视频/直播软件 PCDN 偷跑上传（桌面端额外启用本机 `GEOSITE,category-ads-all`）；微信朋友圈视频、京东客服与 AI 遥测已前置白名单防误杀，排查异常可一键切 `DIRECT` |

> **Concord `smart` 组手动固定提示**：在 FlClash 0.9.6 界面中，所有 `1x` 线路池均为 `smart` 自动智能组；若想临时锁死某一个具体编号（如 `香港家宽 02`），直接在策略组卡片点击该节点即可固定（界面显示 `fixed`），取消固定后恢复自动调度。

## 同步维护与离线校验

- **分组规模**：桌面端 29 个策略组（18 个业务组 + 1 个 `香港优先1x` 容灾组 + 10 个线路池）；手机端 28 个策略组（18 个业务组 + 10 个手选线路池）。
- **规则差异**：桌面端额外使用本机 `GeoSite.dat` 的 `category-ads-all`（广告拦截）和 `cn`（国内域名兜底）；其余内联规则与顺序双端严格一致。IPv6 规则在桌面端用 `IP-CIDR6`、手机端用 `IP-CIDR`，兜底规则在桌面端用 `MATCH`、手机端用 `FINAL`。
- **离线校验**：无需安装任何依赖，在仓库根目录执行：
  ```bash
  node check.mjs
  ```
- **提交规范**：白名单只跟踪 `.gitignore`、`README.md`、`FlClash.js`、`Shadowrocket.conf` 与 `check.mjs`，严禁提交订阅原文、节点密钥、运行日志或备份文件。
