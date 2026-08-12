import React, { useState, useMemo } from "react";
import { MIPModel, ImplicitEnumStep } from "../types/lp";
import { runImplicitEnumeration } from "../lib/implicitEnumeration";
import {
  ListFilter,
  CheckCircle2,
  XCircle,
  Scissors,
  Sparkles,
  Zap,
  Info,
  Layers,
  Search,
  SlidersHorizontal,
  ChevronRight,
  TrendingUp,
  Award
} from "lucide-react";

interface ImplicitEnumerationViewProps {
  model: MIPModel;
}

export function ImplicitEnumerationView({ model }: ImplicitEnumerationViewProps) {
  const [filterMode, setFilterMode] = useState<"all" | "pruned" | "feasible">("all");
  const [searchTerm, setSearchTerm] = useState("");

  const steps: ImplicitEnumStep[] = useMemo(() => {
    return runImplicitEnumeration(model);
  }, [model]);

  // Overall statistics
  const totalSpace = Math.pow(2, model.variables.length);
  const bestStep = steps.find((s) => s.completionBestZ !== null && (s.comment || "").includes("更新当前最优解"));
  const finalBestZ = steps.length > 0 ? steps[steps.length - 1].completionBestZ : null;

  const prunedCount = steps.filter((s) => s.isPruned).length;
  const feasibleCount = steps.filter((s) => s.isFeasible && !s.isPruned).length;

  const filteredSteps = useMemo(() => {
    return steps.filter((s) => {
      if (filterMode === "pruned" && !s.isPruned) return false;
      if (filterMode === "feasible" && (s.isPruned || !s.isFeasible)) return false;

      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const vectorStr = Object.entries(s.branchVector)
          .map(([k, v]) => `${k}:${v ?? "free"}`)
          .join(" ");
        return (
          vectorStr.toLowerCase().includes(term) ||
          (s.comment || "").toLowerCase().includes(term) ||
          (s.pruneReason || "").toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [steps, filterMode, searchTerm]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 shadow-sm">
      {/* Header Summary Bar */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-4 gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <ListFilter className="w-5 h-5 text-indigo-600" />
            <span>0-1 隐枚举算法步骤与过滤检验 (Filter Test Engine)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            通过背负约束过滤检验 (Feasibility Filter) 与界限过滤检验 (Bound Filter) 实现对 2ⁿ 0-1 全树的快速隐式剪枝。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono">
            全枚举空间: <strong className="text-slate-900">2^{model.variables.length} = {totalSpace}</strong> 点
          </div>
          <div className="px-3 py-1.5 bg-indigo-50 border border-indigo-100 text-indigo-900 rounded-lg font-mono">
            实际推演步数: <strong className="text-indigo-700">{steps.length}</strong> 步
          </div>
          <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-100 text-emerald-900 rounded-lg font-mono flex items-center space-x-1">
            <Award className="w-3.5 h-3.5 text-emerald-600" />
            <span>0-1 最优极值 Z*: </span>
            <strong className="text-emerald-700 text-sm ml-1">{finalBestZ !== null ? finalBestZ : "无解"}</strong>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-gradient-to-br from-indigo-50/80 to-slate-50 border border-indigo-100 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>算法探索效率</span>
            <Zap className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-lg font-bold font-mono text-indigo-900">
            {((1 - steps.length / Math.max(totalSpace, 1)) * 100).toFixed(1)}% 隐式剪枝率
          </div>
          <p className="text-[11px] text-slate-600">
            仅通过 {steps.length} 节点计算即完成了全域 {totalSpace} 个决策组合的确定性排查。
          </p>
        </div>

        <div className="p-4 bg-gradient-to-br from-emerald-50/80 to-slate-50 border border-emerald-100 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>可行拓展与解集</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-lg font-bold font-mono text-emerald-900">
            {feasibleCount} 节点通过过滤检验
          </div>
          <p className="text-[11px] text-slate-600">
            可继续向子树下探拓展或已成功锁定纯整数解。
          </p>
        </div>

        <div className="p-4 bg-gradient-to-br from-rose-50/80 to-slate-50 border border-rose-100 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>过滤剪枝截断</span>
            <Scissors className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-lg font-bold font-mono text-rose-900">
            {prunedCount} 节点终止截断
          </div>
          <p className="text-[11px] text-slate-600">
            因背负违约或目标不优被直接剪枝，无需展开下游子树。
          </p>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
        <div className="flex items-center space-x-2">
          <span className="font-semibold text-slate-700 flex items-center space-x-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
            <span>显示模式:</span>
          </span>
          <div className="flex bg-white p-0.5 rounded-lg border border-slate-200">
            {(
              [
                { id: "all", label: `全部步骤 (${steps.length})` },
                { id: "feasible", label: `可行拓展 (${feasibleCount})` },
                { id: "pruned", label: `剪枝节点 (${prunedCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterMode(f.id)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                  filterMode === f.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="搜索变量组合 (如 x1:1) 或剪枝说明..."
            className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Table View of Filter Test Steps */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-sm">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
              <th className="py-3 px-3.5 w-16 text-center">步骤 #</th>
              <th className="py-3 px-3.5 w-52">0-1 决策向量 (Vector Assignment)</th>
              <th className="py-3 px-3.5 w-32">乐观上/下界 Z</th>
              <th className="py-3 px-3.5 w-36">当前最佳 Z*</th>
              <th className="py-3 px-3.5 w-32">过滤检验状态</th>
              <th className="py-3 px-3.5">过滤依据与步骤推演说明</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono">
            {filteredSteps.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400 font-sans italic">
                  未匹配到符合过滤条件的推演步骤。
                </td>
              </tr>
            ) : (
              filteredSteps.map((st) => {
                const isNewBest = (st.comment || "").includes("更新当前最优解");
                return (
                  <tr
                    key={st.step}
                    className={`transition-colors ${
                      isNewBest
                        ? "bg-emerald-50/70 hover:bg-emerald-100/70"
                        : st.isPruned
                        ? "bg-rose-50/30 hover:bg-rose-50/60 text-slate-700"
                        : "hover:bg-slate-50/80"
                    }`}
                  >
                    <td className="py-2.5 px-3.5 font-bold text-center text-slate-900 bg-slate-50/50">
                      #{st.step}
                    </td>

                    <td className="py-2.5 px-3.5 font-bold text-indigo-700">
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(st.branchVector).map(([k, v]) => (
                          <span
                            key={k}
                            className={`px-1.5 py-0.5 rounded text-[10px] border font-mono ${
                              v === 1
                                ? "bg-indigo-100 text-indigo-800 border-indigo-200 font-bold"
                                : v === 0
                                ? "bg-slate-100 text-slate-600 border-slate-200"
                                : "bg-amber-50 text-amber-700 border-amber-200 italic"
                            }`}
                          >
                            {k}:{v !== null ? v : "*"}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-2.5 px-3.5 font-bold text-slate-900">
                      {st.subproblemZ !== null ? st.subproblemZ : "不可行"}
                    </td>

                    <td className="py-2.5 px-3.5 font-bold text-emerald-700">
                      {st.completionBestZ !== null ? st.completionBestZ : "暂无"}
                    </td>

                    <td className="py-2.5 px-3.5 font-sans">
                      {isNewBest ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <Sparkles className="w-3 h-3 text-emerald-600" />
                          <span>更新最优解</span>
                        </span>
                      ) : st.isPruned ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                          <Scissors className="w-3 h-3 text-rose-600" />
                          <span>剪枝截断</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <ChevronRight className="w-3 h-3 text-indigo-600" />
                          <span>可行拓展</span>
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3.5 font-sans text-xs text-slate-700 leading-relaxed">
                      {st.comment}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Algorithm Principle Callout */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs text-slate-600">
        <h4 className="font-bold text-slate-900 flex items-center space-x-1.5">
          <Info className="w-4 h-4 text-indigo-600" />
          <span>0-1 隐枚举法 (Implicit Enumeration) 理论要点</span>
        </h4>
        <p className="leading-relaxed">
          隐枚举法专门面向 0-1 线性规划。算法的核心在于通过<strong>背负约束检验 (Feasibility Filter Test)</strong> 与<strong>界限检验 (Bound Filter Test)</strong>，在无需计算精确 LP 单纯形松弛的情况下，直接断定某子树下所有后代组合是否不可能产生更优可行解。若否定，则立即“隐式剪枝”，从而避开了 $2^n$ 的指数级全枚举爆发。
        </p>
      </div>
    </div>
  );
}
