# LovisMind 账号与书库访问

公开首页提供登录与注册入口。书库、章节正文、导航数据和站内附件由 Pages Worker 校验登录会话。公开源码及历史公开部署遵循各自的访问设置。

密码规则为 6–128 个字符。降低哈希参数后，预览登录 CPU 样本为 4–8ms。历史哈希迁移与实测记录见 [哈希计算降档记录](../docs/archive/hash-cost-update.md)。

## 邮箱认证

- `AUTH_MODE=email` 时，任何可接收验证码的邮箱均可注册普通账号。书库需要已绑定邮箱的有效登录会话。注册中的用户名用于站内展示，邮箱只向本人和管理员显示。前端登录与设置页面仅提供邮箱注册、邮箱登录与邮箱找回密码入口；为避免影响尚未绑定邮箱的少量既有账号，后端兼容保留 `/api/account/email` 及 `purpose=bind` 校验，不在前端界面暴露。
- `POST /api/auth/email-code` 接收 `email` 和 `purpose`（`register`、`reset` 或兼容的 `bind`）。绑定请求需要登录。注册、重置和兼容绑定分别提交至 `/api/auth/register`、`/api/auth/reset-password` 和 `/api/account/email`。验证码为六位、有效十分钟，每条最多验证五次，发送限制覆盖收件地址、IP 和发件账号。验证码以服务端密钥签名存储，更新操作在 D1 中一并验证并消费，有效验证码重置成功后撤销旧会话。
- 接口统一返回 202 表示已受理，防止暴露账号是否存在。日志中的 accepted 仅表示 163 已接受邮件。异步退信要核对原始 SMTP 阶段和状态码。若 Outlook 在 RCPT TO 返回 550，请先核对收件地址和邮箱可用性，多地址持续失败时由发件服务商核查投递策略。不要自动重试永久拒收或手动绕过邮箱验证。
- `0013_email_auth.sql` 增加可空且唯一的邮箱和验证码表。Worker 使用隐式 TLS 连接 `smtp.163.com:465`。在目标 Pages 环境配置 Secret `SMTP_163_USER`（完整 163 地址）、`SMTP_163_AUTH_CODE`（客户端授权码）和 `EMAIL_OTP_KEY`（独立的 32 字节随机值，编码为 64 位小写十六进制字符串）。地址及凭证使用受控输入配置。日志仅保留发信用途及 SMTP 阶段或状态码。
- 本地可将 `AUTH_MODE=email` 和本地测试用凭证置于已经忽略的 `.dev.vars`。独立预览项目和正式版均使用邮箱模式，分别配置发信凭证和独立签名密钥。下面的用户名、邀请码和申请流程说明供仍使用旧部署的环境参考。

## 本地运行

使用 Node.js 24，所有命令在 `project/` 执行：

```sh
npm ci
npm run types:backend
npm run db:migrate
npm run content:import
npm run admin:init
npm run build
npm run dev:full
```

访问 `http://localhost:8788/`。必须用 Pages/Workers 开发服务器才能验证鉴权；`next dev` 只适合界面调试，不提供后端。不得用纯静态服务器发布 `out/`，其中包含阅读页的预生成正文、导航数据和附件，访问保护由 `_worker.js` 执行。

`admin:init` 通过终端交互读取用户名及隐藏密码，默认只写本地 D1。只有没有任何管理员时才插入首个管理员；不会提升已有普通用户或覆盖已有管理员密码。临时 SQL 和本地数据库均已忽略。生产管理员须使用自己的独立密码，本地验收账号不会上传云端。

```sh
npm run typecheck
npm run typecheck:backend
npm run verify
npm run verify:ui
npm run test:auth
npm run benchmark:auth
```

`test:auth` 使用 Miniflare / workerd 和独立临时 D1；请先执行 `npm run build`。`verify` 检查阅读页已经预生成，并扫描受保护页面以外的 HTML、RSC 数据和浏览器代码中的抽样正文及书目介绍；它不能证明公开 GitHub 仓库保密。数学和代码样式在真实阅读页面验证。

