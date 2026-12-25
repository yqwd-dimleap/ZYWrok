# =============================================================
# Codex 全自动模式独立入口
# 用途：需要 Codex 自主执行文件操作（生成/修改/删除）时运行本脚本
# 特性：加载 autofull profile（-p autofull），不再逐条请求人工审批
#       文件系统/网络完全放开（-s danger-full-access 已在 profile 内）
# ⚠ 安全约束：仅当用户明确下达「全自动执行」指令时，才运行本脚本。
#   日常「先列方案-确认」工作请用普通 codex 会话，不要运行本脚本。
# =============================================================

$ProjectRoot = "D:\work\cocoscreator\Duizhan\ZhangYunWork"
$CodexExe = "C:\Users\Administrator\AppData\Local\OpenAI\Codex\bin\45e19b7046936a1c\codex.exe"

Write-Host "==> 启动 Codex 全自动模式（工作目录: $ProjectRoot）" -ForegroundColor Yellow
& $CodexExe -p autofull -C $ProjectRoot
