# EP09 拆开一张 RPG 地图 · 机制与版本核查表

查证方式（2026-11-29）：**Minecraft Wiki（minecraft.wiki）原文**（`?action=raw` 取页面源码，看"History"表里的版本号和开发版号、条目正文的字段说明），版本列表取自 **misode/mcmeta**（从游戏文件生成的数据）。
画面上出现的命令一律按 **Java 版 26.3**（2026-09-15 发布，mcmeta `versions/data.json`）的写法；版本号指 Java 版。
地图"灰烬王冠"是本片原创的演示地图，地图里的具体数值（攻击力 +9、Boss 300 血等）是我们设定的，旁白里不说成"原版就是这样"。

| # | 说法 | 出处（Wiki 页面 · 位置） | 置信度 |
|---|------|------|--------|
| 1 | 冒险模式在 Java 版 **1.3.1** 加入（开发版 12w22a），通过命令进入 | Adventure · History："1.3.1 dev=12w22a Added Adventure mode, accessible through commands" | 高 |
| 2 | 冒险模式下方块不能随手破坏；物品上的 `can_break` / `can_place_on` 决定能挖 / 能放什么；**1.20.5** 用这两个**数据组件**取代了旧的 `CanDestroy` / `CanPlaceOn` NBT 标签 | Adventure · History 1.20.5（24w09a）；Data component format · can_break（例：`give @s netherite_pickaxe[can_break={blocks:[...]}]`） | 高 |
| 3 | 命令方块 **1.4.2** 加入（12w32a）；1.6.1 起生存模式挖不掉 | Command Block · History | 高 |
| 4 | 记分板 **1.5** 加入（13w04a）；计分项可以显示在侧栏（sidebar） | Scoreboard · History、Display slots | 高 |
| 5 | `dummy` 类型的分数**只能被命令改**，游戏不会自动改；用来存整数状态 | Scoreboard · Criteria 表 | 高 |
| 6 | `/trigger` **1.8** 加入（14w06a）：让**非管理员玩家**在严格控制下改**自己**的 trigger 类分数；必须先被"启用"（`scoreboard players enable`），用一次就取消启用 | Commands/trigger 正文："Allows non-operator players to modify their own scoreboard objectives under tightly controlled conditions"、"un-enables the objective for this player" | 高 |
| 7 | `/tellraw` 1.7.2 加入；可点击文字的 `run_command`：**相当于玩家自己在聊天栏输入这条命令**（所以地图用 /trigger）；1.21.5 起文本组件改用 SNBT（`click_event`） | Commands/tellraw · History；Text component format · run_command | 高 |
| 8 | **对话框（dialog）1.21.6 加入**（25w20a），`/dialog show <玩家> <对话框>`；按钮可以执行命令（`run_command`） | Dialog · History；Commands/dialog | 高 |
| 9 | 生物 NBT：`NoAI`（关掉 AI，不会动、也不会掉落）、`Invulnerable`（不受伤害）、`Silent`（静音）、`CustomName` | Entity format/Mob、Entity format/Entity | 高 |
| 10 | **展示实体**（方块展示、物品展示、文本展示）**1.19.4** 加入（23w06a），**没有碰撞箱**；部分属性可以平滑插值（动画） | Display · History、正文 | 高 |
| 11 | **交互实体** 1.19.4 加入（23w07a）：看不见、打不死、大小可设，记录**最后左键 / 右键它的玩家**和时间，给地图作者用 | Interaction · 正文、History | 高 |
| 12 | 物品**数据组件** 1.20.5 加入（24w09a），取代物品的 `tag` NBT；`custom_name`、`lore`、`attribute_modifiers`、`enchantment_glint_override` 都是组件 | Data component format · History、各组件条目 | 高 |
| 13 | 属性与修饰符 1.6.1 加入（13w16a）；**1.21.2 去掉了 `generic.` 前缀**（现在写 `attack_damage`、`max_health`、`scale`）；`scale`（体型）1.20.5 加入 | Attribute · History | 高 |
| 14 | 最大生命值属性默认 20；僵尸 20 点生命 | Attribute · Max Health；Zombie · 信息框 | 高 |
| 15 | `/execute` 在 **1.13**（17w45a）被整个重写成现在这种一节一节往后接的写法；`execute if entity`、`if score`、`store result` | Commands/execute · History | 高 |
| 16 | `/spawnpoint` 1.4.2 加入（12w32a） | Commands/spawnpoint · History | 高 |
| 17 | `/summon` 1.7.2 加入（13w36a）；生物 NBT 的 `attributes` 列表（`id` + `base`） | Commands/summon · History；Entity format/Mob | 高 |
| 18 | **屏障** 1.8 加入（14w05a）：放下后完全看不见；创造模式手里拿着屏障时才显示 | Barrier · 正文、History（14w06b） | 高 |
| 19 | **战利品表** 1.9 加入（15w43a）；世界里生成的箱子都改用战利品表；箱子的 `LootTable` 标签：**打开时才生成内容**，生成后标签删掉 | Loot table · History；Chest · History；Entity format/Lootable | 高 |
| 20 | 容器的 `lock`（锁）：一个物品条件，**主手拿着符合条件的物品才能打开**，否则播放音效并在动作栏提示；可以按名字等组件匹配（例：`lock={components:{"minecraft:custom_name":"Furnace Key"}}`） | Data component format/lock；Entity format/Lockable；Data component format · lock 例 2 | 高 |
| 21 | **函数** 1.12 加入；**1.13 数据包**加入（17w43a），函数搬进数据包；`#minecraft:tick` 标签里的函数每刻运行；1.21 起文件夹叫 `function`（原来 `functions`） | Function (Java Edition) · History；Data pack · History | 高 |
| 22 | 游戏固定**每秒 20 刻**，一刻 0.05 秒（50 毫秒） | Tick · 正文 | 高 |
| 23 | `/bossbar` **1.13** 加入（18w05a）：`bossbar add`、`set … max / value / color / style / players`；样式有 progress、notched_6/10/12/20 | Commands/bossbar | 高 |
| 24 | `execute store result bossbar <id> value` 可以把一个数存进血条的当前值 | Commands/execute（store 子命令） | 高 |
| 25 | `/damage` **1.19.4** 加入（23w06a）：`damage <目标> <数值> [伤害类型] [by <来源实体>]` | Commands/damage · History、语法 | 高 |
| 26 | `/particle` 1.8 加入（14w04a）；`/playsound` 1.6.1；`/title` 1.8（14w20a） | 各命令页 · History | 高 |
| 27 | Java 版 26.3 于 2026-09-15 发布（当前正式版；26.4 在预发布） | misode/mcmeta `summary/versions/data.json` | 高 |