## 数据和权限

- `users`：保留输入大小写、唯一性与登录不区分大小写的用户名，版本化 scrypt 密码哈希、昵称、理由、角色、状态和审核版本。
- `sessions`：256 位随机令牌的 SHA-256 哈希，七天过期。`__Host-` Cookie 使用 Secure、HttpOnly、SameSite=Lax；不会存入 localStorage。
- `invites`：新邀请码为 6 位大写字母与数字（不分组，排除 0、1、I、O），接受小写输入。新短码保存带版本前缀的 HMAC-SHA-256 哈希及 AES-256-GCM 加密副本；HMAC 密钥由 `INVITE_CODE_ENCRYPTION_KEY` 的同一密钥材料经 HKDF 独立派生，与 AES 用途隔离，不新增 Secret 或数据库字段。查找同时接受旧短码和旧 64 位长码的无密钥 SHA-256 哈希，因此回填前的旧短码仍可注册。加密使用每条记录独立的 96 位随机 IV，并绑定管理编号作为附加认证数据。管理员可长期查看和复制，撤销或过期后仍可查看。旧 64 位邀请码仍有效，只有哈希的旧记录无法回显。插入用户的同一个数据库事务通过触发器验证邀请码并扣次数，失败回滚。
- `review_logs`：审核动作、操作者、内部备注。审核接口使用账号版本防止覆盖其他管理员的操作；只添加备注（状态未变）不会撤销该账号的现有会话，状态或密码变化仍会撤销。成功响应返回递增后的 `version` 与当前 `status`。
- `reset_tokens`：一次性、十五分钟有效的重置凭据哈希；签发及兑换均撤销旧会话。禁用账号时在同一数据库事务中撤销未兑换凭据，兑换的最终原子更新也拒绝 disabled 账号；pending/rejected 账号的既有重置策略不变。核实身份和安全转交由管理员完成；不发送邮件、不改变审核状态。
- `rate_limits`：D1 原子固定窗口计数；注册、登录、邀请码及重置均有限额。
- 登录先为网络和登录标识预占次数。创建会话成功时在同一批事务中分别归还本次占用，只更新原时间窗口，保留同时发生的失败计数。登录表单按 `Retry-After` 提示剩余秒数。注册和邮箱验证使用独立计数。
- `submissions`：待处理、已采用、未采用。管理员审核请求必须携带读取时的 `version`；服务端以比较交换更新并递增版本，过期版本返回 `STALE_SUBMISSION`，已被读者撤回的投稿返回 404。迁移触发器也会为旧 Worker 的更新递增版本，避免混合版本部署时静默覆盖。
- 留言发布单独采用每账号每分钟 20 条的窗口（`guestbook:v2:*`），替代旧的十分钟 5 条；其他接口的限额不变。达到限额返回 `GUESTBOOK_RATE_LIMITED` 与 `Retry-After` 秒数，前端保留草稿并显示倒计时，到期恢复发布。
- 注销账号时，本人写的回复以及没有其他人回复的根留言照旧删除；若其他读者已回复某条根留言，该根留言改为不含原用户名和正文的占位（`placeholder=1`），保留原 id、隐藏状态与回复链。占位由保留账号 `deleted-reader` 持有，该账号不能登录、不会出现在管理员账号列表，回复中的旧 @ 指向也会清除。用户主动删除自己的留言仍按原规则连同回复删除。
- `content_versions`、`content_entries`、`content_current`：按原 slug 导入完整内容和剥离正文的目录数据，导入完成后才激活版本。版本由标准化内容摘要确定；重复导入不会覆写已完成的版本。新 Worker 读取自身绑定版本，全局指针供历史部署兼容。

