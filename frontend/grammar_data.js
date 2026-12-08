window.GRAMMAR_CATEGORIES = [
  { key: "component", label: "句子成分", quotaModule: "grammar_component" },
  { key: "tense", label: "时态", quotaModule: "grammar_tense" },
  { key: "collocation", label: "固定搭配", quotaModule: "grammar_collocation" }
];

window.GRAMMAR_ERROR_REASONS = {
  component: [
    "主干提取偏差",
    "从句成分混淆",
    "非谓语成分误判",
    "分隔结构误读",
    "形式结构识别错误"
  ],
  tense: [
    "时间标志词误判",
    "时态先后逻辑混淆",
    "完成时态概念不清",
    "动词变形拼写错误",
    "主将从现规则遗忘"
  ],
  collocation: [
    "动词介词搭配混淆",
    "形容词介词搭配不熟",
    "近义短语辨析偏差",
    "名词固定短语误用"
  ]
};

window.GRAMMAR_SUBTOPICS = {
  component: [
    { key: "subj", title: "主语（形式主语与主语从句）", desc: "围绕同一长难句设置3道选择题：识别真正主语、从句角色与主谓语义" },
    { key: "pred", title: "谓语（核心谓语与主谓一致）", desc: "围绕同一长难句设置3道选择题：锁定唯一谓语、非谓语辨析与主谓一致" },
    { key: "obj_pred", title: "宾语与表语（宾从/表从/形式宾语）", desc: "围绕同一长难句设置3道选择题：形式宾语、并列表语与介词宾语" },
    { key: "attr", title: "定语（分词后置与定语从句）", desc: "围绕同一长难句设置3道选择题：定语修饰链、介词+which与非限制性定从" },
    { key: "adv", title: "状语（非谓语状语与状语从句）", desc: "围绕同一长难句设置3道选择题：逻辑主语、语态判断与让步/条件语义" },
    { key: "appo", title: "同位语与插入语（长难句分隔结构）", desc: "围绕同一长难句设置3道选择题：抽象名词同位语、破折号插入与身份同位" }
  ],
  tense: [
    { key: "pres_simple", title: "一般现在时 (do / does)", desc: "同句1道选择+2道填空：客观规律、“主将从现”与三单变形" },
    { key: "past_simple", title: "一般过去时 (did)", desc: "同句1道选择+2道填空：过去明确时段、规则与不规则动词过去式" },
    { key: "fut_simple", title: "一般将来时 (will do)", desc: "同句1道选择+2道填空：未来趋势预测与条件主句将来表达" },
    { key: "pres_prog", title: "现在进行时 (am/is/are doing)", desc: "同句1道选择+2道填空：当下社会动态与现在分词拼写规则" },
    { key: "pres_perf", title: "现在完成时 (have/has done)", desc: "同句1道选择+2道填空：过去持续至今趋势与主谓一致完成体" },
    { key: "past_perf", title: "过去完成时 (had done)", desc: "同句1道选择+2道填空：“过去的过去”先后逻辑与过去完成变形" },
    { key: "pres_perf_prog", title: "现在完成进行时 (have/has been doing)", desc: "同句1道选择+2道填空：始于过去持续至今且仍在进行" },
    { key: "fut_perf", title: "将来完成时 (will have done)", desc: "同句1道选择+2道填空：截止将来某时点已完成的预期结果" }
  ]
};

