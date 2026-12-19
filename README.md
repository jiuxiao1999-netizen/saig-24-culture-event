# 墨以文化 · 江岸活动工作台 v1.2.0

SAIG #24 · T04 文化活动策划和报名助手。面向武汉江岸的小型文化活动，主办方从一份活动信息生成执行表、预算、宣传文案、海报和报名入口，活动后回收匿名反馈与小结。

- 线上演示 <https://culture.wcy0926lzy.com/>
- 公开仓库 <https://github.com/jiuxiao1999-netizen/saig-24-culture-event>
- [样例报名页](https://culture.wcy0926lzy.com/signup/ja-9a91d150) · [v1.2.0 下载](https://github.com/jiuxiao1999-netizen/saig-24-culture-event/releases/tag/v1.2.0)
- [一页交付说明](deliverables/ONE_PAGE_GUIDE.md) · [五分钟讲稿](deliverables/DEMO_SCRIPT_5MIN.md) · [更新记录](CHANGELOG.md)

## 本地启动

在项目根目录运行，使用 Bun 1.4.5 验证。无需安装 npm 包、配置密钥或连接外网。

```sh
./start.sh
# 或指定测试库
HOST=127.0.0.1 PORT=8764 DB_PATH=./data/rehearsal.db DEMO_FALLBACK=1 ./start.sh
```

访问 <http://127.0.0.1:8764/>，Ctrl+C 停止。脚本优先使用本地工具箱，也可设 `BUN_BIN` 或从 PATH 选择 Bun。默认库为 `./data/culture.db`。空库初始化一次，已有库保留原样。DeepSeek 定制策划与四平台文案，Nano Banana 3 绘制主视觉。未配置模型、限流或服务异常时自动回退本地规则和矢量海报。

服务端通过环境注入 DEEPSEEK_API_KEY 和 GEMINI_API_KEY，可选 DEEPSEEK_BASE_URL、DEEPSEEK_MODEL、GEMINI_BASE_URL、GEMINI_IMAGE_MODEL。策划请求只发活动字段，绘图只发主题和地点。请勿在活动字段中填写个人信息。报名数据不发送给模型。两个引擎共享每 IP 每分钟 30 次、每日 300 次上限，每日计数保存在 SQLite。反向代理应覆盖真实 IP 头。预置图随包提供，其他底图按活动与画风缓存在数据库旁的 poster-cache。健康接口显示配置状态，实际策划来源见 ai_engine。

空库包含「黎黄陂路老建筑漫步与手绘沙龙」，日期按初始化当日的北京时间往后 14 天。8 条虚构报名中 6 人签到、5 人评分，24 条提醒供演示。新建活动可选「吉庆街非遗汉剧夜游体验」与「汉口江滩长江诗词灯影市集」。演示销毁建议使用新活动，以免永久关闭样例。

## 目录与数据

- `frontend/` 提供主办方工作台、独立报名页和共用 CSS、JS。主题偏好与工作台当前活动编号保存在浏览器本地，凭证与报名资料不进本地存储。
- `backend/server.ts` 使用 Bun.serve，同源提供静态资源和 JSON 接口。`planner.ts` 按主题选用本地策划规则并校验预算，`db.ts` 管理事务与到期处理，`poster.ts` 与 `qr.ts` 在本地生成原创 SVG 和二维码。PNG 由浏览器 Canvas 从同一张 SVG 等尺寸绘制。
- `tests/` 自动创建临时库并回收子进程。`deliverables/` 提供路演与操作材料。

SQLite 共 7 表，使用 WAL、外键和 secure_delete。活动为数据隔离单位，报名、审核与策划均绑定当前活动。

| 表 | 用途 |
|---|---|
| events | 主题、时间、名额、预算上限、报名短名及销毁时间 |
| plan_items | 按活动和栏目存放时间表、预算、物料、分工、预案、亮点、文案与实支 |
| registrations | 同意记录、单活动手机号去重、电子凭证摘要、签到、星级与反馈 |
| reminders | 报名记录关联三个阶段，保存计划时间、状态和模拟发送时间 |
| privacy_audits | 同意、签到、评价、发送、销毁与文案检查时间线 |
| ad_law_checks | 文案替换计数与检查时间，不记录命中的原文 |
| settings | 数据版本设置 |

## 接口速查

工作台前缀为 `/api/events/:id`，报名接口前缀为 `/api/public/events/:slug`。

| 方法与路径 | 功能 |
|---|---|
| GET /api/health · GET/POST /api/events | 健康检查、列表、新建 |
| GET/PATCH /api/events/:id · POST /regenerate | 详情、微调保存、重新策划 |
| GET /qr.svg · GET /poster.svg?template=2&orientation=landscape | 报名二维码与海报。模板 0 美术馆特展、1 汉口复古电影、2 新中式摩登，默认竖版 |
| GET /registrations · GET /reminders · POST /reminders/send-due | 脱敏名单、队列、提前模拟发送所有待发提醒 |
| POST /summary · GET /summary.md | 实时小结与 Markdown 下载 |
| POST /purge-privacy · GET /audits | 结束活动并匿名化、审计记录 |
| GET /api/public/events/:slug | 仅公开报名所需信息 |
| POST /register · POST /checkin · POST /feedback（报名接口） | 同意后领取 ticket_code，凭码签到，再提交 1–5 星反馈 |

新建字段为 `theme, location, start_time, capacity, budget_limit, audience, style`。时间示例 `2027-06-20T14:00`，采用北京时间，时长固定 180 分钟。金额按整元输入。PATCH 可提交 `{plan}` 或单独提交 `{expenses}` 实支数组。策划分配与实支分别校验上限，未登记实支时仅展示预计结余。宣传用语规则覆盖常见极限词，发布前仍需人工审稿。

## 隐私与演示边界

1. 报名提交 `name, phone, notes, consent_accepted`，最后一项必须为布尔 true。每活动独立去重。联系方式仅用于本次报名和会前提醒，无明文导出。凭证只在注册响应提供，用户自行保存。
2. 确认提醒当场记为已模拟发送，另两条为会前 24 小时、2 小时。按钮可提前模拟全部待发任务。送达率按模拟已发数除以全部任务数计算，含已取消任务。未接短信运营商。
3. 服务运行时每 15 秒、请求时及启动时检查过期活动。停机时的到期数据在下次启动清理。手动结束或到期后清空联系方式、备注和反馈原文，姓名替换为编号，未发任务取消并写入审计。保留不可还原的随机凭证摘要供已签到者匿名评价，仅展示白名单中命中的无身份反馈片段。清理针对当前数据库，不处理外部备份。
4. 当前版本仅供演示，请勿提交真实个人信息，主办方接口未接账号认证。正式收集信息前应在入口为工作台及管理 API 配置认证和权限隔离，限制数据库访问，保留原始 Host 并配置 HTTPS。报名网址由当前站点生成，正式域名强制 HTTPS。`127.0.0.1` 仅适合同机访问，真机扫码需可访问的地址。线上已部署，真机验收待验证。

## 本地验证

测试前保持 8764 空闲。测试仅使用临时数据库，退出时由 macOS 废纸篓回收。

```sh
bun tests/test_api.ts
node tests/e2e_browser.mjs
```

浏览器测试借用同级 `../order-26-event-planner/node_modules/playwright-core` 及已安装的 Chrome，另用 Swift / Core Image 独立解码 6 张 PNG。开发测试工具不参与服务运行。测试生成的单页 A4 仅在内存校验。[交付 PDF](deliverables/SAIG_24_文化活动策划和报名助手_一页交付说明.pdf)、[线上截图](deliverables/screenshots/)与[样例](deliverables/sample/)已收录。

## 协作与技术来源

按项目任务书列示 AI 协作分工比例，非实测工时。

| 协作工具 | 比例 | 规划职责 |
|---|---:|---|
| Codex GPT-6.3-Astra | 70% | 应用开发、接口、数据与联调测试 |
| Claude | 10% | 体验及合规文案复核 |
| Antigravity Gemini 4 | 20% | 需求拆分、交付统筹与验收 |

运行期参考 [Bun HTTP](https://bun.sh/docs/runtime/http/server)、[bun:sqlite](https://bun.sh/docs/api/sqlite)、[SQLite WAL](https://sqlite.org/wal.html)。开发及录制参考 [Playwright Page](https://playwright.dev/docs/api/class-page)、[FFmpeg 文档](https://ffmpeg.org/documentation.html)。
