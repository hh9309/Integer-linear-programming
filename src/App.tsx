import React, { useState, useMemo } from "react";
import { Header } from "./components/Header";
import { TheoryModule } from "./components/TheoryModule";
import { FeasibilityCanvas } from "./components/FeasibilityCanvas";
import { BranchAndBoundTree } from "./components/BranchAndBoundTree";
import { ImplicitEnumerationView } from "./components/ImplicitEnumerationView";
import { CodeEngineView } from "./components/CodeEngineView";
import { AiEngineView } from "./components/AiEngineView";
import { KnowledgeGuideView } from "./components/KnowledgeGuideView";
import { ReportModal } from "./components/ReportModal";
import { MIPModel, SliceTab, BBNode } from "./types/lp";
import { DEFAULT_2D_MODEL, CLASSIC_CASE_STUDIES } from "./data/caseStudies";
import { solveLPRelaxation, runBranchAndBoundSimulation } from "./lib/lpSolver";
import { runImplicitEnumeration } from "./lib/implicitEnumeration";
import {
  Plus,
  Trash2,
  Play,
  RotateCcw,
  Sparkles,
  Copy,
  Check,
  FileText,
  Sliders,
  X,
  Printer,
  ChevronRight,
  ChevronLeft,
  Info,
  GitCommit,
  CheckCircle2,
  AlertTriangle,
  BrainCircuit,
  Maximize2
} from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<SliceTab>("theory");
  const [model, setModel] = useState<MIPModel>(DEFAULT_2D_MODEL);

  // Branch & Bound Simulation state
  const [bbSearchStrategy, setBbSearchStrategy] = useState<"best_first" | "dfs" | "bfs">("best_first");
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(1);

  // Code state
  const [codeTarget, setCodeTarget] = useState<"pyomo" | "pulp" | "scipy" | "gurobi">("pyomo");
  const [copiedCode, setCopiedCode] = useState(false);

  // Modal
  const [showReportModal, setShowReportModal] = useState(false);

  // Solvers calculation
  const lpResult = useMemo(() => solveLPRelaxation(model), [model]);
  const bbSimulation = useMemo(
    () => runBranchAndBoundSimulation(model, "most_fractional", bbSearchStrategy),
    [model, bbSearchStrategy]
  );
  const implicitEnumResult = useMemo(() => runImplicitEnumeration(model), [model]);

  // Current B&B step snapshot
  const currentStep = bbSimulation.history[currentStepIndex] || bbSimulation.history[0];
  const activeTreeNodes = currentStep?.treeSnapshot || bbSimulation.nodes;
  const selectedNode = activeTreeNodes.find((n) => n.id === selectedNodeId) || activeTreeNodes[0];

  // Helper functions for model modification
  const handleResetModel = () => {
    setModel(DEFAULT_2D_MODEL);
    setCurrentStepIndex(0);
    setSelectedNodeId(1);
  };

  const handleLoadCase = (caseModel: MIPModel) => {
    setModel(caseModel);
    setCurrentStepIndex(0);
    setSelectedNodeId(1);
    setActiveTab("sandbox");
  };

  const handleUpdateVariable = (varId: string, field: string, value: any) => {
    setModel((prev) => ({
      ...prev,
      variables: prev.variables.map((v) => (v.id === varId ? { ...v, [field]: value } : v)),
    }));
  };

  const handleAddVariable = () => {
    const nextIdx = model.variables.length + 1;
    const newVarId = `x${nextIdx}`;
    setModel((prev) => ({
      ...prev,
      variables: [
        ...prev.variables,
        {
          id: newVarId,
          name: `变量 ${nextIdx}`,
          type: "integer",
          lowerBound: 0,
          upperBound: 10,
          objCoef: 1,
        },
      ],
    }));
  };

  const handleRemoveVariable = (varId: string) => {
    if (model.variables.length <= 1) return;
    setModel((prev) => ({
      ...prev,
      variables: prev.variables.filter((v) => v.id !== varId),
      constraints: prev.constraints.map((c) => ({
        ...c,
        terms: c.terms.filter((t) => t.varId !== varId),
      })),
    }));
  };

  const handleAddConstraint = () => {
    const nextIdx = model.constraints.length + 1;
    setModel((prev) => ({
      ...prev,
      constraints: [
        ...prev.constraints,
        {
          id: `c${nextIdx}`,
          name: `约束条件 ${nextIdx}`,
          relation: "<=",
          rhs: 10,
          terms: prev.variables.map((v) => ({ varId: v.id, coef: 1 })),
        },
      ],
    }));
  };

  const handleRemoveConstraint = (cId: string) => {
    setModel((prev) => ({
      ...prev,
      constraints: prev.constraints.filter((c) => c.id !== cId),
    }));
  };

  const handleUpdateConstraintTerm = (cId: string, varId: string, coef: number) => {
    setModel((prev) => ({
      ...prev,
      constraints: prev.constraints.map((c) => {
        if (c.id !== cId) return c;
        const exists = c.terms.some((t) => t.varId === varId);
        const newTerms = exists
          ? c.terms.map((t) => (t.varId === varId ? { ...t, coef } : t))
          : [...c.terms, { varId, coef }];
        return { ...c, terms: newTerms };
      }),
    }));
  };

  // Code Generation Helper
  const generatePythonCode = () => {
    const isMax = model.sense === "max";
    if (codeTarget === "pyomo") {
      return `# Pyomo MIP Model Generation
import pyomo.environ as pyo

model = pyo.ConcreteModel(name="${model.title}")

# Variables
${model.variables
  .map(
    (v) =>
      `model.${v.id} = pyo.Var(domain=${
        v.type === "binary" ? "pyo.Binary" : v.type === "integer" ? "pyo.NonNegativeIntegers" : "pyo.NonNegativeReals"
      }, bounds=(${v.lowerBound}, ${v.upperBound ?? "None"}))`
  )
  .join("\n")}

# Objective Function
model.obj = pyo.Objective(
    expr=${model.variables.map((v) => `${v.objCoef} * model.${v.id}`).join(" + ")},
    sense=${isMax ? "pyo.maximize" : "pyo.minimize"}
)

# Constraints
${model.constraints
  .map(
    (c) =>
      `model.${c.id} = pyo.Constraint(expr=${c.terms.map((t) => `${t.coef} * model.${t.varId}`).join(" + ")} ${c.relation === "=" ? "==" : c.relation} ${c.rhs})`
  )
  .join("\n")}

# Solver Invocation
solver = pyo.SolverFactory('cbc') # or 'glpk', 'highs', 'gurobi'
results = solver.solve(model)
print("Objective Value Z =", pyo.value(model.obj))
`;
    } else if (codeTarget === "pulp") {
      return `# PuLP Integer Programming Model
import pulp

prob = pulp.LpProblem("${model.title}", pulp.${isMax ? "LpMaximize" : "LpMinimize"})

# Variables
${model.variables
  .map(
    (v) =>
      `${v.id} = pulp.LpVariable('${v.id}', lowBound=${v.lowerBound}, upBound=${v.upperBound ?? "None"}, cat='${
        v.type === "binary" ? "Binary" : v.type === "integer" ? "Integer" : "Continuous"
      }')`
  )
  .join("\n")}

