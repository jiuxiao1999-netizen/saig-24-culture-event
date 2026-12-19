# SAIG #24 飞书提交文案

**作品名**　墨以文化 · 文化活动策划和报名助手（T04）

**项目简介**　面向武汉江岸小型文化活动，输入主题、时间、地点与预算即可生成执行表、分工、风险预案及四平台宣传文案。海报附报名二维码，参与者同意用途后领取电子凭证、签到并评价。主办方可模拟发送提醒、导出一页小结，活动结束后销毁报名隐私数据。

**在线体验**　https://culture.wcy0926lzy.com/

**手机报名**　https://culture.wcy0926lzy.com/signup/ja-9a91d150

**公开源码**　https://github.com/jiuxiao1999-netizen/saig-24-culture-event

**版本下载**　https://github.com/jiuxiao1999-netizen/saig-24-culture-event/releases/tag/v1.0.0

**技术与协作**　Bun + SQLite 七表 + 原生网页。按任务分工，Codex 70% 开发联调，Claude 10% 体验与文案复核，Antigravity 20% 统筹验收。运行期使用本地规则，无需模型服务。

**验证**　本地演示与指定样例独立黑盒复验 100/100，策划 35、报名提醒 30、海报 20、小结说明 15。报名隐私及工程新规 7/7 通过。演示未接真实短信及主办方登录，请使用虚构资料。

**附件**　deliverables 下含一页交付说明 PDF、终版截图与完整样例。安装 Bun 后运行 ./start.sh 可离线演示。