后端每次从 D1 主库读取会话及当前账号状态，避免读取副本延迟让已禁用会话继续使用。普通注册忽略任何客户端角色与状态字段；管理员页面和 API 均检查权限。管理员账号不允许通过普通用户管理接口禁用或重置，首管恢复需受控数据库维护。

所有修改接口要求相同 Origin、JSON 和双提交 CSRF 令牌。请求体限制 16 KiB。密码恢复为 6–128 个字符，不限制纯数字；浏览器、API 和管理员初始化共用 `lib/password-policy.ts`。新 scrypt-v2 使用原生实现和 `N=512,r=8,p=1`，保留独立随机盐；scrypt-v1 保留原参数验证。首次成功登录自动迁移，必要时用 `auth:migrate` 在本机验证并迁移。终端输入以星号反馈，长度或确认错误可重试。错误日志不记录密码或完整令牌。

CPU 优化：重复用户名注册会在执行 scrypt 前返回，最终仍依赖数据库 UNIQUE 约束处理并发；格式非法的登录用户名直接返回通用凭据错误，格式合法但不存在的用户名仍执行假密码哈希以避免用户名时序探测。正常阅读仅校验会话，查询只读取用户标识、昵称、角色和状态，不读取密码哈希与申请理由。此前单独替换原生实现没有证明足够省 CPU；本次同时降低实际计算参数并采用原生实现，线上登录 CPU 样本为 4–8ms。

## 路由与 API

| 路由 | 访问条件 |
| --- | --- |
| `/`、`/login/`、`/register/`、`/reset-password/` | 公开；重置必须另持有效凭据 |
| `/library/`、`/categories/*`、`/books/*`、`/about/`、`/guestbook/`、`/favorites/`、`/annotations/`、`/settings/` | 已通过账号 |
| `/admin/users/`、`/admin/invites/`、`/admin/submissions/`、`/admin/donations/` | 已通过管理员 |

旧 `/account/` 跳转到 `/library/`。原有书籍和章节 URL 保留；书库、分类、书页和章节在构建时预生成。Worker 校验会话和审核状态后直接返回 HTML 或导航数据。受保护页面、内容接口及附件响应不允许共享缓存。公开目录仅含通用框架代码、品牌、字体、首页装饰和收款码。

构建会记录 Next.js 分段预取地址与实际静态文件的精确映射，例如 `/about/__next.about.__PAGE__.txt` 对应 `/about/__next.about/__PAGE__.txt`。Worker 先对原始路由执行原有鉴权，再解析已记录的映射；未知路径不做猜测或放宽权限。这避免分段预取 404 影响页面切换。

