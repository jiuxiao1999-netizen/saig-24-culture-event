# SAIG #24 飞书提交文案

**作品名**　墨以文化 · 文化活动策划和报名助手（T04）

**项目简介**　面向武汉江岸小型文化活动，输入主题、时间、地点与预算即可生成执行表、分工、风险预案及四平台宣传文案。三种商业海报支持满版横竖构图，附报名二维码，参与者同意用途后领取电子凭证、签到并评价。主办方可模拟发送提醒、导出一页小结，活动结束后销毁报名隐私数据。

**在线体验**　https://culture.wcy0926lzy.com/

**手机报名**　https://culture.wcy0926lzy.com/signup/ja-9a91d150

**公开源码**　https://github.com/jiuxiao1999-netizen/saig-24-culture-event

**版本下载**　https://github.com/jiuxiao1999-netizen/saig-24-culture-event/releases/tag/v1.2.0

**技术与协作**　Bun + SQLite 七表 + 原生网页。按任务分工，Codex 70% 开发联调，Claude 10% 体验与文案复核，Antigravity 20% 统筹验收。DeepSeek 定制策划与四平台文案，Nano Banana 3 绘制主视觉。未配置模型、限流或服务异常时自动回退本地规则和矢量海报。

**验证**　离线接口回归通过，五张公网导出海报均经 Swift Core Image 解码确认报名链接。演示未接真实短信及主办方登录，请使用虚构资料。

**附件**　deliverables 下含一页交付说明 PDF、终版截图与完整样例。安装 Bun 后运行 ./start.sh 可离线演示。

**公开 ZIP**　https://github.com/jiuxiao1999-netizen/saig-24-culture-event/releases/download/v1.2.0/saig-24-v1.2.0.zip