# Objective
prob += ${model.variables.map((v) => `${v.objCoef} * ${v.id}`).join(" + ")}

# Constraints
${model.constraints
  .map(
    (c) =>
      `prob += ${c.terms.map((t) => `${t.coef} * ${t.varId}`).join(" + ")} ${c.relation === "=" ? "==" : c.relation} ${c.rhs}, "${c.name}"`
  )
  .join("\n")}

prob.solve()
print("Status:", pulp.LpStatus[prob.status])
print("Optimal Z =", pulp.value(prob.objective))
`;
    } else if (codeTarget === "gurobi") {
      return `# Gurobipy MIP Optimization Script
import gurobipy as gp
from gurobipy import GRB

m = gp.Model("${model.title}")

# Add Decision Variables
${model.variables
  .map(
    (v) =>
      `${v.id} = m.addVar(lb=${v.lowerBound}, ub=${v.upperBound ?? "GRB.INFINITY"}, vtype=GRB.${
        v.type === "binary" ? "BINARY" : v.type === "integer" ? "INTEGER" : "CONTINUOUS"
      }, name="${v.id}")`
  )
  .join("\n")}

# Set Objective
m.setObjective(${model.variables.map((v) => `${v.objCoef} * ${v.id}`).join(" + ")}, GRB.${isMax ? "MAXIMIZE" : "MINIMIZE"})

