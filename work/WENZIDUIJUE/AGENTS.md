# AGENTS.md

> 本文件为本项目全局规则：处理任何需求前必须先读取并遵守。
> 规则存在冲突时，以「一、Codex 命令规则」为准。

## 一、Codex 命令规则（最高优先级）

当前 Codex 会话内直接执行任务：文件修改、命令执行、检查均在本会话内完成；禁止在本会话内递归调用 `codex exec` / `codex --full-auto` 启动新的 Codex 子会话（会无限嵌套导致任务中断）。`codex` 命令行仅供你在终端手动使用。

1. 工作区锁定当前 Cocos Creator 项目根目录：`D:\work\cocoscreator\Duizhan\ZhangYunWork`。
2. 禁读禁改 `library/`、`temp/`、`build/`、`node_modules/`。
3. 单文件修改优先用 `codex exec "修改 <文件>：<指令>"`。
4. 批量机械任务直接用 `codex exec "<任务>"`。
5. 复杂多文件任务先 `/plan` 再 `/code`。
6. 预览改动用 `codex exec review --uncommitted`（审查未提交改动）。
7. 确认生效以 `codex exec` 改动结果为准；回滚已跟踪文件用 `git checkout -- <文件>`。
8. 加载指定上下文用 `/context add assets/scripts/[模块]`。
9. 长会话压缩用 `/compact`，清空用 `/context clear`。
10. 代码审查用 `codex review`，导出报告用 `/share file 路径`。
11. 只读安全模式启动 `codex --sandbox read-only`。
12. 低风险批量全自动 `codex --full-auto "<任务>"`。
13. 生成 Cocos 脚本必须带 `@ccclass`；禁止通过 `@property` 挂载 Node、Component 等对象引用。
14. 事件监听必须配 `onDestroy` 里的 `off` 清理。
15. 资源加载必须带释放逻辑，防泄漏。
16. 禁止直接修改 `.scene` 资源文件（内部为 JSON 结构文本，统一通过 Cocos Creator 编辑器操作）。
17. 代码禁用 `any`，全量 TypeScript 类型安全。
18. 输出直接给可运行代码和命令，无多余铺垫；改动文件与关键位置清单属必要信息。

## 二、全局工作规则

1. **不得私自添加兜底判断和备份文件**
   不得私自添加兜底判断（fallback）和备份文件。确有必要的，须事先说明原因并取得同意。

2. **只做逻辑异常/报错检查**
   需求完成后只检查代码逻辑是否存在异常或报错；不得私自检查整个项目运行，也不得启动项目自行验证。

3. **按用户指定范围分析**
   用户明确指定文件时，只读取该文件和它直接引用的相关代码（统一用 Node 的 `fs.readFileSync` + UTF-8 读取）；不得扫描整个项目、无关目录或启动项目。

4. **修改/新增文件需列明改动位置**
   列出改动文件完整路径，并在改动后指出具体修改/新增位置（文件路径 + 关键行号或函数名）。
   脚本统一用「@脚本名」方式并附 VSCode 跳转链接：`[文件路径:行号](file:///绝对路径:行号)`。

5. **git 仅作查找与安全网**
   已跟踪文件用 `git grep` / `git log -S` 查找，未跟踪文件用 `rg` 补齐；改前用 `git status` 了解上下文；改动的保留与回滚以 `codex exec review --uncommitted`（审查）与 `git checkout -- <文件>`（回滚）为准。

6. **类型定义位置（enum / interface）**
   在对应 `XXModel` 脚本中：`enum` 必须放在 `class` 定义上方、`import` 语句下方；`interface` 必须放在 `class` 定义底部。

7. **const / 常量数据定义位置**
   新建 `const` 关键字数据（常量/配置表、非逻辑数据）必须放在 `class` 定义上方、`enum` 定义下方（顺序：import → enum → const → class），与 enum/interface 位置规则保持一致。

8. **例行执行流程**
   先 `git status` + 用 Node 读目标文件及它直接引用的相关代码，不读无关文件；再按 Codex 命令规则处理（exec / plan+code）；改完用 `codex exec review --uncommitted` 核对逻辑与报错，回滚用 `git checkout -- <文件>`；最后汇报改动位置。
   Codex 命令未覆盖的需求，先列出最小范围方案，确认后执行。

9. **禁止创建系统级配置文件**
   不得创建或修改 PowerShell profile、系统环境变量、执行策略、注册表等系统级配置。