window.GRAMMAR_QUESTIONS = [
  /* ==================== 一、句子成分（6类 × 2大题 × 3选择小题 = 12大题 / 36小题） ==================== */
  // 1. 主语 (subj)
  {
    id: "grp_comp_subj_1",
    category: "component",
    subtopic: "subj",
    tag: "主语 · 形式主语 It",
    defaultReason: "形式结构识别错误",
    sentence: "It remains uncertain whether automated grading systems can accurately evaluate the originality of student essays.",
    focusText: "whether automated grading systems can accurately evaluate the originality of student essays",
    intent: "通过“形式主语 It 后置”长难句，训练从结构定位、词法功能到句意逻辑的完整拆解能力。",
    point: "It + 系动词(remains) + adj.(uncertain) + whether 主语从句（It 作形式主语，whether 在从句中仅起连接引导作用）。",
    meaning: "自动评分系统能否准确评估学生作文的原创性，目前仍不确定。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】句首出现了代词 It，真正充当全句逻辑主语的是哪部分？",
        options: [
          "句首的代词 It 本身",
          "系动词后的形容词 uncertain",
          "高亮的 whether 引导的主语从句",
          "短语 of student essays"
        ],
        answer: 2,
        explain: "It 为形式主语占据句首位置，真正讨论的核心主语是后置的 whether 主语从句。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【结构辨析】如果把句首的 It 去掉并将高亮从句移到句首，句首动词 remains 为何仍用单数？",
        options: [
          "因为整个主语从句代表“一件事/一个问题”，语法上作单数看待",
          "因为从句中出现了单数名词 originality",
          "因为 uncertain 是不可数形容词",
          "因为 systems 位于从句里面"
        ],
        answer: 0,
        explain: "单个主语从句作主语时，视作单一命题概念，主句谓语动词恒用单数形式。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【句意考点】句中引导词 whether 换成 if 是否可行？该句表达作者什么态度？",
        options: [
          "可行，句首可以用 if 引导主语从句；表达完全肯定",
          "此处 It 后置时一般用 whether 表“是否”，且整句表明作者对机器批改原创性持谨慎存疑态度",
          "whether 表示“无论”，作者认为机器一定能胜任",
          "whether 引导让步状语，说明条件不成立"
        ],
        answer: 1,
        explain: "主语从句表“是否”优先用 whether（句首不可用 if）；uncertain 直接传递审慎存疑态度。"
      }
    ]
  },
  {
    id: "grp_comp_subj_2",
    category: "component",
    subtopic: "subj",
    tag: "主语 · What 从句与动名词",
    defaultReason: "从句成分混淆",
    sentence: "What distinguishes experienced researchers from novices is not merely the volume of data they collect, but the questions they choose to ask.",
    focusText: "What distinguishes experienced researchers from novices",
    intent: "深入解剖考研阅读高频“What 主语从句 + is + not merely... but...”比较结构。",
    point: "What 引导主语从句并在从句中作主语（distinguishes 用单数）；表语由 not merely A, but B 递进对比。",
    meaning: "区分资深研究者与新手的，不仅仅在于他们收集的数据量，更在于他们选择提出的问题。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】高亮的 What 从句在整句中充当什么成分？",
        options: [
          "主句的主语（主语从句）",
          "主句的宾语（宾语从句）",
          "修饰 novices 的定语从句",
          "独立存在的时间状语"
        ],
        answer: 0,
        explain: "高亮部分整体位于主句系动词 is 之前，充当全句主语。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【词法功能】连接词 What 在该从句内部充当什么成分？为什么不能用 that 替换？",
        options: [
          "不作成分，that 也可直接替换",
          "在从句中作 distinguishes 的主语，意为“……的东西/特质”；that 在主语从句中不作成分，故不能替换",
          "作 from 的宾语，可换成 which",
          "作定语修饰 experienced researchers"
        ],
        answer: 1,
        explain: "distinguishes 缺少主语，必须由兼具连接词与名词成分功能的 what 来充当；that 无实义不能作主语。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【句意考点】结合主语从句与后面 not merely ... but ...，作者认为区分两类研究者的核心关键是什么？",
        options: [
          "收集数据的总量越多越好",
          "从业年限的绝对长度",
          "研究者选择去提出的问题本身（提问质量）",
          "数据收集工具的先进程度"
        ],
        answer: 2,
        explain: "not merely X, but Y 重点永远在 but 后，即 the questions they choose to ask。"
      }
    ]
  },

  // 2. 谓语 (pred)
  {
    id: "grp_comp_pred_1",
    category: "component",
    subtopic: "pred",
    tag: "谓语 · 双重从句分隔主谓",
    defaultReason: "主干提取偏差",
    sentence: "The assumption that technological progress automatically guarantees social fairness, which has shaped public policy for decades, is now being seriously questioned by sociologists.",
    focusText: "is now being seriously questioned",
    intent: "攻克考研长难句典型障碍“主语 + 同位语从句 + 非限制性定从 + 主句谓语”，实现秒抓主干。",
    point: "剥离 that 同位语从句（guarantees）和 which 非限制性定从（has shaped），锁定唯一主句谓语 is now being seriously questioned。",
    meaning: "“技术进步会自动保证社会公平”这一数十年来塑造公共政策的假设，如今正受到社会学家的严厉质疑。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】句中出现了 guarantees、has shaped、is being questioned 三个动词形式，哪个是主句核心谓语？",
        options: [
          "guarantees",
          "has shaped",
          "is now being seriously questioned",
          "guarantees 和 is being questioned 并列"
        ],
        answer: 2,
        explain: "前两个动词分别被锁在 that 从句和 which 从句内部，只有高亮部分属于主句核心谓语。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【语态时态】主句谓语 is now being seriously questioned 采用了什么时态和语态，主语是谁？",
        options: [
          "现在进行时的被动语态；逻辑主语是 The assumption",
          "一般现在时主动语态；逻辑主语是 sociologists",
          "现在完成时被动语态；逻辑主语是 public policy",
          "过去进行时被动语态；逻辑主语是 technological progress"
        ],
        answer: 0,
        explain: "is being questioned 为现在进行时被动语态，说明“该假设正在被社会学家质疑”。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【句意考点】整句压缩主干后，最准确反映作者核心信息的句子是？",
        options: [
          "Technological progress guarantees social fairness.",
          "Sociologists have shaped public policy for decades.",
          "The assumption is now being seriously questioned.",
          "Public policy automatically guarantees fairness."
        ],
        answer: 2,
        explain: "主语 The assumption + 谓语 is now being seriously questioned 构成完整主干。"
      }
    ]
  },
  {
    id: "grp_comp_pred_2",
    category: "component",
    subtopic: "pred",
    tag: "谓语 · 伴随短语主谓一致",
    defaultReason: "主干提取偏差",
    sentence: "The rapid growth of remote work, combined with rising office rents in major cities, has prompted many firms to downsize their headquarters.",
    focusText: "has prompted",
    intent: "掌握“主语 + 逗号伴随修饰 + 谓语”结构中的主谓一致判定与动词不定式宾补识别。",
    point: "combined with... 为插入伴随修饰，不影响主语单复数；主语核心 growth 为单数，故谓语用 has prompted。",
    meaning: "远程办公的快速增长，加之大城市办公租金上涨，促使许多企业缩小了总部规模。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】句中的 combined 是主句谓语动词吗？",
        options: [
          "是，与 has prompted 构成并列谓语",
          "不是，combined with... 是过去分词短语作插入伴随修饰，主句唯一谓语是 has prompted",
          "是，作 rising office rents 的谓语",
          "不是，combined 是名词作同位语"
        ],
        answer: 1,
        explain: "两个逗号之间的是插入性过去分词短语，主句唯一谓语动词为 has prompted。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【主谓一致】尽管逗号前有 work，中间有 rents 和 cities，为什么谓语用单数 has prompted？",
        options: [
          "因为主语核心中心词是单数名词 growth（增长）",
          "因为 prompt 只能用单数形式",
          "因为 remote work 决定后面所有动词用单数",
          "因为 headquarters 单复数同形"
        ],
        answer: 0,
        explain: "A of B, combined with C 作主语时，谓语单复数永远看核心词 A（The rapid growth，单数）。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【结构语义】句尾的 to downsize their headquarters 在语法上充当什么成分？",
        options: [
          "主语从句",
          "prompt many firms to do sth. 结构中的宾语补足语",
          "修饰 cities 的后置定语",
          "插入语"
        ],
        answer: 1,
        explain: "prompt sb. to do sth.（促使某人做某事）中，不定式作宾语 many firms 的补足语。"
      }
    ]
  },

  // 3. 宾语与表语 (obj_pred)
  {
    id: "grp_comp_obj_1",
    category: "component",
    subtopic: "obj_pred",
    tag: "宾语与表语 · 形式宾语 it",
    defaultReason: "形式结构识别错误",
    sentence: "Many rural hospitals find it increasingly difficult to retain experienced physicians despite higher government subsidies.",
    focusText: "it",
    intent: "吃透动词 find/make/think 后接“it + adj. + to do”形式宾语结构的内部成分关系。",
    point: "find(谓) + it(形式宾语) + increasingly difficult(宾补) + to retain...(真正宾语)。",
    meaning: "尽管政府补贴有所提高，许多乡村医院仍发现越来越难以留住经验丰富的医生。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】动词 find 后紧跟的 it 在句中起什么语法作用，指代哪部分？",
        options: [
          "指代 rural hospitals，作主语",
          "作形式宾语，代替后置的真正宾语 to retain experienced physicians",
          "指代 government subsidies，作定语",
          "作形式主语，代替 hospitals"
        ],
        answer: 1,
        explain: "当不定式作宾语且后面带有形容词宾补时，必须用 it 占位作形式宾语。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【成分辨析】紧跟在 it 后面的 increasingly difficult 在该句中充当什么成分？",
        options: [
          "修饰医院的定语",
          "系动词后的表语",
          "宾语补足语（说明“留住医生”这件事的性质是困难的）",
          "时间状语"
        ],
        answer: 2,
        explain: "find + 宾语(it) + 形容词(difficult) 构成动宾补结构，形容词作宾补。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【语义逻辑】句末 despite higher government subsidies 在句中作什么成分，表达何种语义？",
        options: [
          "让步状语，表明“即便补贴提高了，依然留不住医生”的转折现实",
          "原因状语，说明补贴高导致医生离开",
          "宾语从句，作 retain 的宾语",
          "同位语，解释 physicians"
        ],
        answer: 0,
        explain: "despite + 名词短语作让步状语（尽管……），与前面 difficult 形成让步转折。"
      }
    ]
  },
  {
    id: "grp_comp_obj_2",
    category: "component",
    subtopic: "obj_pred",
    tag: "宾语与表语 · 并列表语从句",
    defaultReason: "从句成分混淆",
    sentence: "The real problem with current urban planning is not that cities lack green land, but that existing parks are unevenly distributed.",
    focusText: "that existing parks are unevenly distributed",
    intent: "识别考研议论文常见论点句“The problem is not that..., but that...”，避免误删表语从句 that。",
    point: "系动词 is 后由 not ... but ... 连接两个并列表语从句；第二处表语从句引导词 that 在规范书面语中绝对不可省略。",
    meaning: "当前城市规划的真正问题不在于城市缺乏绿地，而在于现有公园分布不均。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】高亮的 that 从句在整句中充当什么成分？",
        options: [
          "同位语从句，解释 green land",
          "定语从句，修饰 cities",
          "表语从句，位于系动词 is 之后，与前一个 that 从句并列",
          "原因状语从句"
        ],
        answer: 2,
        explain: "is 为系动词，not that... but that... 共同构成全句表语。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【语法规范】第二个表语从句开头的引导词 that 可以省略吗？为什么？",
        options: [
          "可以省略，任何从句的 that 都能省",
          "不能省略，因为并列第二个从句时若省略 that 会导致句子结构边界不清",
          "必须换成 which 才规范",
          "可以换成 what"
        ],
        answer: 1,
        explain: "在“is not that..., but that...”等并列宾从/表从结构中，后续引导词 that 一律不可省略。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【句意理解】根据该句结构，作者指出的城市规划核心症结究竟是什么？",
        options: [
          "城市绿地总量严重不足",
          "现有公园在空间上分布不均",
          "新建公园成本过高",
          "城市居民不喜欢逛公园"
        ],
        answer: 1,
        explain: "not A, but B 强调 B，即 existing parks are unevenly distributed（分布不均）。"
      }
    ]
  },

  // 4. 定语 (attr)
  {
    id: "grp_comp_attr_1",
    category: "component",
    subtopic: "attr",
    tag: "定语 · 多重后置定语链",
    defaultReason: "从句成分混淆",
    sentence: "Critics questioned the validity of a survey conducted online among volunteers whose attitudes may not reflect the broader public.",
    focusText: "whose attitudes may not reflect the broader public",
    intent: "破解“名词 + of 短语 + 分词定语 + whose 定语从句”四层嵌套后置定语链。",
    point: "conducted online... 修饰 survey；whose attitudes... 修饰紧邻的先行词 volunteers，whose 作定语等同于 the volunteers'。",
    meaning: "批评者质疑一项在网络志愿者中开展的调查的有效性，这些志愿者的态度未必能反映更广泛的公众。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】句尾高亮的 whose 定语从句修饰的是哪一个名词？",
        options: [
          "Critics（批评者）",
          "validity（有效性）",
          "a survey（调查）",
          "volunteers（志愿者）"
        ],
        answer: 3,
        explain: "从语义和就近原则均可知，是“志愿者的态度”未必代表公众，先行词为 volunteers。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【结构辨析】句中 conducted online among volunteers 是什么成分，修饰谁？",
        options: [
          "过去分词短语作后置定语，修饰 a survey（表示“在网上开展的”调查）",
          "作主句并列谓语",
          "作结果状语",
          "修饰 Critics"
        ],
        answer: 0,
        explain: "survey 与 conduct 为被动关系，过去分词短语紧跟名词后作后置定语，相当于 which was conducted...。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【关系词考点】如果将 whose attitudes 改写成“名词 + of + 关系代词”形式，应如何改写？",
        options: [
          "the attitudes of whom（指代先行词人 volunteers）",
          "the attitudes of which",
          "who attitudes",
          "that attitudes"
        ],
        answer: 0,
        explain: "先行词 volunteers 指人，whose + 名词 = the + 名词 + of whom。"
      }
    ]
  },
  {
    id: "grp_comp_attr_2",
    category: "component",
    subtopic: "attr",
    tag: "定语 · 介词+关系代词",
    defaultReason: "从句成分混淆",
    sentence: "The pace at which artificial intelligence reshapes entry-level office jobs has caught many university career centers off guard.",
    focusText: "at which artificial intelligence reshapes entry-level office jobs",
    intent: "掌握“介词 + which”定语从句还原法，并避免误把从句动词 reshapes 当作主句谓语。",
    point: "固定搭配 at a pace（以……速度）将介词 at 提前构成 at which 定语从句修饰 The pace；主句谓语为 has caught。",
    meaning: "人工智能重塑初级办公室岗位的速度，让许多大学就业指导中心措手不及。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】关系代词 which 前面为什么带了介词 at？高亮从句修饰哪个先行词？",
        options: [
          "源自 at jobs；修饰 office jobs",
          "源自固定搭配 at a pace（以……的速度）；高亮定语从句修饰主语中心词 The pace",
          "源自 at centers；修饰 career centers",
          "at which 等同于 when，作时间状语"
        ],
        answer: 1,
        explain: "把先行词带回从句：AI reshapes ... jobs at the pace，故介词 at 提前与 which 连用。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【主谓辨析】如果把高亮的定语从句暂时括起来忽略，本句的主干主语和谓语分别是？",
        options: [
          "AI + reshapes",
          "office jobs + has caught",
          "The pace + has caught (... off guard)",
          "career centers + caught"
        ],
        answer: 2,
        explain: "主语中心词为单数 The pace，对应单数现在完成时谓语 has caught（catch sb. off guard 使措手不及）。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【句意考点】句中固定表达 caught ... off guard 结合语境最准确的意思是？",
        options: [
          "使……严防死守",
          "让……措手不及、毫无防备",
          "帮……看守岗位",
          "让……立刻解雇"
        ],
        answer: 1,
        explain: "catch sb. off guard 意为“在某人毫无防备时突袭 / 使某人措手不及”。"
      }
    ]
  },

  // 5. 状语 (adv)
  {
    id: "grp_comp_adv_1",
    category: "component",
    subtopic: "adv",
    tag: "状语 · 过去分词状语",
    defaultReason: "非谓语成分误判",
    sentence: "Confronted with shrinking budgets and rising expectations, many public museums have introduced paid digital exhibitions.",
    focusText: "Confronted with shrinking budgets and rising expectations",
    intent: "聚焦句首“过去分词短语作状语”的核心检验标准：逻辑主语一致与被动状态还原。",
    point: "be confronted with（面临……）省略主语和 be 动词构成过去分词状语，表原因/背景；逻辑主语为 many public museums。",
    meaning: "面对不断缩减的预算和日益提高的期待，许多公立博物馆推出了付费数字展览。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】句首高亮部分在全句中充当什么成分？",
        options: [
          "全句主语",
          "原因/背景状语",
          "修饰 museums 的前置定语",
          "动词 introduced 的宾语"
        ],
        answer: 1,
        explain: "句首分词短语用逗号与完整主句隔开，作全句的原因/背景状语。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【逻辑主语】这里为什么用过去分词 Confronted，而不是现在分词 Confronting？",
        options: [
          "源自固定被动搭配 be confronted with（面对……），且其逻辑主语是主句主语 many public museums",
          "因为 shrinking budgets 是单数",
          "因为博物馆不能主动做任何事情",
          "因为主句用了现在完成时"
        ],
        answer: 0,
        explain: "表达“某人/机构面临困境”英语常用被动系表短语 be confronted with，省去 be 后保留过去分词 Confronted。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【句意考点】博物馆推出“付费数字展览（paid digital exhibitions）”直接回应了什么现实压力？",
        options: [
          "观众数量过多",
          "预算缩减与公众期待上升的双重压力",
          "数字技术过于昂贵",
          "政府禁止免费开放"
        ],
        answer: 1,
        explain: "原因状语 shrinking budgets and rising expectations 直接解释了采取新举措的背景。"
      }
    ]
  },
  {
    id: "grp_comp_adv_2",
    category: "component",
    subtopic: "adv",
    tag: "状语 · While 让步状语从句",
    defaultReason: "从句成分混淆",
    sentence: "While digital skimming saves time when filtering routine emails, it weakens the patience needed for analytical reading.",
    focusText: "While digital skimming saves time when filtering routine emails",
    intent: "强化考研阅读“态度判断题”命脉：识别句首 While 引导的让步状语从句及后半句主旨转折。",
    point: "句首 While... 表让步（尽管），主句 weakens... 表达负面评价；when filtering 为“连词+现在分词”时间状语省略。",
    meaning: "尽管数字略读在筛选日常邮件时省时高效，但它会削弱分析性阅读所需的耐心。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】句首的 While 在本句中引导什么状语从句，翻译成什么最准确？",
        options: [
          "时间状语从句，意为“当……的时候”",
          "让步状语从句，意为“尽管、虽然”",
          "地点状语从句，意为“在……地方”",
          "条件状语从句，意为“只要”"
        ],
        answer: 1,
        explain: "前半句说略读“省时（正面）”，后半句说它“削弱耐心（负面）”，正反对比说明 While 引导让步状语从句。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【内部省略】高亮部分中 when filtering routine emails 为什么省去了主语和 be 动词？",
        options: [
          "状语从句省略规则：当从句主语与前面一致（或泛指人）且含 be 动词时，可省略构成“when + V-ing”",
          "filtering 在这里作名词主语",
          "这是一个语法错误",
          "when 在这里引导定语从句"
        ],
        answer: 0,
        explain: "when + V-ing 是典型时间状语从句省略，补全逻辑为 when people/readers are filtering...。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【篇章意图】遇到这种“While A（好）, B（坏）”结构时，作者真正想强调的重点在哪半句？",
        options: [
          "前半句 A（数字略读非常有用）",
          "后半句 B（它削弱深度分析阅读所需的耐心）",
          "两者比重完全相同",
          "作者反对发送日常邮件"
        ],
        answer: 1,
        explain: "让步状语从句属于“先抑后扬/先扬后抑”的铺垫，主句 B 才是作者真正的核心观点。"
      }
    ]
  },

  // 6. 同位语与插入语 (appo)
  {
    id: "grp_comp_appo_1",
    category: "component",
    subtopic: "appo",
    tag: "同位语与插入语 · that 同位语从句",
    defaultReason: "从句成分混淆",
    sentence: "There is compelling evidence that early exposure to diverse reading materials strengthens a child's analytical thinking.",
    focusText: "that early exposure to diverse reading materials strengthens a child's analytical thinking",
    intent: "彻底厘清考研最高频语法易混点：that 引导的同位语从句 vs. 定语从句。",
    point: "抽象名词 evidence 后接成分完整的陈述句，that 不作任何成分，因此是同位语从句而非定语从句。",
    meaning: "有令人信服的证据表明，早期接触多元化的阅读材料能够增强孩子的分析思维能力。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】高亮的 that 从句与前面的名词 evidence 是什么语法关系？",
        options: [
          "定语从句，修饰 evidence",
          "同位语从句，具体解释说明抽象名词 evidence 的内容",
          "宾语从句，作 evidence 的宾语",
          "表语从句"
        ],
        answer: 1,
        explain: "evidence 为抽象信息类名词，高亮从句给出“证据到底是什么”的具体内容，属同位语从句。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【鉴别公式】下列哪项是判断它不是定语从句的决定性依据？",
        options: [
          "因为前面出现了 There is",
          "因为从句本身主谓宾完整（exposure strengthens thinking），that 在从句中不充当任何成分",
          "因为句中有形容词 compelling",
          "因为从句位于句末"
        ],
        answer: 1,
        explain: "定语从句的关系代词 that 必须在从句中充当主语或宾语；同位语从句的 that 只起连接作用，不充当成分。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【句意理解】句中名词短语 early exposure to diverse reading materials 的主干核心词是？",
        options: [
          "early",
          "exposure（接触）",
          "diverse",
          "materials"
        ],
        answer: 1,
        explain: "主语中心词为单数不可数名词 exposure，故从句谓语 strengthens 用第三人称单数。"
      }
    ]
  },
  {
    id: "grp_comp_appo_2",
    category: "component",
    subtopic: "appo",
    tag: "同位语与插入语 · 双破折号分隔",
    defaultReason: "分隔结构误读",
    sentence: "The headlong push into bachelor's degrees for all—and the subtle devaluing of anything less—misses an important economic reality.",
    focusText: "—and the subtle devaluing of anything less—",
    intent: "源自 2018 考研英语二 Text 1 真题句，训练用“破折号括号跳过法”抓取复杂长句主干。",
    point: "双破折号之间的内容作插入语，主语中心词是单数 push，跨越插入语直接匹配单数谓语 misses。",
    meaning: "盲目推进全民本科学历——以及对任何低于本科学历教育的隐性贬低——忽略了一个重要的经济现实。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【成分定位】双破折号之间高亮的内容在句子结构中起什么作用？",
        options: [
          "充当主句核心谓语",
          "起插入补充说明（插入语）作用，补充另一层负面伴随现象",
          "是前面 degrees 的定语从句",
          "决定后面动词必须用复数"
        ],
        answer: 1,
        explain: "双破折号或双逗号之间的内容属于插入语，阅读时可先跳过看主干。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【主谓匹配】为什么破折号后面的主句谓语 misses 使用第三人称单数形式？",
        options: [
          "因为主语核心是单数名词 The headlong push，破折号插入语不影响主语单复数",
          "因为 anything less 必须接单数",
          "因为 reality 是单数",
          "因为 and 连接两个单数名词必须用单数"
        ],
        answer: 0,
        explain: "插入语（哪怕以 and 开头）在双破折号内起补充作用，主句主语仍只是单数 The headlong push。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【真题语义】句中的 anything less 结合全句语境具体指代什么？",
        options: [
          "任何更便宜的商品",
          "任何低于本科学历的教育形式（如职业技能教育）",
          "更少的工作岗位",
          "不那么重要的经济现实"
        ],
        answer: 1,
        explain: "less 承接前面的 bachelor's degrees，指比本科学历更低的学历或职业教育。"
      }
    ]
  },

  /* ==================== 二、时态（8个时态 × 2大题 × [1选择 + 2填空] = 16大题 / 48小题） ==================== */
  // 1. 一般现在时 (pres_simple)
  {
    id: "grp_tense_pres_simple_1",
    category: "tense",
    subtopic: "pres_simple",
    tag: "一般现在时 · 条件句与学术规律",
    defaultReason: "主将从现规则遗忘",
    sentence: "Unless a regional council ____(1)____ (adopt) stricter zoning rules next month, scientific consensus consistently ____(2)____ (confirm) that housing shortages will intensify.",
    focusText: "Unless",
    intent: "同一语境句综合考查一般现在时的两大考研核心用法：“条件句主将从现”与“普遍规律陈述”。",
    point: "Unless 引导条件从句用一般现在时表将来；consistently + 客观规律用一般现在时；两处主语均为单数。",
    meaning: "除非地方委员会下月通过更严格的分区规则，否则科学共识一致证实住房短缺将会加剧。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】第 (1) 空所在从句出现了将来时间 next month，但因由条件连词 Unless 引导，语法上应使用什么时态？",
        options: [
          "一般将来时（will + 动词原形）",
          "一般现在时（遵循“主将从现”原则）",
          "一般过去时",
          "过去完成时"
        ],
        answer: 1,
        explain: "Unless（除非）引导条件状语从句，从句需用一般现在时表将来。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空括号内动词 adopt 的正确时态形式（注意单数主语 council）：",
        answerText: "adopts",
        acceptedAnswers: ["adopts"],
        explain: "a regional council 为单数名词，一般现在时第三人称单数需加 -s，填 adopts。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空括号内动词 confirm 的正确时态形式（注意不可数名词 consensus）：",
        answerText: "confirms",
        acceptedAnswers: ["confirms"],
        explain: "scientific consensus 为单数不可数名词，且有标志词 consistently，填 confirms。"
      }
    ]
  },
  {
    id: "grp_tense_pres_simple_2",
    category: "tense",
    subtopic: "pres_simple",
    tag: "一般现在时 · Once 条件与常态规律",
    defaultReason: "动词变形拼写错误",
    sentence: "Once an online startup ____(1)____ (reach) millions of active users, public scrutiny usually ____(2)____ (intensify) overnight.",
    focusText: "Once",
    intent: "巩固 Once 时间/条件从句的一般现在时用法，并检验以 -ch 和 -y 结尾动词的三单拼写变换。",
    point: "Once 引导条件从句及 usually 提示常态规律，主从句均用一般现在时；reach -> reaches，intensify -> intensifies。",
    meaning: "一旦一家互联网初创公司达到数百万活跃用户，公众审查通常会在一夜之间加剧。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】句中 Once 引导条件从句，主句出现副词 usually，两处动作的时态逻辑属于？",
        options: [
          "过去一次性事件，均用一般过去时",
          "表示一般性客观规律与条件触发关系，主从句均用一般现在时",
          "表示未来预测，两处都必须用将来时",
          "表示正在进行的动作，用现在进行时"
        ],
        answer: 1,
        explain: "Once + 一般现在时，主句用 usually + 一般现在时陈述普遍社会规律。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 reach 的正确三单形式（以 ch 结尾）：",
        answerText: "reaches",
        acceptedAnswers: ["reaches"],
        explain: "以 ch 结尾的动词变第三人称单数需加 -es，故填 reaches。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 intensify 的正确三单形式（辅音字母 + y 结尾）：",
        answerText: "intensifies",
        acceptedAnswers: ["intensifies"],
        explain: "辅音字母 f + y 结尾的动词变三单时，改 y 为 i 再加 -es，填 intensifies。"
      }
    ]
  },

  // 2. 一般过去时 (past_simple)
  {
    id: "grp_tense_past_simple_1",
    category: "tense",
    subtopic: "past_simple",
    tag: "一般过去时 · 过去时段陈述",
    defaultReason: "时间标志词误判",
    sentence: "Between 1995 and 2005, print dailies still ____(1)____ (capture) most local ads, while critics initially ____(2)____ (dismiss) online blogs as passing fads.",
    focusText: "Between 1995 and 2005",
    intent: "区分一般过去时与现在完成时：看到彻底结束的过去时间区间，必须用一般过去时。",
    point: "Between 1995 and 2005 和 initially 指向完全停留在过去的时代，规则动词过去式直接加 -ed。",
    meaning: "1995年至2005年间，纸质日报仍占据大部分本地广告，而批评者最初将网络博客轻视为转瞬即逝的风潮。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】遇到“Between 1995 and 2005”这类已经彻底结束的过去时段，为什么不用现在完成时？",
        options: [
          "因为该时间段完全属于过去，未延续到说话时的现在，只能用一般过去时",
          "因为 print dailies 是复数不能用完成时",
          "因为句中有 while 就不能用完成时",
          "因为 capture 是非延续动词"
        ],
        answer: 0,
        explain: "有明确“已结束的过去时间点或时间段”，是区分一般过去时与现在完成时的铁律。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 capture 的正确一般过去式：",
        answerText: "captured",
        acceptedAnswers: ["captured"],
        explain: "capture 以不发音 e 结尾，变过去式直接加 -d，填 captured。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 dismiss 的正确一般过去式：",
        answerText: "dismissed",
        acceptedAnswers: ["dismissed"],
        explain: "dismiss 为规则动词，直接加 -ed 得 dismissed（熟词僻义：轻视）。"
      }
    ]
  },
  {
    id: "grp_tense_past_simple_2",
    category: "tense",
    subtopic: "past_simple",
    tag: "一般过去时 · 不规则动词变形",
    defaultReason: "动词变形拼写错误",
    sentence: "Last decade, several European cities ____(1)____ (rewrite) transit rules and ____(2)____ (spend) millions on dedicated bike lanes.",
    focusText: "Last decade",
    intent: "考查并列过去动作中高频不规则动词过去式的准确拼写（rewrite -> rewrote, spend -> spent）。",
    point: "Last decade 为明确过去时间状语，and 连接并列谓语需保持一般过去时态一致。",
    meaning: "在过去十年里，多个欧洲城市改写了交通法规，并投入数百万资金建设专用自行车道。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】句中标志词 Last decade（上一个十年）与 and 并列结构决定了两处空缺应保持什么关系？",
        options: [
          "一处过去时、一处将来时",
          "均为发生在过去的并列动作，同用一般过去时",
          "一处现在完成时、一处过去时",
          "均为现在进行时"
        ],
        answer: 1,
        explain: "Last decade 统领全句时间背景，and 并列两个过去完成过的动作，同用一般过去时。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空不规则动词 rewrite 的一般过去式：",
        answerText: "rewrote",
        acceptedAnswers: ["rewrote"],
        explain: "write -> wrote -> written，派生词 rewrite 过去式为 rewrote。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空不规则动词 spend 的一般过去式：",
        answerText: "spent",
        acceptedAnswers: ["spent"],
        explain: "spend 的过去式与过去分词均为 spent，注意不是 spended。"
      }
    ]
  },

  // 3. 一般将来时 (fut_simple)
  {
    id: "grp_tense_fut_simple_1",
    category: "tense",
    subtopic: "fut_simple",
    tag: "一般将来时 · 趋势预测",
    defaultReason: "时间标志词误判",
    sentence: "Economists forecast that ageing demographics ____(1)____ (put) pension budgets under pressure, so governments ____(2)____ (seek) new funding models over the coming decade.",
    focusText: "over the coming decade",
    intent: "识别考研社科阅读“政策趋势预测”常见词汇（forecast / over the coming decade）及一般将来时构成。",
    point: "forecast + over the coming decade 提示将来趋势，均用“will + 动词原形”。",
    meaning: "经济学家预测，人口老龄化将在未来十年给养老金预算带来压力，因此政府将寻求新的筹资模式。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】句中哪些信号提示这里应选用一般将来时？",
        options: [
          "主句动词 forecast（预测）与时间状语 over the coming decade（在未来十年里）",
          "连词 that 与 so",
          "复数名词 governments",
          "介词 under"
        ],
        answer: 0,
        explain: "forecast 表示对未发生情况的预测，配合 over the coming decade 明确指向将来。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 put 的正确一般将来时形式：",
        answerText: "will put",
        acceptedAnswers: ["will put"],
        explain: "一般将来时基本形式为 will + 动词原形，填 will put。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 seek 的正确一般将来时形式：",
        answerText: "will seek",
        acceptedAnswers: ["will seek"],
        explain: "will 后接动词原形 seek，填 will seek。"
      }
    ]
  },
  {
    id: "grp_tense_fut_simple_2",
    category: "tense",
    subtopic: "fut_simple",
    tag: "一般将来时 · If 主句将来",
    defaultReason: "主将从现规则遗忘",
    sentence: "If universities integrate practical training into curricula, graduates ____(1)____ (enter) the job market more smoothly and employers ____(2)____ (gain) better-prepared talent.",
    focusText: "If universities integrate",
    intent: "从“主句视角”训练条件句“主将从现”的对称运用。",
    point: "If 条件从句用一般现在时 integrate，后面 and 连接的两个并列主句用一般将来时 will do 表预期结果。",
    meaning: "如果大学将实践培训纳入课程体系，毕业生将更顺利地进入就业市场，雇主也将获得准备更充分的人才。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】If 从句中用的是现在时 integrate，为什么后面两个主句都要使用一般将来时？",
        options: [
          "主将从现：If 从句用现在时代替将来条件，主句需用 will do 表达随之而来的未来结果",
          "因为 graduates 和 employers 是复数",
          "因为句中有副词 smoothly",
          "因为 integrate 是过去式"
        ],
        answer: 0,
        explain: "条件从句表前提假设，主句表达前提满足后“将会出现”的结果，需用 will do。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 enter 的正确一般将来时形式：",
        answerText: "will enter",
        acceptedAnswers: ["will enter"],
        explain: "条件句主句用 will + 动词原形，填 will enter。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 gain 的正确一般将来时形式：",
        answerText: "will gain",
        acceptedAnswers: ["will gain"],
        explain: "and 并列第二个主句同样表达未来结果，填 will gain。"
      }
    ]
  },

  // 4. 现在进行时 (pres_prog)
  {
    id: "grp_tense_pres_prog_1",
    category: "tense",
    subtopic: "pres_prog",
    tag: "现在进行时 · 现阶段转型动态",
    defaultReason: "动词变形拼写错误",
    sentence: "At present, remote work ____(1)____ (reshape) urban housing demand, while regional universities ____(2)____ (revise) their traditional curricula.",
    focusText: "At present",
    intent: "考查描述“当下正在发生的转型变化”时，单复数主语对应的现在进行时拼写（去 e 加 -ing）。",
    point: "At present 标示现阶段正在进行的动态；remote work 单数配 is reshaping；universities 复数配 are revising。",
    meaning: "目前，远程办公正在重塑城市住房需求，同时地方高校正在修订传统课程体系。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】句首 At present 搭配 while 对比两项当前正在推进的变化，应采用什么时态？",
        options: [
          "一般过去时",
          "现在进行时（am/is/are + V-ing）",
          "过去完成时",
          "将来完成时"
        ],
        answer: 1,
        explain: "At present 强调现阶段正在进行中的动态趋势，使用现在进行时。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 reshape 的正确现在进行时形式（注意单数主语与去 e）：",
        answerText: "is reshaping",
        acceptedAnswers: ["is reshaping"],
        explain: "remote work 为单数概念，reshape 去掉不发音 e 加 -ing，填 is reshaping。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 revise 的正确现在进行时形式（注意复数主语与去 e）：",
        answerText: "are revising",
        acceptedAnswers: ["are revising"],
        explain: "universities 为复数名词，revise 去 e 加 -ing，填 are revising。"
      }
    ]
  },
  {
    id: "grp_tense_pres_prog_2",
    category: "tense",
    subtopic: "pres_prog",
    tag: "现在进行时 · Currently 动态变化",
    defaultReason: "时间标志词误判",
    sentence: "Currently, independent bookstores ____(1)____ (experience) a modest revival, and each store ____(2)____ (plan) more community reading nights.",
    focusText: "Currently",
    intent: "强化 Currently 标志词下复数与单数主语的 be 动词搭配，以及双写辅音字母加 -ing 的拼写细节。",
    point: "bookstores 配 are experiencing；each store 作主语为单数，且 plan 为重读闭音节需双写 n 得 is planning。",
    meaning: "目前，独立书店正在经历温和复苏，每家书店也正在策划更多社区阅读之夜。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】第 (2) 空主语是 each store（每家书店），其谓语助动词在语法上应取单数还是复数？",
        options: [
          "复数 are，因为前面出现了 bookstores",
          "单数 is，因为 each + 单数可数名词作主语视作单数",
          "单复数均可",
          "不需要助动词"
        ],
        answer: 1,
        explain: "each + 单数名词作主语时，谓语动词一律用单数。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 experience 的正确现在进行时形式：",
        answerText: "are experiencing",
        acceptedAnswers: ["are experiencing"],
        explain: "bookstores 为复数，experience 去 e 加 -ing，填 are experiencing。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 plan 的正确现在进行时形式（注意重读闭音节双写）：",
        answerText: "is planning",
        acceptedAnswers: ["is planning"],
        explain: "plan 变现在分词需双写尾字母 n（planning），配合单数主语填 is planning。"
      }
    ]
  },

  // 5. 现在完成时 (pres_perf)
  {
    id: "grp_tense_pres_perf_1",
    category: "tense",
    subtopic: "pres_perf",
    tag: "现在完成时 · 考研首段高频标志",
    defaultReason: "完成时态概念不清",
    sentence: "Over the past quarter-century, digital screens ____(1)____ (reshape) reading habits, and traditional print coverage ____(2)____ (decline) steadily.",
    focusText: "Over the past quarter-century",
    intent: "攻克考研阅读开篇第一句最常见时态标志“Over the past + 时间段”，把握单复数完成体。",
    point: "Over the past... 表示过去持续至今的时段；screens 配 have reshaped；不可数名词 coverage 配 has declined。",
    meaning: "在过去四分之一世纪里，电子屏幕已经重塑了阅读习惯，传统纸媒报道也持续下滑。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】考研真题首段常出现“Over/During the past quarter-century”，它对应什么时态信号？",
        options: [
          "表示完全停留在过去的时段，用一般过去时",
          "表示“从过去一直持续到现在”，必须使用现在完成时",
          "表示未来预测，用一般将来时",
          "表示过去的过去，用过去完成时"
        ],
        answer: 1,
        explain: "in/over/during the past + 一段时间，以“现在”为终点回溯过去，是现在完成时黄金信号。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 reshape 的正确现在完成时形式（注意复数主语 screens）：",
        answerText: "have reshaped",
        acceptedAnswers: ["have reshaped"],
        explain: "主语 digital screens 为复数，故填 have reshaped。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 decline 的正确现在完成时形式（注意不可数主语 coverage）：",
        answerText: "has declined",
        acceptedAnswers: ["has declined"],
        explain: "coverage 为不可数名词作单数，故填 has declined。"
      }
    ]
  },
  {
    id: "grp_tense_pres_perf_2",
    category: "tense",
    subtopic: "pres_perf",
    tag: "现在完成时 · Since 与 So far",
    defaultReason: "完成时态概念不清",
    sentence: "Since 2015, job security in manufacturing towns ____(1)____ (evaporate), and municipal surveys ____(2)____ (reveal) rising anxiety among workers.",
    focusText: "Since 2015",
    intent: "综合练习 since + 过去年份，以及剥离介词短语后找准主语单复数来匹配 have / has。",
    point: "Since 2015 触发现在完成时；主语 security（单数）配 has evaporated，surveys（复数）配 have revealed。",
    meaning: "自2015年以来，制造业城镇的就业保障已经消失，市政调查也揭示了工人日益上升的焦虑。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】第 (1) 空主语是 job security in manufacturing towns，决定助动词单复数的核心词是？",
        options: [
          "towns（复数，所以用 have）",
          "manufacturing（动名词）",
          "security（不可数单数名词，所以用 has）",
          "2015（决定时态也决定单复数）"
        ],
        answer: 2,
        explain: "in manufacturing towns 是介词定语修饰 security，真正主语是单数不可数名词 security。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 evaporate 的正确现在完成时形式：",
        answerText: "has evaporated",
        acceptedAnswers: ["has evaporated"],
        explain: "Since 2015 用现在完成时，单数主语 security 配 has evaporated。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 reveal 的正确现在完成时形式：",
        answerText: "have revealed",
        acceptedAnswers: ["have revealed"],
        explain: "municipal surveys 为复数，填 have revealed。"
      }
    ]
  },

  // 6. 过去完成时 (past_perf)
  {
    id: "grp_tense_past_perf_1",
    category: "tense",
    subtopic: "past_perf",
    tag: "过去完成时 · By the time 过去时间点",
    defaultReason: "时态先后逻辑混淆",
    sentence: "By the time the new safety charter took effect in 2016, several agencies ____(1)____ (adopt) stricter rules and ____(2)____ (issue) clear age guidelines.",
    focusText: "By the time the new safety charter took effect in 2016",
    intent: "吃透“By the time + 一般过去时，主句用过去完成时（过去的过去）”时间轴逻辑。",
    point: "took effect（2016年）是过去时间基准点，在此之前已做完的两件事均用 had + 过去分词。",
    meaning: "到2016年新安全宪章生效之时，几家机构此前已经采纳了更严格的规则并发布了明确的年龄指南。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】从句谓语 took effect 是一般过去时（2016年），主句两个动作发生在“生效之前”，这属于哪种时间概念？",
        options: [
          "现在的完成状态（现在完成时）",
          "“过去的过去”，即过去某时刻前已完成（过去完成时）",
          "过去正在进行的动作（过去进行时）",
          "一般将来时"
        ],
        answer: 1,
        explain: "以过去时间点 took effect 为参照，发生在它之前的动作就是“过去的过去”，用过去完成时。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 adopt 的正确过去完成时形式：",
        answerText: "had adopted",
        acceptedAnswers: ["had adopted"],
        explain: "过去完成时结构为 had + 过去分词（不分单复数），填 had adopted。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 issue 的正确过去完成时形式（注意可承接或完整写出 had issued）：",
        answerText: "had issued",
        acceptedAnswers: ["had issued", "issued"],
        explain: "完整过去完成时形式为 had issued（若承接前面 had 省略助动词时可写 issued，两者均判对）。"
      }
    ]
  },
  {
    id: "grp_tense_past_perf_2",
    category: "tense",
    subtopic: "past_perf",
    tag: "过去完成时 · 宾语从句时态呼应",
    defaultReason: "时态先后逻辑混淆",
    sentence: "Researchers realized yesterday that an earlier study ____(1)____ (overlook) regional gaps and ____(2)____ (misread) rural survey data.",
    focusText: "realized yesterday",
    intent: "考查新闻与科研报道中常见的“过去式主句 + 宾语从句退一步用过去完成时”呼应。",
    point: "realized（昨天意识到）已是过去时，而更早的研究在此之前早已犯下遗漏与误读，故从句用 had done。",
    meaning: "研究人员昨天意识到，此前的一项研究忽略了地区差距并误读了农村调查数据。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】主句谓语是昨天发生的 realized，宾语从句描述“更早研究此前就已犯下的错误”，应如何处理时态？",
        options: [
          "用一般现在时，表客观事实",
          "用过去完成时（had + 过去分词），体现比 realized 更早发生",
          "用现在完成时，与昨天对齐",
          "用一般将来时"
        ],
        answer: 1,
        explain: "宾语从句动作先于过去时主句动作 realized 发生，必须用过去完成时。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 overlook 的正确过去完成时形式：",
        answerText: "had overlooked",
        acceptedAnswers: ["had overlooked"],
        explain: "过去完成时构成 had + overlooked，填 had overlooked。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空不规则动词 misread 的正确过去完成时形式（注意 read 过去分词拼写）：",
        answerText: "had misread",
        acceptedAnswers: ["had misread", "misread"],
        explain: "read -> read -> read，故 misread 的过去分词仍拼作 misread，完整形式为 had misread。"
      }
    ]
  },

  // 7. 现在完成进行时 (pres_perf_prog)
  {
    id: "grp_tense_pres_perf_prog_1",
    category: "tense",
    subtopic: "pres_perf_prog",
    tag: "现在完成进行时 · 持续至今仍在进行",
    defaultReason: "完成时态概念不清",
    sentence: "For over ten years, cognitive scientists ____(1)____ (study) screen habits, and Dr. Lin ____(2)____ (track) student attention spans since 2018.",
    focusText: "For over ten years",
    intent: "体会现在完成进行时“始于过去、一直持续到现在、并且还在继续”的语义特征及单复数助动词。",
    point: "have/has been + V-ing：scientists 复数用 have been studying；Dr. Lin 单数用 has been tracking。",
    meaning: "十多年来，认知科学家一直在研究屏幕习惯，林博士自2018年以来也一直在追踪学生的注意力持续时间。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】想强调动作“十年前开始、一直持续到现在且目前仍在继续进行”，哪种结构最贴切？",
        options: [
          "一般过去时（did）",
          "现在完成进行时（have/has been doing）",
          "过去进行时（was/were doing）",
          "一般将来时（will do）"
        ],
        answer: 1,
        explain: "现在完成进行时兼具“持续至今”与“动作仍在进行”两重含义。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 study 的正确现在完成进行时形式（注意复数主语与去/留 y）：",
        answerText: "have been studying",
        acceptedAnswers: ["have been studying"],
        explain: "现在分词可以直接在 y 后加 -ing（studying），复数主语填 have been studying。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 track 的正确现在完成进行时形式（注意单数主语 Dr. Lin）：",
        answerText: "has been tracking",
        acceptedAnswers: ["has been tracking"],
        explain: "Dr. Lin 为单数第三人称，填 has been tracking。"
      }
    ]
  },
  {
    id: "grp_tense_pres_perf_prog_2",
    category: "tense",
    subtopic: "pres_perf_prog",
    tag: "现在完成进行时 · 社区长期持续行动",
    defaultReason: "动词变形拼写错误",
    sentence: "Since last autumn, local communities ____(1)____ (invest) weekend hours in pocket parks, while the city bureau ____(2)____ (test) solar lights along paths.",
    focusText: "Since last autumn",
    intent: "对比同一句子中复数与单数主语的现在完成进行时构成（have been + V-ing vs. has been + V-ing）。",
    point: "Since last autumn 贯穿至今；communities 配 have been investing；the city bureau 配 has been testing。",
    meaning: "自去年秋天以来，当地社区居民一直在周末投入时间维护口袋公园，同时市政局一直在沿路测试太阳能灯。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】第 (1) 空主语 communities 与第 (2) 空主语 the city bureau 在现在完成进行时中助动词有何区别？",
        options: [
          "两处都要用 have been",
          "第 (1) 空复数用 have been，第 (2) 空单数机构名词用 has been",
          "两处都要用 had been",
          "第 (1) 空用 are，第 (2) 空用 is"
        ],
        answer: 1,
        explain: "现在完成进行时由“have/has + been + V-ing”构成，需按主语单复数选择 have 或 has。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 invest 的正确现在完成进行时形式：",
        answerText: "have been investing",
        acceptedAnswers: ["have been investing"],
        explain: "communities 为复数，填 have been investing。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 test 的正确现在完成进行时形式：",
        answerText: "has been testing",
        acceptedAnswers: ["has been testing"],
        explain: "the city bureau 为单数，填 has been testing。"
      }
    ]
  },

  // 8. 将来完成时 (fut_perf)
  {
    id: "grp_tense_fut_perf_1",
    category: "tense",
    subtopic: "fut_perf",
    tag: "将来完成时 · By + 将来年份",
    defaultReason: "时间标志词误判",
    sentence: "By the end of 2030, the coastal city ____(1)____ (complete) three green plants and engineers ____(2)____ (upgrade) the entire water grid.",
    focusText: "By the end of 2030",
    intent: "掌握“by + 将来时间点”触发将来完成时（will have done）这一考研高频必拿分考点。",
    point: "By the end of 2030 表示“截至2030年底将已经完成”，两处均用 will have + 过去分词。",
    meaning: "到2030年底，这座沿海城市将已建成三座绿色工厂，工程师们也将已升级完整个供水网络。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】看到“By the end of + 将来年份（2030）”时，最核心的动作含义是？",
        options: [
          "2030 年底才刚刚开始动工",
          "截止到 2030 年底那个将来时间点之前，动作“将已经完成”",
          "动作目前已经全部完成",
          "动作在过去完成了"
        ],
        answer: 1,
        explain: "“by + 将来时间”标志到将来某节点为止动作已经圆满完成，对应将来完成时。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 complete 的正确将来完成时形式：",
        answerText: "will have completed",
        acceptedAnswers: ["will have completed"],
        explain: "将来完成时结构为 will have + 过去分词，complete 去 e 加 -ed，填 will have completed。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 upgrade 的正确将来完成时形式：",
        answerText: "will have upgraded",
        acceptedAnswers: ["will have upgraded"],
        explain: "upgrade 过去分词为 upgraded，故填 will have upgraded。"
      }
    ]
  },
  {
    id: "grp_tense_fut_perf_2",
    category: "tense",
    subtopic: "fut_perf",
    tag: "将来完成时 · By the time + 现在表将来",
    defaultReason: "主将从现规则遗忘",
    sentence: "By the time next semester begins, the library ____(1)____ (digitize) its core archives and staff ____(2)____ (launch) the new search portal.",
    focusText: "By the time next semester begins",
    intent: "综合对比“By the time + 一般现在时表将来”时，主句使用将来完成时的严谨时态搭配。",
    point: "begins 用一般现在时表将来时间点，主句“到开学时已数字化完毕/已上线”填 will have + 过去分词。",
    meaning: "到下学期开学时，图书馆将已完成核心档案的数字化工作，工作人员也将已上线新的检索门户。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【时态诊断】时间从句 By the time next semester begins 用一般现在时 begins 表将来，此时主句用什么时态？",
        options: [
          "过去完成时",
          "将来完成时（will have + 过去分词）",
          "一般过去时",
          "现在进行时"
        ],
        answer: 1,
        explain: "从句用现时表将来基准点，主句表达“到那时之前将已完成”，使用将来完成时。"
      },
      {
        subId: "q2",
        type: "blank",
        prompt: "2.【填空(1)】请填入第 (1) 空动词 digitize 的正确将来完成时形式：",
        answerText: "will have digitized",
        acceptedAnswers: ["will have digitized"],
        explain: "digitize 以 e 结尾直接加 -d，填 will have digitized。"
      },
      {
        subId: "q3",
        type: "blank",
        prompt: "3.【填空(2)】请填入第 (2) 空动词 launch 的正确将来完成时形式：",
        answerText: "will have launched",
        acceptedAnswers: ["will have launched"],
        explain: "launch 过去分词为 launched，填 will have launched。"
      }
    ]
  },

  /* ==================== 三、固定搭配（直接显示大题 = 5大题 × 3选择小题 = 15小题） ==================== */
  {
    id: "grp_colloc_1",
    category: "collocation",
    subtopic: "all",
    tag: "固定搭配 · attribute...to 与因果辨析",
    defaultReason: "动词介词搭配混淆",
    sentence: "Researchers attribute the sharp decline in print readership largely ____(1)____ mobile media, rather than blaming readers' lack of interest ____(2)____ serious news.",
    focusText: "attribute",
    intent: "围绕同一考研因果句，一站式掌握 attribute A to B 介词搭配、熟词辨析与 lack of 固定结构。",
    point: "attribute A to B（把 A 归因于 B）；contribute A to B（把 A 贡献给 B）；lack of + n.（缺乏某物）。",
    meaning: "研究人员将纸媒读者数量的急剧下降主要归因于移动媒体，而非责怪读者对严肃新闻缺乏兴趣。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【介词选词】第 (1) 空表达“把……归因于……”，attribute 应与哪个介词搭配？",
        options: ["for", "to", "with", "from"],
        answer: 1,
        explain: "固定搭配 attribute A to B（把结果 A 归因于原因 B）。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【关联搭配】第 (2) 空表达“对严肃新闻的兴趣”，interest 后通常接哪个介词？",
        options: ["in", "at", "for", "by"],
        answer: 0,
        explain: "固定搭配 interest in sth.（对某事的兴趣），不可误用 for。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【近义迁移】下列哪个短语在考研中不能用来替换句中的 attribute ... to（把……归因于）？",
        options: [
          "ascribe ... to",
          "owe ... to",
          "contribute ... to（贡献给……）",
          "blame ... on（归咎于）"
        ],
        answer: 2,
        explain: "contribute A to B 意为“把 A 捐献/投稿给 B”（而 contribute to B 才表“有助于/导致 B”），与 attribute A to B 方向不同。"
      }
    ]
  },
  {
    id: "grp_colloc_2",
    category: "collocation",
    subtopic: "all",
    tag: "固定搭配 · be subject to 与熟词僻义",
    defaultReason: "形容词介词搭配不熟",
    sentence: "Large tech platforms are increasingly subject ____(1)____ strict public scrutiny, making them refrain ____(2)____ opaque data collection.",
    focusText: "subject",
    intent: "深度结合考研真题高频形容词短语 be subject to 与动词搭配 refrain from。",
    point: "be subject to（受制于、易受……影响）；refrain from (doing) sth.（克制自己不做某事）。",
    meaning: "大型科技平台正日益受到严格的公众审查约束，这迫使它们克制不透明的数据收集行为。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【介词选词】第 (1) 空表达“受……约束”，be subject 后固定接哪个介词？",
        options: ["in", "on", "to", "by"],
        answer: 2,
        explain: "be subject to + n. 为固定搭配，to 为介词。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【关联搭配】第 (2) 空表达“克制、避免做某事”，refrain 后固定接哪个介词？",
        options: ["of", "from", "against", "away"],
        answer: 1,
        explain: "refrain from (doing) sth. = 忍住不做某事、克制避免。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【熟词僻义】句中 subject 在 be subject to 短语里作形容词，它的精准含义是？",
        options: [
          "作为课程主题的",
          "受制于……的、易受……影响的",
          "主观臆断的",
          "处于领导地位的"
        ],
        answer: 1,
        explain: "subject 作名词常考“学科/主题”，作形容词常考“受……支配/约束（be subject to）”。"
      }
    ]
  },
  {
    id: "grp_colloc_3",
    category: "collocation",
    subtopic: "all",
    tag: "固定搭配 · impinge on 与 deprive of",
    defaultReason: "动词介词搭配混淆",
    sentence: "Extreme dieting sites end up impinging ____(1)____ teenagers' health and depriving them ____(2)____ a balanced body image.",
    focusText: "impinging",
    intent: "串联 2016 英一 Text 1 真题词组 impinge on 与完形高频搭配 deprive sb. of sth.。",
    point: "impinge on / upon（损害、危害）；deprive sb. of sth.（剥夺某人某物，千万别选 from）。",
    meaning: "极端节食网站最终会损害青少年的健康，并剥夺他们形成均衡身材观念的机会。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【介词选词】第 (1) 空源自 2016 英一真题句：impinge 搭配哪个介词表示“损害、侵犯”？",
        options: ["on", "at", "for", "with"],
        answer: 0,
        explain: "impinge on / upon sth. 意为“对……造成损害/负面影响”。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【关联搭配】第 (2) 空表达“剥夺某人某物”，deprive them 后固定接哪个介词？",
        options: ["from", "of", "away", "out"],
        answer: 1,
        explain: "固定结构 deprive + 对象 + of + 事物（类似 rob sb. of sth.）。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【真题同义替换】在 2016 英一真题第 22 题中，impinging on 最接近下面哪个表达？",
        options: [
          "heightening the value of（提升价值）",
          "indicating the state of（表明状态）",
          "doing harm to（造成伤害）",
          "losing faith in（失去信心）"
        ],
        answer: 2,
        explain: "impinging on health 与选项 doing harm to health 精准同义替换。"
      }
    ]
  },
  {
    id: "grp_colloc_4",
    category: "collocation",
    subtopic: "all",
    tag: "固定搭配 · subscribe to 与 compensate for",
    defaultReason: "近义短语辨析偏差",
    sentence: "Few educators subscribe ____(1)____ outdated stereotypes, yet extra practice can still compensate ____(2)____ early learning gaps.",
    focusText: "subscribe",
    intent: "攻克考研高分表达 subscribe to（赞同观点）与 2019 英二真题词组 compensate for（弥补）。",
    point: "subscribe to + 观点（赞同、支持）；compensate for（弥补、补偿，相当于 make up for）。",
    meaning: "很少有教育者赞同过时的刻板印象，但额外的练习依然能够弥补早期的学习差距。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【介词选词】第 (1) 空表达“赞同、认同某种观点”，subscribe 后固定接？",
        options: ["for", "to", "with", "in"],
        answer: 1,
        explain: "subscribe to a view / stereotype 表示“赞同、认可某一观点”。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【关联搭配】第 (2) 空表达“弥补学习差距”，compensate 后固定接？",
        options: ["to", "for", "on", "with"],
        answer: 1,
        explain: "compensate for sth. = 弥补、补偿某种不足（源自 2019 英二 Text 1 真题）。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【近义短语】下列哪一项与本句中 compensate for 的含义最一致？",
        options: [
          "make up for（弥补）",
          "give up on（放弃）",
          "look down on（轻视）",
          "break away from（脱离）"
        ],
        answer: 0,
        explain: "make up for 与 compensate for 均表示“弥补（缺口/不足）”。"
      }
    ]
  },
  {
    id: "grp_colloc_5",
    category: "collocation",
    subtopic: "all",
    tag: "固定搭配 · at the expense of 与 give way to",
    defaultReason: "名词固定短语误用",
    sentence: "Pursuing short-term growth ____(1)____ the expense of ecology is unwise; megaprojects must give ____(2)____ to sustainable planning.",
    focusText: "the expense of",
    intent: "围绕考研写作与阅读核心高频短语，辨析“以……为代价”与“give + 名词 + to”短语家族。",
    point: "at the expense of（以牺牲……为代价）；give way to（让位于、被……取代）。",
    meaning: "以牺牲生态为代价追求短期增长是不明智的；超大型工程必须让位于可持续规划。",
    subQuestions: [
      {
        subId: "q1",
        type: "choice",
        prompt: "1.【介词选词】第 (1) 空表达“以牺牲生态为代价”，固定介词短语是 ________ the expense of？",
        options: ["in", "at", "on", "by"],
        answer: 1,
        explain: "固定短语 at the expense of（等价于 at the cost of）。"
      },
      {
        subId: "q2",
        type: "choice",
        prompt: "2.【固定名词】第 (2) 空表达“让位于可持续规划”，give ________ to 中应填入哪个名词？",
        options: ["way", "rise", "birth", "hand"],
        answer: 0,
        explain: "give way to = 让步于、让位于、被……替代。"
      },
      {
        subId: "q3",
        type: "choice",
        prompt: "3.【短语家族辨析】如果在完形填空中把第 (2) 空所在句改成“引发了新争议”，对应的 give 短语应是？",
        options: [
          "give way to（让位于）",
          "give rise to（引起、导致）",
          "give in to（向……屈服）",
          "give back to（回馈给）"
        ],
        answer: 1,
        explain: "give rise to 意为“引起、导致”，是考研高频“give + n. + to”易混短语之一。"
      }
    ]
  }
];
