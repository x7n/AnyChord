# AnyChord

中文吉他指法库。使用 Node.js 22，运行 `npm ci` 后用 `npm run dev` 打开 http://127.0.0.1:5186 。生产构建使用 `npm run build`。收藏仅存于当前浏览器的 localStorage。

运行 `npm test` 核对全部品位组合的音高集合、同音异名、横按、跨度、重复与常用指法。启动本地应用后运行 `npm run test:browser`，需已安装 Google Chrome。可通过 PREVIEW_URL 指定测试地址。

## 枚举规则

标准调弦 E2 A2 D3 G3 B3 E4，每根弦可静音、空弦或按至 十五品。保留全部和弦音，允许转位和重复音。三弦起算，强力和弦允许两弦。至少四根弦发声时可跳过一根内弦。按弦覆盖最多连续四格，最多四指与一次横按。算法按品位从低到高分配手指，检查横按下方的音与相邻指伸展，给每组品位保留一个建议。难度估算考虑品位、横按、跳弦和跨度。未模拟个体手型、拇指按弦、多重横按、替代调弦，结果未经逐个真人试弹。

## 常用与备选

默认页按 12 个根音和 21 种类型提供 2 至 4 种代表指型。shapes.js 固定开放指型、弦组和用指，按最低发声弦根音移动封闭指型。优先保留开放按法，合并同起始品和开放指型的整八度复制。用不同根音弦、音区、最高音和按法提供选择。难度仅用于排序。dim、aug、madd9 归入备选。没有使用频率数据，指号为建议。