| API | 作用 |
| --- | --- |
| `GET /api/release` | 公开返回构建提交、内容版本、就绪状态与条目数（`entries`/`expectedEntries`），无正文或账号数据 |
| `GET /api/auth/csrf` | 返回令牌并设置配套 HttpOnly Cookie |
| `POST /api/auth/email-code` | `AUTH_MODE=email` 下发送 6 位邮箱验证码（`purpose`: `register`、`reset` 或兼容 `bind`），统一返回 202 |
| `POST /api/auth/register` | 现行 `AUTH_MODE=email` 接收 `email`、`username`、`code`、`password`、`confirmPassword`（历史邀请码模式接收用户名、密码、申请理由及可选邀请码） |
| `POST /api/auth/login` | 现行邮箱密码登录（验证密码后才披露 pending/rejected/disabled 状态） |
| `POST /api/auth/logout` | 撤销当前会话 |
| `GET /api/auth/me` | 当前账号；匿名返回 user:null |
| `POST /api/auth/reset-password` | 现行使用邮箱验证码重置密码（历史模式兑换一次性 token） |
| `GET /api/account/settings` | 当前账号与功能开关；改密、注销仅当环境显式配置 `...=1` 时开启 |
| `POST /api/account/email` | 后端保留的旧账号绑定邮箱兼容接口（前端不暴露） |
| `POST /api/account/profile` | username、currentPassword；同步公开昵称并更新历史回复的 @ 指向 |
| `POST /api/account/password/verify` | currentPassword，验证成功后返回一个绑定当前会话的两分钟一次性凭据 |
| `POST /api/account/password` | challenge、password、confirmPassword。成功后撤销全部会话 |
| `POST /api/account/delete` | currentPassword；删除账号与个人数据，保留他人仍在回复的留言占位 |
| `GET /api/admin/users?status=&page=1` | 每页 30 人、总数及待审核数量。正式版返回登录邮箱和是否使用邀请码，限管理员 |
| `GET /api/admin/donations` | 每页 20 条台账，含手动关联的捎信和私有备注。传入 unlinked=1 单查未关联捎信 |
| `POST /api/admin/donations` | 新增台账，可选 submissionId，按 requestId 去重 |
| `PATCH /api/admin/donations` | 管理员提交 id、previousId、submissionId 关联或解除捎信。每条记录最多关联一封，撤回捎信保留台账 |
| `PATCH /api/admin/users/:id` | action、note、version；approve/reject/disable/enable |
| `GET /api/admin/users/:id/reviews` | 最近 100 条审核记录 |
| `POST /api/admin/users/:id/reset-credential` | 必填身份核实备注，返回一次性凭据 |
| `GET /api/admin/invites?page=1` | 历史邀请码模式接口（`AUTH_MODE=email` 下返回 404）；管理员可查看 `code:string\|null` |
| `POST /api/admin/invites` | 历史邀请码模式接口（`AUTH_MODE=email` 下返回 404） |
| `PATCH /api/admin/invites/:id` | 历史邀请码模式接口（`AUTH_MODE=email` 下返回 404） |
| `GET /api/reading-state`、`POST /api/reading-state` | 读写当前账号阅读进度、阅读历史（`history=1`）、清理旧历史与高亮 |
| `GET /api/reading-annotations`、`POST /api/reading-annotations` | 读写指定章节的私有批注 |
| `GET /api/reading-annotations/all?before=...` | 当前账号未删除的批注，首次省略 before，按 next 游标继续 |
| `GET /api/favorites`、`GET /api/favorites/status?book=...&chapter=...` | 当前账号的收藏列表及收藏状态 |
| `POST /api/favorites` | book、可选 chapter、saved；添加或取消本人收藏 |
| `GET /api/favorite-cards`、`PUT /api/favorite-cards`、`DELETE /api/favorite-cards` | 读写当前账号的知识卡片与题目收藏 |
| `GET /api/question?book=...&chapter=...&key=...&account=...` | 读取指定收藏题目的共同题干、本题与解答片段 |
| `GET /api/guestbook?before=...` | 分页读取可见留言，需已通过账号 |
| `POST /api/guestbook` | action:publish + message（1–1000 字符），或 action:delete + 本人留言 id |
| `GET /api/admin/guestbook?before=...`、`POST /api/admin/guestbook` | 管理员查看隐藏留言、执行 hide / restore |
| `GET /api/submissions?before=...&account=...`、`POST /api/submissions` | 本人投稿列表；创建和撤回必须携带页面初始化时的 `account`，与当前会话不一致时返回 `ACCOUNT_CHANGED`。创建支持 `requestId` 幂等重试 |
| `GET /api/admin/submissions?before=&status=`、`POST /api/admin/submissions` | 管理员审核；请求带 id、status、note、version，版本过期返回 `STALE_SUBMISSION` |
| `GET /api/chapter-bootstrap?book=...&chapter=...` | 已鉴权的单次章节引导接口：通过 1 次 `db.batch()` 聚合返回当前用户、阅读进度、高亮、收藏状态、收藏卡片、章节批注与 CSRF 令牌 |
| `GET /api/content/catalog` | 已鉴权的目录、简介和展示译名，无正文 |
| `GET /api/content/chapters/:book/:chapter` | 已鉴权的章节正文及译文 |
| `GET /api/content/updates` | 已鉴权的更新日志列表（`{ entries }`），供关于页「更新日志」标签按需加载 |