10. **全程使用中文输出**
   处理任务时必须用中文回答用户，并用中文描述当前操作、进度、检查项与结果；代码、命令、路径、报错原文、文件名等技术内容可保留原文，但不得用英文描述操作过程或结论。

11. **禁止自动压缩上下文**
   未经用户明确命令，不得自动执行上下文压缩；如判断确有必要压缩，必须先向用户说明原因，并取得用户明确同意后才能执行。

## 三、Cocos Creator 项目规范

### 3.1 项目结构认知
- 脚本：`assets/**/*.ts`，由 Cocos Creator 3.8.x 编译（TypeScript）。
- `.scene` / `.prefab` 为 JSON 结构文本，`.meta` 记录 uuid；`.scene` 禁止直接修改，`.prefab` 可按方案修改，均需注意 uuid 引用。
- 资源移动/删除会牵动 uuid 引用，务必谨慎。

### 3.2 编辑器环境
- 本机 Cocos Creator 3.8.8 无可用 MCP 端点（7456 为预览端口，非 MCP），不尝试连接。

### 3.3 查找与定位
- 已跟踪文件：`git grep <关键字>` / `git log -S <关键字>`。
- 未跟踪文件：`rg "<关键字>"` 补齐，避免漏检。
- uuid 引用定位：已跟踪用 `git grep <uuid>`，未跟踪用 `rg "<uuid>"`，范围限定 `.scene/.prefab/.meta/.ts`。

### 3.4 预制体与脚本规范（强制）

#### 3.4.1 继承 BaseView 的预制体必须有 up / center / down 三个子节点
- 任何挂载了继承 `assets/script/Base/BaseView.ts` 脚本的 prefab，根节点下必须有 `up`、`center`、`down` 三个直接子节点，不得省略、不得改名。
- 适配规则：`up` 顶部适配，`down` 底部适配，`center` 存放无需适配的节点。
- 节点名必须是纯 ASCII，禁止夹带不可见字符（U+200C、U+200B、U+FEFF）；新建或改名后必须用 `rg` 确认。
- 预制体新建/修改可通过 Cocos Creator 编辑器完成，也可按方案直接处理 `.prefab`。

#### 3.4.2 新建脚本/预制体按功能归目录
- 按功能放到对应模块目录（例：game 相关 → `assets/fenbao1/game/`）。
- 模块内按类型分子目录：资源 → `image`，JSON → `json`，预制体 → `prefab`，脚本 → `script`，骨骼动画 → `spine`。
- 目标子目录不存在时必须新建，不得随意乱放。

#### 3.4.3 命名格式
- prefab 名与挂载脚本名相同。
- 界面类：`UIXX`，继承 `assets/script/Base/BaseView.ts`。
- 逻辑处理类：`XXModel`，继承 `assets/script/Base/BaseModel.ts`。
- 单独 item：`XXItem`，通过 `assets/script/Message/ObjectPool.ts` 的方式加载与回收。

#### 3.4.4 结构体统一用 interface
- 数据结构一律用 `interface` 定义，禁止在 class 内部再定义 class。
- 示例：`assets/fenbao1/game/script/GameModel.ts` 中的 `MyPawn` 必须定义为 interface。

#### 3.4.5 继承 BaseModel 的类统一走 Self() 单例
- 所有继承 `assets/script/Base/BaseModel.ts` 的类，调用一律用 `XXModel.Self()`，禁止私自 `new XXModel()`。

#### 3.4.6 禁止通过 `@property` 挂载对象引用
- 禁止通过 `@property` 在编辑器中挂载 `Node`、`Component` 等对象引用。
- 必须在 `onLoad()` 中使用 `find()` 或 `node.getChildByName()` 按节点名称查找对象。
- 修改脚本删除对象属性后，必须同步清理预制体中对应的旧序列化字段。

### 3.5 逻辑方法归属（强制）
- 禁止在模块级创建 `export function XX(): ...` 形式的导出函数。
- 所有业务逻辑方法必须写在对应的 `XXModel` 类内部，外部调用统一用 `XXModel.Self().方法名()`。
- 允许保留：`interface` 类型定义、`export const` 常量/配置表等非逻辑数据。
- `Self()` 内部通过 `new XXModel()` 实例化，Model 字段初始化不得调用 `XXModel.Self()`，应使用 `this.方法名()`。

## 四、执行效率规范（强制）

