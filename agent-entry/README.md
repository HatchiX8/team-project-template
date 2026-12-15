# Agent 入口設定

本目錄集中設定專案使用的團隊 Agent、個人助理和個人 Skill。

| 何時使用 | 設定範例 | 本機設定 |
| --- | --- | --- |
| 專案角色、角色延續、團隊 Skills | [團隊 Agent 範例] | `team-entry.md` |
| 選用個人助理處理一般問答 | [個人助理範例] | `personal-entry.md` |
| 指定個人 Skills | [個人 Skill 範例] | `personal-skill-entry.md` |

在 repository 根目錄複製需要的範例，並填入實際路徑。

```powershell
Copy-Item -LiteralPath 'agent-entry/team-entry.example.md' -Destination 'agent-entry/team-entry.md'
Copy-Item -LiteralPath 'agent-entry/personal-entry.example.md' -Destination 'agent-entry/personal-entry.md'
Copy-Item -LiteralPath 'agent-entry/personal-skill-entry.example.md' -Destination 'agent-entry/personal-skill-entry.md'
```

團隊入口填寫外部規則目錄，個人入口填寫個人 Workflow 的入口檔，個人 Skill 入口填寫 Skill 根目錄。若已有舊本機設定，可將舊目錄中的 `entry.md` 和 `skill-entry.md` 分別移到表中的個人入口位置並改名。

Git 追蹤 `.example.md` 範例，忽略三個本機設定檔。載入順序與失敗處理見 [AGENTS.md]。

[團隊 Agent 範例]: team-entry.example.md
[個人助理範例]: personal-entry.example.md
[個人 Skill 範例]: personal-skill-entry.example.md
[AGENTS.md]: ../AGENTS.md