CSRF 调用示例：先 GET 获取 `{token}` 和 Cookie，再在同源修改请求中带 Cookie、`X-CSRF-Token: token`、`Content-Type: application/json`。前端封装位于 `lib/api.ts`。错误采用 `{code,message}`；正确密码对应非 approved 账号时另返回 `{status}`。

## 云端部署

正式项目 `lovismind`、生产分支 `main`，预览项目 `lovismind-preview`。两套环境分别绑定生产和预览 D1；Wrangler 顶层 DB 是本地占位，远端必须明确指定环境。

日常发布、预览、检查、版本配套和恢复全部以 [发布与恢复指南](../RELEASING.md) 为准。首次配置才需要迁移、密钥和首管初始化；普通内容或代码发布执行 `npm run release`。沿用现有账户套餐，不自动开通付费；历史 CPU 测量见 [哈希降档记录](../docs/archive/hash-cost-update.md)，不作为当前容量保证。

### 邀请码加密密钥与增量迁移

新环境启用可回显邀请码前，先在目标数据库执行 `0004_recoverable_invites.sql` 迁移，并为目标 Pages 项目配置 `INVITE_CODE_ENCRYPTION_KEY` Secret，再发布应用。预览和生产使用各自独立密钥；不自动发布或修改云端密钥。该值为随机 32 字节的标准 Base64 编码，通过受控本地工具生成并安全输入，不放进命令参数、Wrangler 配置或 Git。

本地将独立密钥写入已忽略的 `.dev.vars`：`INVITE_CODE_ENCRYPTION_KEY=<32 字节随机值的 Base64 编码>`，再运行 `npm run db:migrate`。数据库不存储明文，加密密钥必须备份并长期保留；随意替换或丢失会导致已有加密邀请码无法回显。密钥轮换需另做数据重加密，本次不实现轮换。缺少或无效密钥时，生成新码和读取加密记录明确返回 503；注册仍可用旧短码和旧长码的无密钥 SHA-256 查找，但已回填的 HMAC 短码需要可用密钥，否则按无效邀请拒绝（fail closed）。只有旧记录的列表读取不因缺钥失败。

管理列表仍通过原有管理员鉴权，前端仅在已鉴权页面读取明文，不存入浏览器持久存储。密码重置凭据继续仅本次展示，登录会话、CSRF 和重置令牌保持 256 位随机长度。短码生成使用唯一约束处理碰撞，最多尝试 5 次；原有注册和邀请码限流、次数、过期和撤销检查继续生效。

新短码的查找哈希为 HMAC-SHA-256。HMAC 密钥不是 AES CryptoKey，也不是直接拿原始 Secret 当 HMAC 密钥：两者都从 `INVITE_CODE_ENCRYPTION_KEY` 的 32 字节材料导入，但 HMAC 子密钥经 HKDF-SHA-256 以固定用途标签派生。新哈希带 `hmac-sha256:v1:` 前缀，未新增数据库字段。旧短码和旧 64 位长码继续按原来的无密钥 SHA-256 查找，因此发布新 Worker 后、回填完成前旧短码仍能注册；回填后旧短码只剩 HMAC 哈希。

### 旧短码哈希回填

**发布顺序**：先把包含 HMAC 查找的新 Worker 发布到目标环境并确认生产部署成功，再对同一环境执行回填。不要在新 Worker 尚未上线时回填。旧 Worker 只计算无密钥 SHA-256，回填后无法识别这些短码；回滚到旧 Worker 会破坏短码注册。需要回滚时，应恢复支持 HMAC 的 Worker 版本，或撤销并重新签发受影响的短码；本工具不提供逆向回填，也没有数据库结构回滚。

