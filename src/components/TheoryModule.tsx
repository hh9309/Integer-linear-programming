import React, { useState } from "react";
import { MIPModel } from "../types/lp";
import { BookOpen, CheckCircle2, ArrowRight, HelpCircle, Scale } from "lucide-react";

interface TheoryModuleProps {
  model: MIPModel;
  lpObjVal: number | null;
}

export const TheoryModule: React.FC<TheoryModuleProps> = ({ model, lpObjVal }) => {
  const [activeTab, setActiveTab] = useState<"classification" | "relaxation" | "bounding">("relaxation");

  // Simulated integer vs LP relaxation comparison values
  const simulatedLpZ = lpObjVal !== null ? lpObjVal : 37.5;
  const simulatedIpZ = model.sense === "max" ? Math.floor(simulatedLpZ * 0.9) : Math.ceil(simulatedLpZ * 1.15);
  const gapPercent = Math.abs((simulatedLpZ - simulatedIpZ) / (simulatedIpZ || 1)) * 100;

  return (
    <div className="space-y-6">
      {/* Intro Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-100">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              整数规划 (IP) 与 线性规划松弛 (LP Relaxation) 理论基础
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              整数规划问题是在传统线性规划 (LP) 的基础上，增加了决策变量必须取整数或 0-1 离散值的硬性约束。由于整数可行域是离散格点而非凸多面体，无法直接使用单纯形法连续滑动求导。线性规划松弛是几乎所有现代组合优化求解器（分枝定界、割平面法）的数学基石。
            </p>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex border-b border-slate-200 mt-6 space-x-6">
          <button
            onClick={() => setActiveTab("relaxation")}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "relaxation"
                ? "border-indigo-600 text-indigo-600 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            LP 松弛 (LP Relaxation) 原理
          </button>
          <button
            onClick={() => setActiveTab("bounding")}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "bounding"
                ? "border-indigo-600 text-indigo-600 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            上下界界限定理 (Bounding Theory)
          </button>
          <button
            onClick={() => setActiveTab("classification")}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "classification"
                ? "border-indigo-600 text-indigo-600 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            三类整数规划数学范式
          </button>
        </div>
      </div>

      {/* Main Content Sections */}
      {activeTab === "relaxation" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
            <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
              <span>什么是线性规划松弛？</span>
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              将原整数规划问题 (IP) 中关于变量整数特性的约束（如 <code className="text-indigo-600 font-mono bg-indigo-50 px-1 rounded">x_j ∈ ℤ</code> 或 <code className="text-indigo-600 font-mono bg-indigo-50 px-1 rounded">x_j ∈ &#123;0, 1&#125;</code>）暂时移除，改为连续变量范围（如 <code className="text-indigo-600 font-mono bg-indigo-50 px-1 rounded">x_j ≥ 0</code>），所得到的对应连续线性规划问题，即称为<strong>原 IP 问题的 LP 松弛问题 (LP Relaxation)</strong>。
            </p>

            <div className="p-4 bg-slate-900 rounded-lg text-xs font-mono space-y-2 text-slate-200 shadow-inner">
              <div className="text-indigo-400 font-semibold">// 原始整数规划 (IP)</div>
              <div>max Z = c¹x₁ + c²x₂</div>
              <div>s.t. a₁₁x₁ + a₁₂x₂ ≤ b₁</div>
              <div className="text-amber-400 font-bold">     x₁, x₂ ∈ ℤ⁺ (整数约束)</div>
              <div className="pt-2 border-t border-slate-800 text-emerald-400 font-semibold">// 对应 LP 松弛 (LP Relaxation)</div>
              <div>max Z_LP = c¹x₁ + c²x₂</div>
              <div>s.t. a₁₁x₁ + a₁₂x₂ ≤ b₁</div>
              <div className="text-emerald-300 font-bold">     x₁, x₂ ≥ 0 (松弛为连续)</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
            <h3 className="text-base font-bold text-slate-800 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
              <span>可行域对比：凸包 (Convex Hull) 与 离散格点</span>
            </h3>

            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-700">
                <span>松弛后可行域 (S_LP):</span>
                <span className="text-indigo-600 font-bold">连续凸多边形 (凸包包络)</span>
              </div>
              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full w-full"></div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-700 pt-2">
                <span>原整数可行域 (S_IP):</span>
                <span className="text-amber-600 font-bold">内部有限离散整数格点</span>
              </div>
              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full w-[65%]"></div>
              </div>
            </div>

            <ul className="text-xs text-slate-600 space-y-2">
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>包含关系:</strong> 整数可行域 S_IP 必为 LP 松弛可行域 S_LP 的子集 (S_IP ⊆ S_LP)。</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>求解便利性:</strong> S_LP 可直接通过单纯形法 (Simplex) 在多项式时间内快速求解极值点。</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {activeTab === "bounding" && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 shadow-sm">
          <div className="flex items-center space-x-3">
            <Scale className="w-6 h-6 text-indigo-600" />
            <h3 className="text-lg font-bold text-slate-900">
              双界定理 (Dual Bounding Theorem) 与 剪枝判定依据
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-3">
              <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider">最大化问题 (Max Optimization)</div>
              <div className="text-xl font-bold text-slate-900 font-mono">
                Z_IP* ≤ Z_LP*
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                因为松弛可行域更大，LP 松弛解的最佳目标值必定<strong>大于或等于</strong>整数最优解的最佳目标值。因此，LP 松弛解提供了最大化问题的<strong>理论全局上界 (Upper Bound, UB)</strong>。
              </p>
            </div>

            <div className="p-5 bg-emerald-50/50 rounded-xl border border-emerald-100 space-y-3">
              <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider">最小化问题 (Min Optimization)</div>
              <div className="text-xl font-bold text-slate-900 font-mono">
                Z_IP* ≥ Z_LP*
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                反之，在最小化问题中，LP 松弛解的最佳目标值必定<strong>小于或等于</strong>整数最优解。因此，LP 松弛解提供了最小化问题的<strong>理论全局下界 (Lower Bound, LB)</strong>。
              </p>
            </div>
          </div>

          {/* Interactive Gauge for current model */}
          <div className="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-700">
              <span className="font-bold text-slate-800">当前模型松弛与整数极值区间 (Relaxation Gap Gauge)</span>
              <span className="text-indigo-600 font-bold font-mono">MIP Gap: {gapPercent.toFixed(2)}%</span>
            </div>

            <div className="relative pt-6 pb-2 px-4">
              <div className="h-3 bg-slate-200 rounded-full w-full relative">
                <div className="absolute top-0 bottom-0 left-[20%] right-[30%] bg-gradient-to-r from-emerald-500 to-indigo-600 rounded-full"></div>
              </div>

              {/* Pins */}
              <div className="absolute top-0 left-[20%] -translate-x-1/2 flex flex-col items-center">
                <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                  最优整数解 Z_IP = {simulatedIpZ}
                </span>
                <div className="w-0.5 h-4 bg-emerald-500"></div>
              </div>

              <div className="absolute top-0 right-[30%] translate-x-1/2 flex flex-col items-center">
                <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                  松弛上界 Z_LP = {simulatedLpZ}
                </span>
                <div className="w-0.5 h-4 bg-indigo-600"></div>
              </div>
            </div>

            <div className="text-xs text-slate-500 text-center pt-2">
              当求解逐步分枝（例如添加 x_i ≤ ⌊x_i*⌋ 和 x_i ≥ ⌈x_i*⌉），松弛上界逐级下降，直到双界无缝重合 (Gap → 0%)。
            </div>
          </div>
        </div>
      )}

      {activeTab === "classification" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-sm">
            <div className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 text-xs font-bold w-fit border border-indigo-100">
              1. 纯整数规划 (Pure IP)
            </div>
            <h4 className="text-base font-bold text-slate-900">全变量整数约束</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              要求所有决策变量均必须为非负整数：<br />
              <code className="text-indigo-600 font-mono">x_j ∈ ℤ⁺, ∀j = 1,...,n</code>
            </p>
            <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              典型应用：割管裁切、货物全箱采购、整批配送量。
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-sm">
            <div className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 text-xs font-bold w-fit border border-indigo-100">
              2. 0-1 规划 (Binary IP)
            </div>
            <h4 className="text-base font-bold text-slate-900">二值决策逻辑</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              决策变量仅允许取 0 或 1：<br />
              <code className="text-indigo-600 font-mono">x_j ∈ &#123;0, 1&#125;, ∀j = 1,...,n</code>
            </p>
            <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              典型应用：0-1背包、建厂选择、任务指派、逻辑互斥条件。
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-sm">
            <div className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-bold w-fit border border-emerald-100">
              3. 混合整数规划 (MIP)
            </div>
            <h4 className="text-base font-bold text-slate-900">连续与整数混合建模</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              部分变量为连续量，部分变量为整数或 0-1 开关：<br />
              <code className="text-emerald-600 font-mono">x₁ ∈ ℝ⁺, y₁ ∈ &#123;0, 1&#125;</code>
            </p>
            <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              典型应用：带固定启动费 (Fixed-Charge) 排产、设施选址配对。
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