### 4.1 统一使用 Node 作为命令执行层
- 优先 Codex 命令；Codex 命令不覆盖的命令执行、文件读写、文本处理、JSON/prefab/meta/scene 分析、批量处理，统一通过 Node 完成。
- 外部命令由 Node 通过 `child_process.spawnSync` / `spawn` 调用：必须使用参数数组、设置 `shell: false`、显式 UTF-8 编码、直接传 `cwd`。
- 中文路径、包含引号的内容、多行命令，必须用 Node 脚本处理。
- 禁止使用：`cmd /c`、长 `node -e` 参数形式、PowerShell 拼接复杂命令字符串、`shell: true`。
- PowerShell 仅用于启动 Node / Codex 命令，不承载业务逻辑。
- 外部命令失败时检查 `error`、`status`、`stderr`，不得原样重复重试。

### 4.2 自查合并为一条命令
- 需求完成后的逻辑/语法自查，合并为一条命令输出全部检查项。
- 命令失败时先修正命令本身，不得对同一条失败命令反复原样重试。

### 4.3 不重复读取同一文件
- 同一轮任务中已读取的文件内容直接复用，仅在文件被修改后重新读取。

### 4.4 大文件用 Node 处理
- 读取 `.ts/.json/.prefab/.meta/.scene` 等文本文件统一用 Node（`fs.readFileSync` + UTF-8）。
- 大体积文件用 Node Buffer 单次读入后扫描，禁止 PowerShell 逐字节循环；扫描输出必须限量。

### 4.5 动手前核对路径
- 目标目录与项目结构不符或存在歧义时先确认，不得凭推断建目录。
- 批量删除/清理前，必须先打印并校验绝对路径与预期一致。

### 4.6 减少冗余调用
- 一次调用完成一件事，避免无意义的并行调用与重复探测；同一信息只探测一次并复用。

### 4.7 命令调用规范（防中断核心）

角色分工（谁干什么）：
- 当前 Codex 会话是唯一执行体：文件修改、命令执行、检查均在本会话内完成，不启动子会话。
- Node：文件读写、文本/JSON/prefab/meta/scene 处理、复杂逻辑。
- git / rg：查找与定位（git 管已跟踪文件，rg 补未跟踪文件）。
- PowerShell：仅作为启动 shell 运行上述命令，不承载业务逻辑。

铁律（违反必中断）：
1. 本会话内禁止递归调用 "codex exec" / "codex cli" / "codex --full-auto"（会无限嵌套卡死）。
2. 一律使用 PowerShell；禁止 bash、禁止 "cmd /c"。
3. 禁止超长 "node -e"：只放单行短逻辑。
4. 禁止在 PowerShell 中拼接超长命令字符串。
5. 禁止一次读取/打印大文件全文（必须限量或分段）。
6. 一次调用只做一件事（承接 4.6）。
7. 禁止用一次长内联/here-string 承载整份大段脚本再落盘的方式写文件（极易触发策略拦截）；复杂的文件写入一律拆成短命令、单条 node -e 只做一处锚点替换。

引号纪律（PowerShell 下跑 node 的稳定写法）：
- 外层用双引号包裹命令：`node -e "..."`；内部一律用单引号。
- 外层一律双引号包裹；内部一律单引号。
- 代码中含反引号 `` 一律用 `String.fromCharCode(96)` 生成，不得直接混写。
- 禁止单引号内再套单引号。
- 中文路径用正斜杠 `/` 或双反斜杠 \\。

命令选择对照表：
| 场景 | 用 | 不用 |
| 查找已跟踪文件 | "git grep" / "git status" / "git log -S" | 全库 rg |
| 搜索未跟踪/全库 | "rg" | — |
| 读取单文件 | 短 "node -e" | PowerShell "Get-Content" |
| 复杂/批量/JSON 解析 | 拆步或临时 .js 脚本 | 长内联 |
| 回滚 | "git checkout -- <文件>" | — |

大段内容写盘纪律（承接铁律 7）：
- 改文件时优先用短命令单点替换（每条 node -e 只改一处锚点），禁止为省事一次性写入整份文件。
- 命令失败先检查引号纪律与转义再改，禁止对同一命令原样重复重试。
- 拼多行内容时换行用 String.fromCharCode(10) 拼接，不得直接写 \\n 字面量。

临时脚本（允许，用完即删）：
- 复杂逻辑接受两种方式：拆多个小步骤（每步一个短命令），或写临时 ".js" 到 Temp 目录执行。
- 临时脚本用后必须立即删除，不留在项目内。

输出纪律（防会话撑爆）：
- 大文件只打印行数、匹配数、前 N 条、行号区间。
- 会话日志/JSONL 只读关键行段（按关键词定位后取区间）。
- 命令结果超长时截断输出。