回填工具只处理仍有加密副本的短码。旧 64 位长码没有加密副本，保持 SHA-256 兼容；旧长码的 256 位随机量无法从哈希反推，保留该查找不降低实际安全性。若某条旧短码只有 SHA-256 哈希、没有可解密副本，则无法回填，继续走兼容查找；由于 6 位短码的 SHA-256 可被离线穷举，应尽快撤销并以新 Worker 重新签发。

工具从 `project/` 运行，默认只检查、不写数据库；`--apply` 才执行更新。密钥从受控文件或环境读取，只在内存中使用，不打印密钥、明文邀请码或任何 SQL 哈希：

```sh
# 检查（只读）。密钥文件可以是只含 Base64 值的文件，或含 INVITE_CODE_ENCRYPTION_KEY=... 的 .dev.vars 格式
npx tsx scripts/migrate-invite-hashes.ts --key-file=<受控密钥文件>

# 本地 D1 演练
npx tsx scripts/migrate-invite-hashes.ts --key-file=<受控密钥文件> --apply

# 预览、生产：--remote 必须同时指定 --env
npx tsx scripts/migrate-invite-hashes.ts --remote --env=preview --key-file=<受控密钥文件> --apply
npx tsx scripts/migrate-invite-hashes.ts --remote --env=production --key-file=<受控密钥文件> --apply
```

也可用 `INVITE_CODE_ENCRYPTION_KEY` 环境变量代替 `--key-file`；命令参数不接受密钥本身，避免进入 shell 历史和进程列表。工具只读取 `invites` 的编号、旧哈希和密文，先在内存中解密并验证全部可恢复记录，任何一条失败都会在写入前中止。写入使用“编号 + 旧哈希”比较交换守卫并带 `RETURNING`，被并发修改的记录不会被覆盖；可安全重复执行，已回填的记录计为已迁移。临时 SQL 与日志只写入已忽略的 `.backend-build`，尽可能限制文件权限，并在 `finally` 中删除。先跑检查和预览，确认输出后再对生产 `--apply`。

Cloudflare Secret 设置及本地文件规则见 [Pages bindings / Secrets](https://developers.cloudflare.com/pages/functions/bindings/#secrets)，加密 API 见 [Workers Web Crypto](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)。

官方参考：[Pages advanced mode](https://developers.cloudflare.com/pages/functions/advanced-mode/)、[D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/)、[Workers 限制](https://developers.cloudflare.com/workers/platform/limits/)、[Workers 费用](https://developers.cloudflare.com/workers/platform/pricing/)。

## 内容发布与维护

源文件继续由原加载器解析，不修改书名、分类、归属或编号。系统通用文案在 `lib/ui-language.ts`；目录和书目译名在 `lib/content-translations.ts`，随鉴权后的页面或内容接口下发。知识库内容变更后先构建、检查，再向目标环境导入内容并发布。

生产 D1 保留当前和上一内容版本以支持回滚，其余内容版本在私有 Google Drive 备份通过核对后清理。部署、归档和恢复步骤见 [发布指南](../RELEASING.md#内容版本备份与清理)。

`scripts/maintenance.sql` 清理过期会话、已使用/过期重置凭据和过期限流计数，不删除审核记录。手动执行时明确选择环境，例如：

```sh
npx wrangler d1 execute DB --local --file scripts/maintenance.sql
```

本地开发遇到 Windows npm 全局入口或缓存权限问题时，可用安装目录的 `npm-cli.js` 并把缓存放到 `.cache/npm`；这属于本机工具修复，不要改云端认证或把密钥写入命令参数。

## 搜索、投稿与更新公告

元数据搜索在浏览器内执行；留言板的投稿仅本人及管理员可见。账号设置中改密码和永久注销由环境开关控制（`ACCOUNT_CHANGE_PASSWORD_ENABLED=1` / `ACCOUNT_DELETE_ENABLED=1`），现已在预览和生产环境启用；新环境启用或调整口令算法时仍须先通过预览平台 CPU 测量。历史上线验收与内容公告维护见 [轻量功能说明（历史归档）](../docs/archive/lightweight-features.md)。
