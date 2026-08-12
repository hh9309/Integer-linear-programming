import React, { useState, useMemo } from "react";
import {
  BookOpen,
  Lightbulb,
  Search,
  ArrowRight,
  GraduationCap,
  Sparkles,
  GitFork,
  Binary,
  SlidersHorizontal,
  Calculator,
  ShieldAlert,
  Scale,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Zap,
  BookmarkCheck,
  Layers,
  Code
} from "lucide-react";
import { SliceTab } from "../types/lp";

interface KnowledgeGuideViewProps {
  onNavigateTab: (tab: SliceTab) => void;
}

interface KnowledgeTopic {
  id: string;
  category: "fundamentals" | "algorithms" | "classic_problems" | "modeling_tricks" | "faq";
  categoryLabel: string;
  title: string;
  subtitle: string;
  icon: any;
  summary: string;
  latexFormula?: string;
  details: string[];
  keyTakeaway: string;
  recommendedTab?: SliceTab;
  recommendedTabLabel?: string;
}

export const KnowledgeGuideView: React.FC<KnowledgeGuideViewProps> = ({
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>("bnd_pruning");
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number | null>>({
    1: null,
    2: null,
    3: null,
  });

  // Comprehensive Knowledge Base Dataset
  const topics: KnowledgeTopic[] = [
    {
      id: "lp_relaxation",
      category: "fundamentals",
      categoryLabel: "基础理论",
      title: "连续 LP 松弛 (LP Relaxation)",
      subtitle: "整数规划的可行域界限起点",
      icon: Scale,
      summary: "将整数规划 (IP) 中决策变量的整数约束去掉，转化为连续线性规划 (LP) 进行快速求解。",
      latexFormula: "\\max \\, Z_{LP} \\quad \\text{s.t.} \\quad A x \\le b, \\, x \\ge 0 \\quad (\\text{去掉 } x \\in \\mathbb{Z}^n)",
      details: [
        "对于最大化问题，松弛 LP 的目标极值是原整数规划的上界：Z_LP* ≥ Z_IP*。",
        "如果松弛 LP 无可行解 (Infeasible)，则原整数规划也必定无可行解。",
        "如果松弛 LP 得到全整数解，则该解直接就是原整数规划的全局最优解！",
        "松弛解中变量出现小数（如 x1 = 2.4），即为下一步分枝定界 (Branching) 的切入点。"
      ],
      keyTakeaway: "LP 松弛是所有现代 MIP 求解器（如 Gurobi, CPLEX, SCIP）计算全局边界 (Global Bound) 的第一步。",
      recommendedTab: "theory",
      recommendedTabLabel: "前往【1. 松弛理论】查看几何推导"
    },
    {
      id: "bnd_pruning",
      category: "algorithms",
      categoryLabel: "求解算法",
      title: "分枝定界法与三大剪枝准则 (Branch & Bound)",
      subtitle: "隐式搜索整型可行解树的精髓",
      icon: GitFork,
      summary: "通过将可行域不断划分为子问题（分枝），并利用松弛 LP 目标值作为定界依据进行有策略的剪枝。",
      latexFormula: "x_k \\le \\lfloor \\bar{x}_k \\rfloor \\quad \\text{或} \\quad x_k \\ge \\lceil \\bar{x}_k \\rceil",
      details: [
        "准则 1【界限剪枝 (Pruned by Bound)】：子问题的松弛 LP 目标值比当前已知的最佳整数解还要差，无需继续分枝。",
        "准则 2【整数可行剪枝 (Pruned by Integrality)】：子问题解出全整数可行解，更新全局已知最佳整数解 (Incumbent) 后终止该分支。",
        "准则 3【不可行剪枝 (Pruned by Infeasibility)】：子问题的线性约束组无解，直接剪枝。"
      ],
      keyTakeaway: "剪枝的效率决定了算法能否在指数级空间中迅速收敛。最佳优先 (Best-bound) 策略通常能最快提升下界。",
      recommendedTab: "bb_tree",
      recommendedTabLabel: "前往【3. 分枝定界树】观察交互式分枝"
    },
    {
      id: "implicit_enum",
      category: "algorithms",
      categoryLabel: "求解算法",
      title: "0-1 隐枚举法 (Implicit Enumeration)",
      subtitle: "针对 0-1 决策规划的列举剪枝策略",
      icon: Binary,
      summary: "针对所有决策变量均为 0 或 1 的规划问题，利用自由变量组合的极端界限迅速剔除不可能超越现行最优解的支系。",
      latexFormula: "\\sum_{j \\in S^+} c_j x_j + \\sum_{j \\in S^{free}, c_j > 0} c_j < Z_{best}",
      details: [
        "变量状态分为：固定为 1、固定为 0、自由变量 (Free variable)。",
        "利用辅助检查约束 (Filter Constraints)：若自由变量全取有利值仍无法满足约束或无法超越现行最优解 Z，直接隐枚举剪枝。",
        "相比于穷举 2^n 个组合，隐枚举法通常只需要搜索一小部分节点即可完成完备证明。"
      ],
      keyTakeaway: "适合规模较小或逻辑约束极强的 0-1 纯整数规划问题，可免去复杂的单纯形表矩阵计算。",
      recommendedTab: "implicit_enum",
      recommendedTabLabel: "前往【4. 0-1 隐枚举】体验逐步隐式检验"
    },
    {
      id: "big_m_trick",
      category: "modeling_tricks",
      categoryLabel: "建模技巧",
      title: "Big-M 条件逻辑与逻辑开关 (Big-M Technique)",
      subtitle: "将 If-Then 条件转化为线性约束",
      icon: Calculator,
      summary: "利用二值变量 y ∈ {0, 1} 和足够大的常数 M，将逻辑条件（如开关控制、选择性激活）表达为标准的线性不等式。",
      latexFormula: "A x \\le b + M(1 - y) \\quad (y = 1 \\implies A x \\le b)",
      details: [
        "If-Then 表达：当 y = 1 时约束 Ax ≤ b 生效；当 y = 0 时，Ax ≤ b + M 自动松弛失效。",
        "二选一约束 (Either-Or)：g1(x) ≤ M(1-y) 且 g2(x) ≤ My，保证 y=1 时 g1 生效，y=0 时 g2 生效。",
        "固定成本 (Fixed Charge)：生产线开启成本，x ≤ M·y，即生产量 x > 0 时必须付费开启 y = 1。"
      ],
      keyTakeaway: "M 的选择至关重要：M 过小会导致剪掉有效解，M 过大（如 10^9）会导致病态矩阵与极严重的数值不稳定！",
      recommendedTab: "sandbox",
      recommendedTabLabel: "前往【2. 模型沙盒】编辑包含 Big-M 的约束"
    },
    {
      id: "knapsack_problem",
      category: "classic_problems",
      categoryLabel: "NP-Hard 经典问题",
      title: "0-1 背包问题 (0-1 Knapsack Problem)",
      subtitle: "最经典的资源受限组合优化模型",
      icon: BookmarkCheck,
      summary: "在限定容量的背包中装入物品，使得物品总重量不超过上限且总价值最大化。",
      latexFormula: "\\max \\sum_{i=1}^n v_i x_i \\quad \\text{s.t.} \\quad \\sum_{i=1}^n w_i x_i \\le W, \\, x_i \\in \\{0, 1\\}",
      details: [
        "连续松弛解的贪心解法：按单位重量价值比 v_i / w_i 降序排列，装满前 k-1 个，第 k 个物品取分数（贪心界）。",
        "分枝定界在此问题上的效率极高，通常只需分枝若干深度即可剪枝完结。",
        "广泛用于资本预算 (Capital Budgeting)、设备选型与下料优化问题。"
      ],
      keyTakeaway: "0-1 背包问题是伪多项式时间可解问题（可通过动态规划 DP 求解），也是理解 IP 算法的基石。",
      recommendedTab: "cases",
      recommendedTabLabel: "前往【5. 六大案例】载入 0-1 背包模型"
    },
    {
      id: "tsp_subtour",
      category: "classic_problems",
      categoryLabel: "NP-Hard 经典问题",
      title: "旅行商问题与破环约束 (TSP & Subtour Elimination)",
      subtitle: "图论路径优化与割平面分支",
      icon: Layers,
      summary: "寻找访问所有城市且仅访问一次的最短闭合回路，关键在于如何用线性约束破除“孤立子回路”。",
      latexFormula: "\\sum_{i \\in S, j \\in S} x_{ij} \\le |S| - 1 \\quad \\forall S \\subset V, \\, 2 \\le |S| \\le n-1 \\quad (DFJ 约束)",
      details: [
        "DFJ 破环约束：对于顶点的任何真子集 S，边数不能超过 |S|-1，防止内部形成封闭小环。",
        "MTZ 破环约束：引入辅助连续变量 u_i 表达到达序号，约束数减少至 O(n^2)。",
        "割平面法 (Branch & Cut) 在求解 TSP 时，通常动态插入被违反的破环约束，而非一次性列出 2^n 个约束。"
      ],
      keyTakeaway: "TSP 展演了现代求解器（如 Gurobi）中分支割平面 (Branch and Cut) 和惰性约束 (Lazy Constraints) 的强大威力。",
      recommendedTab: "cases",
      recommendedTabLabel: "前往【5. 六大案例】载入巡检回路模型"
    },
    {
      id: "tum_matrix",
      category: "faq",
      categoryLabel: "常见陷阱与 FAQ",
      title: "完全单模矩阵 (Totally Unimodular Matrix, TUM)",
      subtitle: "免去分支定界、LP 松弛直接出整数解的奇迹",
      icon: ShieldAlert,
      summary: "若约束矩阵 A 的任意方阵子行列式值均属于 {-1, 0, 1}，且 RHS 为整数，则 LP 松弛解必为全整数！",
      latexFormula: "\\det(A') \\in \\{-1, 0, 1\\} \\implies v_i(LP) \\in \\mathbb{Z}",
      details: [
        "经典 TUM 场景：网络流问题（最大流、最小费用最大流）、匹配问题、指派问题（匈牙利算法背景）。",
        "满足 TUM 的整数规划问题无需进行分枝定界，只需用单纯形法 (Simplex) 求解 LP 松弛，即可 100% 获得纯整数最优解。",
        "判断技巧：若矩阵每列最多包含两个非零元素，且元素为 1 或 -1，行可划分为两组使得和抵消，则为 TUM。"
      ],
      keyTakeaway: "在建模时优先将问题重构为具有 TUM 结构的网络流形式，可将 NP-Hard 问题降维为多项式时间可解！"
    },
    {
      id: "symmetry_breaking",
      category: "faq",
      categoryLabel: "常见陷阱与 FAQ",
      title: "破对称约束与搜索树爆炸 (Symmetry Breaking)",
      subtitle: "避免求解器在等价解空间中做无用功",
      icon: Lightbulb,
      summary: "当模型中存在多个完全等价的实体（如相同的 3 台机器、同规格的 5 个仓库）时，解空间存在巨大的对称性。",
      latexFormula: "x_1 \\ge x_2 \\ge x_3 \\ge \\dots \\ge x_k \\quad (强制顺序破对称)",
      details: [
        "如果不破对称，分枝定界树会在形如 (1,0,0), (0,1,0), (0,0,1) 的等价镜像分支上重复搜索，导致节点数爆炸。",
        "解决方案：显式加入顺序约束（如 x_1 ≥ x_2 ≥ x_3），强制赋予实体编号大小顺序。",
        "现代求解器内置的 Presolve 阶段也会尝试自动识别并破除对称。"
      ],
      keyTakeaway: "加入一条简单的 x_1 ≥ x_2 破对称约束，能将求解速度提升 100 倍以上！"
    }
  ];

  // Category options
  const categories = [
    { id: "all", label: "全部内容 (All)" },
    { id: "fundamentals", label: "基础理论" },
    { id: "algorithms", label: "求解算法" },
    { id: "classic_problems", label: "NP-Hard 经典问题" },
    { id: "modeling_tricks", label: "建模技巧 & Big-M" },
    { id: "faq", label: "常见陷阱与 FAQ" },
  ];

  // Filtered topics
  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      const matchesCategory = activeCategory === "all" || t.category === activeCategory;
      const matchesQuery =
        searchQuery.trim() === "" ||
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.details.some((d) => d.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, searchQuery]);

  // Quiz Interaction Handler
  const handleSelectQuizOption = (qId: number, optionIdx: number) => {
    setQuizAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      {/* Top Banner & Search Header */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-indigo-500/20 relative overflow-hidden">
        {/* Subtle Ambient Shapes */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-40 -top-10 w-48 h-48 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl space-y-4">
          <div className="flex items-center space-x-2 text-indigo-400 font-mono text-xs font-bold uppercase tracking-wider">
            <GraduationCap className="w-4 h-4 text-indigo-400" />
            <span>INTEGER PROGRAMMING KNOWLEDGE GUIDE · 8. 知识导引</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            整数规划与组合优化理论导引与建模手册
          </h1>

          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-3xl">
            收录从 <strong className="text-indigo-300">LP 松弛理论</strong>、<strong className="text-indigo-300">分枝定界剪枝三准则</strong> 到 <strong className="text-indigo-300">Big-M 条件逻辑转化</strong> 与 <strong className="text-indigo-300">破对称技巧</strong> 的精炼核心概念与算法全景，助力深入理解算法机理。
          </p>

          {/* Search Bar */}
          <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索概念、公式（如 Big-M, 剪枝, TSP, TUM）..."
                className="w-full bg-slate-800/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner"
              />
            </div>

            <div className="flex items-center space-x-2 text-xs text-slate-400 font-mono">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>共收录 8 大精选专题模块</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
              activeCategory === cat.id
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Main Knowledge Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredTopics.map((topic) => {
          const IconComponent = topic.icon;
          const isExpanded = expandedTopicId === topic.id;

          return (
            <div
              key={topic.id}
              className={`bg-white rounded-xl border transition-all duration-200 shadow-sm hover:shadow-md flex flex-col justify-between overflow-hidden ${
                isExpanded ? "border-indigo-400 ring-2 ring-indigo-500/10" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="p-5 space-y-4">
                {/* Header Badge & Title */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 bg-indigo-50 rounded-lg text-indigo-600 border border-indigo-100">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          {topic.categoryLabel}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        {topic.title}
                      </h3>
                    </div>
                  </div>

                  <button
                    onClick={() => setExpandedTopicId(isExpanded ? null : topic.id)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                    title={isExpanded ? "折叠" : "展开详情"}
                  >
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-indigo-600" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  {topic.summary}
                </p>

                {/* LaTeX / Math Highlight Box */}
                {topic.latexFormula && (
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 font-mono text-xs text-indigo-300 overflow-x-auto shadow-inner">
                    <div className="text-[10px] text-slate-500 font-sans mb-1 font-semibold">核心数学公式表达式:</div>
                    <div className="font-bold text-white tracking-wide">
                      {topic.latexFormula}
                    </div>
                  </div>
                )}

                {/* Expandable Deep Content */}
                {isExpanded && (
                  <div className="space-y-3 pt-3 border-t border-slate-100 animate-fadeIn">
                    <div className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                      <span>深入解析与核心机理:</span>
                    </div>

                    <ul className="space-y-2 text-xs text-slate-700">
                      {topic.details.map((detail, idx) => (
                        <li key={idx} className="flex items-start space-x-2 leading-relaxed">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="p-3 bg-indigo-50/80 rounded-lg border border-indigo-100 text-xs text-indigo-950 font-medium leading-relaxed">
                      <strong className="text-indigo-700 font-bold">💡 核心要领 (Key Takeaway): </strong>
                      {topic.keyTakeaway}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Action Jump Button */}
              {topic.recommendedTab && (
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-medium">实验室切片联动实操:</span>
                  <button
                    onClick={() => onNavigateTab(topic.recommendedTab!)}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center space-x-1 transition-colors group"
                  >
                    <span>{topic.recommendedTabLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Quick Quiz & Formula Reference Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="p-2.5 bg-amber-500/10 rounded-xl text-amber-600 border border-amber-500/20">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              知识巩固与概念自测卡 (Interactive Concept Check)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              测试对分枝定界、Big-M 与剪枝条件的理解，实时诊断概念掌握度
            </p>
          </div>
        </div>

        {/* Quiz Questions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Question 1 */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded text-[10px]">Q1 · 松弛理论</span>
            </div>
            <p className="text-xs font-bold text-slate-900 leading-snug">
              对于最大化问题 (Max Z)，其 LP 松弛极值 Z_LP 与纯整数最优解 Z_IP 的关系是？
            </p>
            <div className="space-y-1.5 text-xs">
              {[
                "Z_LP* ≥ Z_IP* (松弛解提供极值上界)",
                "Z_LP* ≤ Z_IP* (松弛解提供极值下界)",
                "Z_LP* 永远等于 Z_IP*",
              ].map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectQuizOption(1, idx)}
                  className={`w-full text-left p-2 rounded border transition-all text-xs ${
                    quizAnswers[1] === idx
                      ? idx === 0
                        ? "bg-emerald-50 border-emerald-400 text-emerald-900 font-bold"
                        : "bg-rose-50 border-rose-300 text-rose-900"
                      : "bg-white border-slate-200 hover:bg-slate-100 text-slate-700"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {quizAnswers[1] !== null && (
              <div className="text-[11px] pt-1 font-medium">
                {quizAnswers[1] === 0 ? (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 正确！最大化问题的连续松弛解必然大于或等于纯整数最优解。
                  </span>
                ) : (
                  <span className="text-rose-600 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> 不准确。提示：消去整数限制后可行域扩大，极值只增不减。
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Question 2 */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded text-[10px]">Q2 · 分枝剪枝</span>
            </div>
            <p className="text-xs font-bold text-slate-900 leading-snug">
              在分枝定界过程中，若某子问题的松弛 LP 得到全整数解，应采取何种操作？
            </p>
            <div className="space-y-1.5 text-xs">
              {[
                "更新全局已知最佳整数解 Z_best，并终止该分支继续分枝",
                "对该节点继续拆分变量进一步分枝",
                "直接判定整个模型无解并退出算法",
              ].map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectQuizOption(2, idx)}
                  className={`w-full text-left p-2 rounded border transition-all text-xs ${
                    quizAnswers[2] === idx
                      ? idx === 0
                        ? "bg-emerald-50 border-emerald-400 text-emerald-900 font-bold"
                        : "bg-rose-50 border-rose-300 text-rose-900"
                      : "bg-white border-slate-200 hover:bg-slate-100 text-slate-700"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {quizAnswers[2] !== null && (
              <div className="text-[11px] pt-1 font-medium">
                {quizAnswers[2] === 0 ? (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 正确！已获得该分支下的全整数解，无需再分枝，更新边界即可剪枝。
                  </span>
                ) : (
                  <span className="text-rose-600 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> 不准确。提示：全整数解已经满足所有整型约束，属于有效可行解。
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Question 3 */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded text-[10px]">Q3 · Big-M 建模</span>
            </div>
            <p className="text-xs font-bold text-slate-900 leading-snug">
              在 Big-M 建模技巧中，如果将 Big-M 的数值设得极其巨大（如 M = 10^12），会引发什么后果？
            </p>
            <div className="space-y-1.5 text-xs">
              {[
                "产生矩阵数值病态 (Ill-conditioning)，导致求解器浮点误差与计算失败",
                "算法求解速度会提升 10 倍",
                "模型自动转化为完全单模矩阵",
              ].map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectQuizOption(3, idx)}
                  className={`w-full text-left p-2 rounded border transition-all text-xs ${
                    quizAnswers[3] === idx
                      ? idx === 0
                        ? "bg-emerald-50 border-emerald-400 text-emerald-900 font-bold"
                        : "bg-rose-50 border-rose-300 text-rose-900"
                      : "bg-white border-slate-200 hover:bg-slate-100 text-slate-700"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {quizAnswers[3] !== null && (
              <div className="text-[11px] pt-1 font-medium">
                {quizAnswers[3] === 0 ? (
                  <span className="text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 正确！过大的 M 会导致矩阵状态数极高，引起单纯形法数值误差与伪可行。
                  </span>
                ) : (
                  <span className="text-rose-600 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> 不准确。提示：过于巨大的数值差会导致计算机双精度浮点数丢失。
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