# Add Constraints
${model.constraints
  .map(
    (c) =>
      `m.addConstr(${c.terms.map((t) => `${t.coef} * ${t.varId}`).join(" + ")} ${c.relation === "=" ? "==" : c.relation} ${c.rhs}, "${c.id}")`
  )
  .join("\n")}

m.optimize()
for v in m.getVars():
    print(f"{v.VarName}: {v.X}")
print(f"Optimal Obj Z: {m.ObjVal}")
`;
    } else {
      return `# SciPy linprog Relaxation Code
import numpy as np
from scipy.optimize import linprog

c = np.array([${model.variables.map((v) => (isMax ? -v.objCoef : v.objCoef)).join(", ")}])

A_ub = []
b_ub = []
${model.constraints
  .map((c) => {
    const row = model.variables.map((v) => {
      const term = c.terms.find((t) => t.varId === v.id);
      return term ? term.coef : 0;
    });
    return `A_ub.append([${row.join(", ")}])\nb_ub.append(${c.rhs})`;
  })
  .join("\n")}

res = linprog(c, A_ub=A_ub, b_ub=b_ub, method='highs')
print("LP Relaxation Solution:", res.x)
print("LP Objective:", -res.fun if ${isMax} else res.fun)
`;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans antialiased selection:bg-indigo-500 selection:text-white">
      {/* Top Header & Toolbar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenReport={() => setShowReportModal(true)}
        onResetModel={handleResetModel}
        modelTitle={model.title}
        problemType={model.type}
      />

      {/* Main Workspace Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Tab 1: 松弛理论 (Theory Module) */}
        {activeTab === "theory" && (
          <div className="space-y-6">
            <TheoryModule model={model} lpObjVal={lpResult.objVal} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2">
                <FeasibilityCanvas
                  model={model}
                  lpSol={lpResult.solValues}
                  lpObjVal={lpResult.objVal}
                  isFeasible={lpResult.isFeasible}
                />
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
                  <span>当前模型松弛求解速查</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      lpResult.isFeasible ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-red-50 text-red-600 border border-red-200"
                    }`}
                  >
                    {lpResult.isFeasible ? "可行 (Feasible)" : "不可行 (Infeasible)"}
                  </span>
                </h3>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">松弛目标函数极值 (Z_LP*):</span>
                    <span className="font-mono font-bold text-indigo-600 text-sm">
                      {lpResult.objVal !== null ? lpResult.objVal : "N/A"}
                    </span>
                  </div>

                  {model.variables.map((v) => (
                    <div key={v.id} className="flex justify-between items-center py-1 border-b border-slate-100">
                      <span className="text-slate-600 font-mono">{v.id} ({v.name}):</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {lpResult.solValues[v.id] !== undefined ? lpResult.solValues[v.id] : 0}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setActiveTab("sandbox")}
                    className="w-full py-2 px-3 text-xs font-semibold rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors flex items-center justify-center space-x-1"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>前往模型沙盒修改参数</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: 模型沙盒 (Model Sandbox) */}
        {activeTab === "sandbox" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Parameter Panel */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">模型在线编辑与参数构建</h2>
                  <p className="text-xs text-slate-500 mt-0.5">自定义决策变量、目标函数与线性约束规范</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-slate-500 font-medium">优化目标:</span>
                  <select
                    value={model.sense}
                    onChange={(e) => setModel({ ...model, sense: e.target.value as "max" | "min" })}
                    className="text-xs bg-slate-50 border border-slate-200 rounded px-2.5 py-1 font-bold text-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="max">最大化 (MAX)</option>
                    <option value="min">最小化 (MIN)</option>
                  </select>
                </div>
              </div>

              {/* Title input */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">模型名称:</label>
                <input
                  type="text"
                  value={model.title}
                  onChange={(e) => setModel({ ...model, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Variables Editor */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">决策变量 (Decision Variables)</h3>
                  <button
                    onClick={handleAddVariable}
                    className="flex items-center space-x-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-2 py-1 rounded border border-indigo-100"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>添加变量</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                        <th className="py-2 px-2">ID</th>
                        <th className="py-2 px-2">变量名称</th>
                        <th className="py-2 px-2">目标系数</th>
                        <th className="py-2 px-2">变量类型</th>
                        <th className="py-2 px-2">下界</th>
                        <th className="py-2 px-2">上界</th>
                        <th className="py-2 px-2 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {model.variables.map((v) => (
                        <tr key={v.id} className="hover:bg-slate-50/80">
                          <td className="py-2 px-2 font-mono font-bold text-indigo-600">{v.id}</td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={v.name}
                              onChange={(e) => handleUpdateVariable(v.id, "name", e.target.value)}
                              className="w-24 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs text-slate-800"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              value={v.objCoef}
                              onChange={(e) => handleUpdateVariable(v.id, "objCoef", parseFloat(e.target.value) || 0)}
                              className="w-16 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-mono font-semibold text-slate-800"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={v.type}
                              onChange={(e) => handleUpdateVariable(v.id, "type", e.target.value)}
                              className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs text-slate-800"
                            >
                              <option value="integer">整数 (Integer)</option>
                              <option value="binary">0-1 (Binary)</option>
                              <option value="continuous">连续 (Continuous)</option>
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              value={v.lowerBound}
                              onChange={(e) => handleUpdateVariable(v.id, "lowerBound", parseFloat(e.target.value) || 0)}
                              className="w-14 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-mono text-slate-800"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              value={v.upperBound ?? 10}
                              onChange={(e) => handleUpdateVariable(v.id, "upperBound", parseFloat(e.target.value) || null)}
                              className="w-14 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-mono text-slate-800"
                            />
                          </td>
                          <td className="py-2 px-2 text-right">
                            <button
                              onClick={() => handleRemoveVariable(v.id)}
                              className="text-slate-400 hover:text-red-600 transition-colors p-1"
                              title="删除变量"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Constraints Editor */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">线性约束条件 (Constraints)</h3>
                  <button
                    onClick={handleAddConstraint}
                    className="flex items-center space-x-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-2 py-1 rounded border border-indigo-100"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>添加约束</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {model.constraints.map((c) => (
                    <div key={c.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <input
                          type="text"
                          value={c.name}
                          onChange={(e) =>
                            setModel((prev) => ({
                              ...prev,
                              constraints: prev.constraints.map((item) => (item.id === c.id ? { ...item, name: e.target.value } : item)),
                            }))
                          }
                          className="bg-white border border-slate-200 rounded px-2 py-0.5 text-xs font-bold text-slate-800"
                        />
                        <button
                          onClick={() => handleRemoveConstraint(c.id)}
                          className="text-slate-400 hover:text-red-600 transition-colors p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {model.variables.map((v) => {
                          const term = c.terms.find((t) => t.varId === v.id);
                          const coef = term ? term.coef : 0;
                          return (
                            <div key={v.id} className="flex items-center space-x-1 bg-white px-2 py-1 rounded border border-slate-200">
                              <input
                                type="number"
                                value={coef}
                                onChange={(e) => handleUpdateConstraintTerm(c.id, v.id, parseFloat(e.target.value) || 0)}
                                className="w-12 text-xs font-mono font-bold text-indigo-600 focus:outline-none"
                              />
                              <span className="font-mono text-slate-500">× {v.id}</span>
                            </div>
                          );
                        })}

                        <select
                          value={c.relation}
                          onChange={(e) =>
                            setModel((prev) => ({
                              ...prev,
                              constraints: prev.constraints.map((item) =>
                                item.id === c.id ? { ...item, relation: e.target.value as any } : item
                              ),
                            }))
                          }
                          className="bg-white border border-slate-200 rounded px-2 py-1 font-bold text-slate-800 text-xs"
                        >
                          <option value="<=">≤ (小于等于)</option>
                          <option value=">=">≥ (大于等于)</option>
                          <option value="=">= (严格等于)</option>
                        </select>

                        <input
                          type="number"
                          value={c.rhs}
                          onChange={(e) =>
                            setModel((prev) => ({
                              ...prev,
                              constraints: prev.constraints.map((item) =>
                                item.id === c.id ? { ...item, rhs: parseFloat(e.target.value) || 0 } : item
                              ),
                            }))
                          }
                          className="w-16 bg-white border border-slate-200 rounded px-2 py-1 font-mono font-bold text-slate-800 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Visualization & Realtime Relaxation Output */}
            <div className="lg:col-span-5 space-y-6">
              <FeasibilityCanvas
                model={model}
                lpSol={lpResult.solValues}
                lpObjVal={lpResult.objVal}
                isFeasible={lpResult.isFeasible}
              />

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
                  <span>实时松弛解与对偶影子价格</span>
                  <span className="text-xs text-indigo-600 font-mono font-bold">Simplex Output</span>
                </h3>

                <div className="p-3 bg-slate-900 rounded-lg text-xs font-mono text-slate-200 space-y-2">
                  <div className="text-emerald-400 font-bold">// LP Relaxation Status</div>
                  <div>Status: {lpResult.isFeasible ? "OPTIMAL_FEASIBLE" : "INFEASIBLE"}</div>
                  <div>Objective Z*: <span className="text-indigo-400 font-bold">{lpResult.objVal ?? "N/A"}</span></div>
                  <div className="pt-2 border-t border-slate-800 text-slate-400">// Variables Solution</div>
                  {model.variables.map((v) => (
                    <div key={v.id} className="flex justify-between">
                      <span>{v.id} ({v.type}):</span>
                      <span className="text-amber-300 font-bold">{lpResult.solValues[v.id] ?? 0}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: 分枝定界树 (Branch & Bound Tree Explorer) */}
        {activeTab === "bb_tree" && (
          <BranchAndBoundTree
            model={model}
            bbSimulation={bbSimulation}
            bbSearchStrategy={bbSearchStrategy}
            setBbSearchStrategy={setBbSearchStrategy}
            currentStepIndex={currentStepIndex}
            setCurrentStepIndex={setCurrentStepIndex}
            selectedNodeId={selectedNodeId}
            setSelectedNodeId={setSelectedNodeId}
          />
        )}

        {/* Tab 4: 0-1 隐枚举 (Implicit Enumeration) */}
        {activeTab === "implicit_enum" && <ImplicitEnumerationView model={model} />}

        {/* Tab 5: 六大案例 (Case Studies) */}
        {activeTab === "cases" && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">经典组合优化六大案例模型库 (具有 3+ 层级深分枝定界树)</h2>
              <p className="text-xs text-slate-500 mt-1">
                点击任意案例卡片即可自动将标准模型参数载入模型沙盒与分枝定界树中，一键开启算法推演与结构剖析。
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {CLASSIC_CASE_STUDIES.map((cs) => (
                <div
                  key={cs.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {cs.category}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {cs.model.variables.length} Vars / {cs.model.constraints.length} Constrs
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{cs.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{cs.description}</p>
                  </div>

                  <button
                    onClick={() => handleLoadCase(cs.model)}
                    className="w-full py-2 px-3 text-xs font-bold rounded bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <span>载入此案例并开启算法推演</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 6: 代码引擎 (Code Engine) */}
        {activeTab === "code_engine" && <CodeEngineView model={model} />}

        {/* Tab 7: AI 诊断与大模型引擎 (AI Engine) */}
        {activeTab === "ai_engine" && <AiEngineView model={model} />}

        {/* Tab 8: 知识导引 (Knowledge Guide) */}
        {activeTab === "knowledge_guide" && (
          <KnowledgeGuideView onNavigateTab={(tab) => setActiveTab(tab)} />
        )}
      </main>

      {/* Export Report Modal */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        model={model}
        lpResult={lpResult}
        bbSimulation={bbSimulation}
        currentStepIndex={currentStepIndex}
      />
    </div>
  );
}
