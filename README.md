# TVBox Source Aggregator

将多个 TVBox 配置、MacCMS 资源站和直播源整理成一个稳定的客户端地址。服务会抓取并解析上游配置，完成合并、去重、验活、过滤和 JAR 代理改写，再把结果缓存下来供 TVBox 客户端使用。

支持 **Docker、Node.js 和 Cloudflare Worker** 三种运行方式。

> 本仓库 fork 自 [riowang88/tvbox-source-aggregator](https://github.com/riowang88/tvbox-source-aggregator)。本说明对应当前代码，旧文档中的 Gitee 克隆地址和 zbape 测速配置已不再适用。

## 功能概览

- **多源聚合**：合并 `sites`、`parses`、`lives`、`hosts`、`rules`、`doh`、`ads`、`flags`、`ijk`、`headers` 等配置字段。
- **配置导入**：支持远程配置 URL、直接导入 JSON、多仓配置展开，以及部分加密或图片伪装配置的解码。
- **去重与清理**：站点、解析和直播地址去重；支持相似站点处理、黑名单、正则规则、空条目和本地无效引用清理。
- **Spider / JAR 处理**：根据 type 3 站点的引用情况选择全局 Spider，为需要独立 JAR 的站点保留依赖，并通过本地或 Worker 代理统一改写地址。
- **站点与解析验活**：检查源地址响应、站点 API、CMS 分类和远程依赖，可配置超时与验活深度；不再需要第三方 zbape API Key。
- **直播聚合**：支持 M3U / TXT 等直播源，可按来源保留分组或按频道合并；Node.js / Docker 还支持频道级测速与排序。
- **MacCMS 集成**：将 MacCMS 资源站转换为 TVBox 站点，可配合边缘代理使用。
- **网页管理**：管理配置源、直播源、MacCMS、网盘凭证、搜索配额、分组顺序、屏蔽规则和更新策略，并查看健康状态及聚合日志。
- **可视化编辑与构建**：配置编辑器可筛选和修改聚合结果；Node.js / Docker 的 Builder 可挑选条目、维护多套方案并导出离线 ZIP。
- **缓存与定时任务**：抓取不到有效配置时保留已有缓存；支持手动刷新和按设定间隔自动聚合。

## 快速开始：Docker

适合服务器、NAS 或需要长期运行的局域网设备。

### 1. 获取项目

```bash
git clone https://github.com/lml1971/tvbox-source-aggregator.git
cd tvbox-source-aggregator
```

### 2. 配置服务

```bash
cp .env.example .env
```

至少修改 `.env` 中的以下两项：

```dotenv
ADMIN_TOKEN=请替换为高强度管理密码
BASE_URL=http://192.168.1.100:5678
```

`BASE_URL` 必须改成 TVBox 客户端实际能够访问的宿主机地址和端口，用于生成 JAR、直播及图片等代理地址，不要直接照抄示例 IP。

### 3. 启动

```bash
docker compose up -d --build
```

默认端口为 `5678`，数据保存在项目目录的 `./data`，容器重启后仍会保留。

常用命令：

```bash
docker compose logs -f       # 查看日志
docker compose restart       # 重启
docker compose down          # 停止并删除容器
docker compose up -d --build # 修改代码或配置后重新构建
```

启动后访问：

- 管理后台：`http://你的地址:5678/admin`
- 状态面板：`http://你的地址:5678/status`
- TVBox 聚合配置：`http://你的地址:5678/`

## 本地 Node.js 运行

要求 **Node.js 18 或更高版本，建议 Node.js 20**。

```bash
git clone https://github.com/lml1971/tvbox-source-aggregator.git
cd tvbox-source-aggregator
npm start
```

首次启动会检查 Node.js 版本、安装依赖、创建数据目录、引导设置管理密码和端口，然后编译并启动服务。

也可以使用：

- Windows：双击 `start.bat`
- macOS：双击 `start.command`

本地运行优先使用 SQLite；SQLite 不可用时自动降级为 JSON 文件。数据默认写入 `./data`，可通过 `DATA_DIR` 修改。

## Cloudflare Worker 部署

适合不希望维护服务器的场景。需要 Cloudflare 账号、Node.js 18+ 和 Wrangler。

### 1. 安装并登录

```bash
git clone https://github.com/lml1971/tvbox-source-aggregator.git
cd tvbox-source-aggregator
npm install
npx wrangler login
```

### 2. 创建并绑定 KV

```bash
npx wrangler kv namespace create KV
npx wrangler kv namespace create KV --preview
```

把命令返回的 `id` 和 `preview_id` 填入 `wrangler.toml` 的 `[[kv_namespaces]]`。**不要直接沿用仓库中已有的 KV ID**，否则无法绑定到你自己的 Cloudflare 账号。

### 3. 设置管理密码和外部地址

```bash
npx wrangler secret put ADMIN_TOKEN
```

同时把 `wrangler.toml` 中的 `WORKER_BASE_URL` 改成你的 Worker 或可公开访问的自定义域名。该地址会写入需要由客户端访问的代理配置。

如需自定义域名，还要按自己的域名和 Zone ID 修改 `routes`，不要保留示例配置。

### 4. 部署

```bash
npm run deploy
```

Worker 使用 KV 保存配置和缓存。`wrangler.toml` 每小时触发一次定时检查，实际是否执行由管理后台设置的聚合间隔决定，默认每天一次。

**功能差异：** Worker 支持聚合、站点验活、管理后台和配置编辑；Builder 离线包导出及频道级测速仅在 Node.js / Docker 入口启用。

## 添加源并接入 TVBox

1. 打开 `/admin`，使用 `ADMIN_TOKEN` 登录。
2. 添加一个或多个 TVBox 配置 JSON 地址；也可以按需导入 JSON、直播源或 MacCMS 资源站。
3. 点击刷新，等待聚合完成。
4. 打开 `/status` 检查源数量、站点数量和失败状态。
5. 在 TVBox 的接口地址中填入：

```text
http://你的地址:5678/
```

Worker 部署则填入对应的 `https://<你的 Worker 域名>/`。

## 常用端点

| 端点 | 方法 | 说明 |
| --- | --- | --- |
| `/` | GET | 完整 TVBox 聚合配置，客户端通常填这个地址 |
| `/index.json` | GET | 下载完整配置 JSON |
| `/live-config` | GET | 输出纯直播 TXT 配置 |
| `/live.json` | GET | 下载仅含 `lives` 的 JSON |
| `/status` | GET | 状态监控页面 |
| `/status-data` | GET | 状态统计 JSON |
| `/source-status` | GET | 上游源健康状态 |
| `/admin` | GET | 管理后台 |
| `/admin/config-editor` | GET | 可视化配置编辑器 |
| `/builder` | GET | 配置构建器，仅 Node.js / Docker |
| `/refresh` | POST | 手动执行一次聚合 |
| `/version` | GET | 当前版本与提交信息 |

管理 API 使用 Bearer Token。手动刷新示例：

```bash
curl -X POST \
  -H "Authorization: Bearer 你的管理密码" \
  http://127.0.0.1:5678/refresh
```

如果设置了独立的 `REFRESH_TOKEN`，刷新接口也可使用该 Token。

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `ADMIN_TOKEN` | 无 | 管理后台和管理 API 密码，必须设置 |
| `PORT` | `5678` | Node.js / Docker 服务端口 |
| `BASE_URL` | 自动探测 | 客户端可访问的外部地址；Docker 部署应明确设置 |
| `REFRESH_TOKEN` | 空 | `/refresh` 独立 Token；留空时使用 `ADMIN_TOKEN` |
| `CRON_SCHEDULE` | `0 5 * * *` | Node.js 定时聚合 Cron，UTC 时区；后台间隔设置优先 |
| `SPEED_TIMEOUT_MS` | `5000` | 配置源抓取耗时筛选阈值，毫秒 |
| `SITE_TIMEOUT_MS` | `3000` | 站点 API 验活超时，毫秒 |
| `FETCH_TIMEOUT_MS` | `5000` | 抓取上游配置和直播内容的超时，毫秒 |
| `DATA_DIR` | `./data` | Node.js 数据目录 |
| `WORKER_BASE_URL` | 空 | Worker 的外部访问地址，用于代理 URL 改写 |

自动导入为可选功能，相关变量包括 `SCRAPE_SOURCE_URL`、`SCRAPE_SOURCE_REFERER`、`MACCMS_API_URL`、`MACCMS_AES_KEY` 和 `MACCMS_AES_IV`。不需要自动抓取时无需配置。

## 安全与使用说明

- 不要使用 Compose 示例中的默认 `changeme`，也不要把管理密码提交到仓库。
- `/`、`/index.json` 和直播配置是客户端读取端点，默认不要求管理认证；公网部署前应确认输出内容可以公开。
- 第三方配置可能失效、变动或包含不可用内容，验活和缓存不能保证所有站点始终正常。
- 请仅聚合你有权访问和分发的内容，并遵守来源服务条款及当地法律法规。

## 开发与测试

```bash
npm install
npm run build:node  # 构建 Node.js 服务
npm test            # 运行测试
npm run dev:cf      # 本地启动 Worker 开发环境
```

## License

[MIT](LICENSE)