参照 Guitar Chord 的[开放指型](https://www.guitar-chord.org/g.html)、[横按图表](https://www.guitar-chord.org/chart-barre-chords.html)、[属七](https://www.guitar-chord.org/7.html)、[六和弦](https://www.guitar-chord.org/6.html)和 [Jazz Guitar Online 的根音弦分组](https://www.jazzguitar.be/blog/wp-content/uploads/2025/12/beginners-guide-to-jazz-guitar.pdf#page=9)。例如 C 可选开放、三品 A 型、八品 E 型和十品 D 型。G 有开放与三品横按，F 有一品横按，Am 有开放与五品横按，Bm 有二品和七品横按。

原枚举保留 66,873 种完整配音。另有 60 种省五音配音，均作标注，例如 [C7](https://www.guitar-chord.org/c7.html)、[Cmaj9](https://www.guitar-chord.org/9maj.html)、[Cm9](https://www.guitar-chord.org/9-minor.html)。[C9](https://www.guitar-chord.org/c9.html) 另有五弦根音的完整配音。合计 576 条精选与备选已逐一核对音集、指号和横按。

## 乐理课堂

六阶段共 30 课，保留原有音程、同根和弦、指板移调和把位选择交互。参考 [musictheory.net 的音程和和弦课](https://www.musictheory.net/lessons/)及 [Applied Guitar Theory 的可移动指型](https://appliedguitartheory.com/lessons/caged-guitar-theory-system/)。开放 C 移高两品时，三弦与一弦从空弦移到二品。移调后的 C 型 D 与开放 D 具有相同音级集合，音区与重复音不同。选把位时同时关注低音、最高音、共同音和前后移动。所有练习为静态和声分析，无时值或音频。

## 和弦走向

14 条走向，每条按其调式提供 12 个调。参考 Open Music Theory 的[卡农与转位](https://openmusictheory.github.io/popRockHarmony-pachelbel.html)、[四和弦循环](https://openmusictheory.github.io/popRockHarmony-sscp.html)、[五十年代循环](https://openmusictheory.github.io/popRockHarmony-dooWop.html)、[小调功能](https://openmusictheory.github.io/popRockHarmony-minor.html)，以及 Puget Sound 教材的[标准走向](https://musictheory.pugetsound.edu/mt21c/StandardChordProgressions.html)、[小调和声](https://musictheory.pugetsound.edu/mt21c/DiatonicChordsInMinor.html)与[五度循环和终止](https://musictheory.pugetsound.edu/hw/MusicTheory-May-2022.pdf)。

级数参照同主音大调，调式由条目决定。1–5–6m–4 在 C 大调为 C、G、Am、F，D 大调为 D、A、Bm、G。5(7) 表示属七，5/7 指定 7 级音作低音。转位入口按实际最低音过滤，保留封闭按法及低把位开放按法。调性重心、终止感和功能取决于上下文，未推断具体歌曲。

测试覆盖 168 次整组移调，包括重升记号与转位低音。可用 `npm run dev -- --port 5187` 启动本地预览，另运行 `PREVIEW_URL=http://127.0.0.1:5187 npm run test:browser` 检查切换、收藏、移调和窄屏品位标签。

## 课程清单

- **认识吉他**　认识琴身和发声路径、弦序与标准调弦、读图与按弦排错、消音、横按与换手、拍点、重音与细分。
- **指板与调性**　认音名与八度、音程与半音距离、大调、自然小调与主音、从根音推导和弦、移调与变调夹。
- **和弦色彩**　三和弦的四种骨架、七和弦逐音比较、属七的方向与例外、挂留与加音、六、九与延伸音。
- **和声与连接**　顺阶和声与功能、转位与真实低音、声部连接与最小移动、离调属和弦、同主音借用。
- **替代与配器**　替代前先看旋律、替代前再看低音与目标、三全音替代的边界、把位与人声空间、独奏、扫弦与乐队分工。
- **听辨与现场**　听辨与找调、按级数快速配和弦、即兴伴奏的简化与加色、即兴衔接与留白、现场纠错与综合复盘。

每课含原理、选择情境、指法图、问题、可展开答案和关联查图，部分课程直达对应走向。完成状态由学习者自行标记，可撤销。进度与最后一课存于当前浏览器的 `anychord-course-v1`，沿用原有收藏键。跨设备不自动同步。

补充教材包括 Fender 的[调弦](https://www.fender.com/articles/setup/tuning-tip-standard-tuning)和[变调夹](https://www.fender.com/articles/parts-and-accessories/the-capo-6-things-you-need-to-know)，Puget Sound 的[声部连接](https://musictheory.pugetsound.edu/mt21c/VoiceLeading.html)、[主音化](https://musictheory.pugetsound.edu/mt21c/Tonicization.html)、[调式借用](https://musictheory.pugetsound.edu/mt21c/ModeMixtureSection.html)与 Jazz Guitar Online 的[三全音替代](https://www.jazzguitar.be/files/courses/complete-chord-melody/Complete-Chord-Melody.pdf#page=214)。课程用 F 换 Fm 时的 A 与 A♭ 冲突、G7 换 D♭7 时的低音和旋律限制说明替代的边界。听辨需自行用琴核对，不提供录音和自动演奏评测。

## 级数谱练习

与走向页显式标注性质的方式不同，输入页裸数字按所选大调或自然小调的顺阶三和弦解释。1564 在 C 大调为 C、G、Am、F，D 大调为 D、A、Bm、G，A 小调为 Am、Em、F、Dm。纯数字逐位拆分，指定性质用 6m、5属七、5(7) 等单独项目。空格或短横分隔，竖线分组，非空行保留。一次最多 2048 项、12000 字符。无时值，未提供自动续写。

小图下标示图中起始品和难度。点图单独换指型，重新预览、还原或切调会重新选择较易的代表指型。长谱使用 320 项测试，1360、390、320 像素视口分别每行 12、4、3 图，实际数量随可用宽度和缩放而变。

## 记忆练习

指板从空弦到二十四品共 150 个位置，默认最上方为一弦。翻转弦序只改变上下方向，偏好保存在当前浏览器的 `anychord-low-string-first`。木纹、金属品丝、缠弦和镶嵌圆点使用本地 SVG 与 CSS 绘制。为方便点按，品距适度缩短，未按真实琴颈比例缩放。窄屏可横向滑动，弦号保持可见。范围仅约束随机抽取，手动选题和错题复练可越过范围。

默认 C 大调，支持 12 个大调和 12 个自然小调。1 代表所选调的主音，数字依次取所选音阶内的音。每品升一个半音。显示全部音阶时，调外音用前一级加升号表示，判分同时接受等音。例如六弦二品在 C 大调对应 ♯4 或 ♭5，D 大调对应 3。三排按键默认音名，可切到相对级数。

每题只统计第一次独立作答的对错和反应时间，改对后保留首答错题。查看全部音阶后再隐藏，本题仍为提示练习，作答不计分。揭晓列入错题。答对后自动换题，错题复练恢复原调并收起提示。换调以同一弦品开始新调的题目，保留已看提示状态。切换弦序、显示或隐藏音阶不重置当前题。

猜和弦抽取 12 类完整配音的代表指法，隐藏音名和根音颜色。按音级集合比对，接受等音及同音集解释，如 C6 和 Am7。指定斜线低音时必须符合实际低音。仅识别库内类型及支持的别名，无法根据上下文判定唯一功能。猜和弦每题只提交一次，直接揭晓计入错题，跳过不计分。成绩、反应时间和错题记录仅保留在本轮页面中。

## 新增回归检查

运行 `npm test` 和 `npm run build`，再对本地预览运行 `PREVIEW_URL=http://127.0.0.1:5187 npm run test:browser` 和 `npm run test:extended`。扩展测试遍历课程答案和查图、走向链接，核对进度恢复、长谱排版与换把位、关闭回位、切调、错误提示、高品位定位、匿名图、重复计分和错题复练。浏览器测试采用 Chrome 桌面与窄视口模拟，未在实体手机逐台测试。
