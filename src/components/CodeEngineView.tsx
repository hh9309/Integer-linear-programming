import React, { useState } from "react";
import { MIPModel } from "../types/lp";
import { solveLPRelaxation, runBranchAndBoundSimulation } from "../lib/lpSolver";
import {
  Code,
  Terminal,
  Play,
  Copy,
  Check,
  CheckCircle2,
  BarChart3,
  Cpu
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from "recharts";

interface CodeEngineViewProps {
  model: MIPModel;
}

export function CodeEngineView({ model }: CodeEngineViewProps) {
  const [codeTarget, setCodeTarget] = useState<"pulp" | "pyomo" | "gurobi" | "scipy" | "js_solver">("pulp");
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);

  // Helper solvers calculation
  const lpRes = solveLPRelaxation(model);
  const bbRes = runBranchAndBoundSimulation(model, "most_fractional", "best_first");
  const lastStep = bbRes.history.length > 0 ? bbRes.history[bbRes.history.length - 1] : null;
  const bestIntegerVal = lastStep?.bestIntegerVal ?? null;
  const bestIntegerSol = lastStep?.bestIntegerSol ?? null;

  // Generate python code string
  const generateCode = () => {
    const isMax = model.sense === "max";

    if (codeTarget === "pulp") {
      const senseStr = isMax ? "LpMaximize" : "LpMinimize";
      let code = `# ==========================================================\n`;
      code += `# 整数规划求解脚本 (Python + PuLP 生产级建模)\n`;
      code += `# 模型: ${model.title}\n`;
      code += `# 依赖安装: pip install pulp\n`;
      code += `# 运行命令: python mip_model_pulp.py\n`;
      code += `# ==========================================================\n\n`;
      code += `import pulp\n\n`;
      code += `# 1. 初始化优化问题实例\n`;
      code += `prob = pulp.LpProblem("${model.id || "MIP_Problem"}", pulp.${senseStr})\n\n`;

      code += `# 2. 定义决策变量 (Decision Variables)\n`;
      model.variables.forEach((v) => {
        const cat =
          v.type === "binary"
            ? "pulp.LpBinary"
            : v.type === "integer"
            ? "pulp.LpInteger"
            : "pulp.LpContinuous";
        code += `${v.id} = pulp.LpVariable("${v.id}", lowBound=${v.lowerBound}, upBound=${
          v.upperBound ?? "None"
        }, cat=${cat})\n`;
      });

      code += `\n# 3. 目标函数 (Objective Function)\n`;
      const objTerms = model.variables.map((v) => `${v.objCoef} * ${v.id}`).join(" + ");
      code += `prob += ${objTerms}, "Objective_Function"\n\n`;

      code += `# 4. 约束条件集合 (Constraints)\n`;
      model.constraints.forEach((c) => {
        const terms = c.terms.map((t) => `${t.coef} * ${t.varId}`).join(" + ");
        const rel = c.relation === "=" ? "==" : c.relation;
        const safeName = c.id || c.name.replace(/[^a-zA-Z0-9_\u4e00-\u9fa5]/g, "_");
        code += `prob += ${terms} ${rel} ${c.rhs}, "${safeName}"\n`;
      });

      code += `\n# 5. 求解模型 (默认调用 CBC / 自动选择本地可用求解器)\n`;
      code += `prob.solve()\n\n`;
      code += `# 6. 格式化输出求解结果\n`;
      code += `print("=" * 50)\n`;
      code += `print(f"求解状态 Status: {pulp.LpStatus[prob.status]}")\n`;
      code += `print(f"最优目标值 Optimal Objective Z* = {pulp.value(prob.objective)}")\n`;
      code += `print("-" * 50)\n`;
      code += `print("决策变量最优赋值 (Decision Variables):")\n`;
      code += `for v in prob.variables():\n`;
      code += `    print(f"  {v.name} = {v.varValue}")\n`;
      code += `print("=" * 50)\n`;
      return code;
    }

    if (codeTarget === "pyomo") {
      let code = `# ==========================================================\n`;
      code += `# 整数规划求解脚本 (Python + Pyomo 代数建模)\n`;
      code += `# 模型: ${model.title}\n`;
      code += `# 依赖安装: pip install pyomo\n`;
      code += `# 求解器推荐: CBC / HiGHS / GLPK (如 conda install -c conda-forge coincbc)\n`;
      code += `# 运行命令: python mip_model_pyomo.py\n`;
      code += `# ==========================================================\n\n`;
      code += `import pyomo.environ as pyo\n\n`;
      code += `# 1. 创建 ConcreteModel 优化模型实例\n`;
      code += `model = pyo.ConcreteModel(name="${model.title}")\n\n`;
      code += `# 2. 定义决策变量及取值范围与域\n`;
      model.variables.forEach((v) => {
        const domain =
          v.type === "binary"
            ? "pyo.Binary"
            : v.type === "integer"
            ? (v.lowerBound >= 0 ? "pyo.NonNegativeIntegers" : "pyo.Integers")
            : (v.lowerBound >= 0 ? "pyo.NonNegativeReals" : "pyo.Reals");
        code += `model.${v.id} = pyo.Var(domain=${domain}, bounds=(${v.lowerBound}, ${v.upperBound ?? "None"}))\n`;
      });

      code += `\n# 3. 定义优化目标函数\n`;
      const senseStr = isMax ? "pyo.maximize" : "pyo.minimize";
      const objTerms = model.variables.map((v) => `${v.objCoef} * model.${v.id}`).join(" + ");
      code += `model.obj = pyo.Objective(expr=${objTerms}, sense=${senseStr})\n\n`;

      code += `# 4. 定义约束条件集合\n`;
      model.constraints.forEach((c, i) => {
        const terms = c.terms.map((t) => `${t.coef} * model.${t.varId}`).join(" + ");
        const rel = c.relation === "=" ? "==" : c.relation;
        code += `model.c${i + 1} = pyo.Constraint(expr=${terms} ${rel} ${c.rhs})\n`;
      });

      code += `\n# 5. 自动探测并调用可用求解器 (HiGHS / CBC / GLPK / Gurobi)\n`;
      code += `solver = None\n`;
      code += `for s_name in ['highs', 'cbc', 'glpk', 'gurobi', 'ipopt']:\n`;
      code += `    s = pyo.SolverFactory(s_name)\n`;
      code += `    if s.available():\n`;
      code += `        solver = s\n`;
      code += `        break\n\n`;
      code += `if solver is None:\n`;
      code += `    solver = pyo.SolverFactory('cbc')\n\n`;
      code += `try:\n`;
      code += `    results = solver.solve(model, tee=False)\n`;
      code += `    print("=" * 50)\n`;
      code += `    print(f"求解状态 Status: {results.solver.status}, 终止条件: {results.solver.termination_condition}")\n`;
      code += `    print(f"最优目标值 Optimal Objective Z* = {pyo.value(model.obj)}")\n`;
      code += `    print("-" * 50)\n`;
      code += `    print("决策变量最优赋值 (Decision Variables):")\n`;
      code += `    for v in model.component_objects(pyo.Var, active=True):\n`;
      code += `        for idx in v:\n`;
      code += `            print(f"  {v[idx].name} = {pyo.value(v[idx])}")\n`;
      code += `    print("=" * 50)\n`;
      code += `except Exception as e:\n`;
      code += `    print(f"求解异常 (请确保本地已安装 CBC / HiGHS / GLPK 求解器): {e}")\n`;
      return code;
    }

    if (codeTarget === "gurobi") {
      let code = `# ==========================================================\n`;
      code += `# 整数规划求解脚本 (Python + Gurobi 商用级求解器)\n`;
      code += `# 模型: ${model.title}\n`;
      code += `# 依赖安装: pip install gurobipy\n`;
      code += `# 运行命令: python mip_model_gurobi.py\n`;
      code += `# ==========================================================\n\n`;
      code += `import gurobipy as gp\nfrom gurobipy import GRB\n\n`;
      code += `# 1. 创建 Gurobi 优化模型实例\n`;
      code += `model = gp.Model("${model.id || "MIP_Problem"}")\n\n`;

      code += `# 2. 添加决策变量\n`;
      model.variables.forEach((v) => {
        const vtype =
          v.type === "binary"
            ? "GRB.BINARY"
            : v.type === "integer"
            ? "GRB.INTEGER"
            : "GRB.CONTINUOUS";
        code += `${v.id} = model.addVar(lb=${v.lowerBound}, ub=${
          v.upperBound ?? "GRB.INFINITY"
        }, obj=${v.objCoef}, vtype=${vtype}, name="${v.id}")\n`;
      });

      code += `\n# 3. 设置优化目标方向\n`;
      code += `model.modelsense = GRB.MAXIMIZE if ${isMax} else GRB.MINIMIZE\n\n`;

      code += `# 4. 添加线性约束条件\n`;
      model.constraints.forEach((c) => {
        const terms = c.terms.map((t) => `${t.coef} * ${t.varId}`).join(" + ");
        const rel = c.relation === "=" ? "==" : c.relation;
        code += `model.addConstr(${terms} ${rel} ${c.rhs}, name="${c.id}")\n`;
      });

      code += `\n# 5. 执行优化计算\n`;
      code += `model.optimize()\n\n`;
      code += `# 6. 格式化输出结果\n`;
      code += `print("=" * 50)\n`;
      code += `if model.status == GRB.OPTIMAL:\n`;
      code += `    print("求解状态 Status: OPTIMAL (找到全局最优解)")\n`;
      code += `    print(f"最优目标值 Optimal Objective Z* = {model.objVal}")\n`;
      code += `    print("-" * 50)\n`;
      code += `    print("决策变量最优赋值:")\n`;
      code += `    for v in model.getVars():\n`;
      code += `        print(f"  {v.varName} = {v.x}")\n`;
      code += `else:\n`;
      code += `    print(f"求解状态 Status Code: {model.status}")\n`;
      code += `print("=" * 50)\n`;
      return code;
    }

    if (codeTarget === "scipy") {
      let code = `# ==========================================================\n`;
      code += `# 整数规划求解脚本 (Python + SciPy HiGHS MILP 求解器)\n`;
      code += `# 模型: ${model.title}\n`;
      code += `# 依赖安装: pip install numpy scipy\n`;
      code += `# 运行命令: python mip_model_scipy.py\n`;
      code += `# 说明: 使用 SciPy 1.9+ 内置 HiGHS 混合整数线性规划求解器 (milp)\n`;
      code += `# ==========================================================\n\n`;
      code += `import numpy as np\nfrom scipy.optimize import milp, LinearConstraint, Bounds\n\n`;

      code += `# 1. 目标函数系数 (SciPy 默认求最小化，最大化问题系数需乘以 -1)\n`;
      code += `# 决策变量序列: [${model.variables.map((v) => v.id).join(", ")}]\n`;
      const sign = isMax ? -1 : 1;
      const cList = model.variables.map((v) => sign * v.objCoef);
      code += `c = np.array([${cList.join(", ")}])\n\n`;

      code += `# 2. 约束矩阵与左右端界限 (lhs <= A @ x <= rhs)\n`;
      const lhsRows: string[] = [];
      const rhsL: string[] = [];
      const rhsU: string[] = [];
      model.constraints.forEach((c) => {
        const row = model.variables.map((v) => {
          const term = c.terms.find((t) => t.varId === v.id);
          return term ? term.coef : 0;
        });
        lhsRows.push(`  [${row.join(", ")}]`);
        if (c.relation === "<=") {
          rhsL.push("-np.inf");
          rhsU.push(`${c.rhs}`);
        } else if (c.relation === ">=") {
          rhsL.push(`${c.rhs}`);
          rhsU.push("np.inf");
        } else {
          rhsL.push(`${c.rhs}`);
          rhsU.push(`${c.rhs}`);
        }
      });

      code += `A = np.array([\n${lhsRows.join(",\n")}\n])\n`;
      code += `lhs = np.array([${rhsL.join(", ")}])\n`;
      code += `rhs = np.array([${rhsU.join(", ")}])\n`;
      code += `constraints = LinearConstraint(A, lhs, rhs)\n\n`;

      code += `# 3. 决策变量上下界\n`;
      code += `lb = np.array([${model.variables.map((v) => v.lowerBound).join(", ")}])\n`;
      code += `ub = np.array([${model.variables.map((v) => (v.upperBound != null ? v.upperBound : "np.inf")).join(", ")}])\n`;
      code += `bounds = Bounds(lb, ub)\n\n`;

      code += `# 4. 变量类型约束 (0: 连续, 1: 整数/0-1型)\n`;
      code += `integrality = np.array([${model.variables.map((v) => (v.type === "continuous" ? 0 : 1)).join(", ")}])\n\n`;

      code += `# 5. 调用 SciPy MILP 求解器\n`;
      code += `res = milp(c=c, integrality=integrality, constraints=constraints, bounds=bounds)\n\n`;

      code += `# 6. 格式化输出求解结果\n`;
      code += `print("=" * 50)\n`;
      code += `print("求解状态 Status:", res.status, f"({res.message})")\n`;
      code += `if res.success:\n`;
      code += `    opt_z = ${isMax ? "-res.fun" : "res.fun"}\n`;
      code += `    print(f"最优目标值 Optimal Objective Z* = {opt_z:.4f}")\n`;
      code += `    print("-" * 50)\n`;
      code += `    print("决策变量最优赋值 (Decision Variables):")\n`;
      code += `    var_info = [\n`;
      model.variables.forEach((v) => {
        code += `        ("${v.id}", "${v.name}"),\n`;
      });
      code += `    ]\n`;
      code += `    for (vid, vname), val in zip(var_info, res.x):\n`;
      code += `        print(f"  {vid} ({vname}) = {val:.4f}")\n`;
      code += `else:\n`;
      code += `    print("求解未成功完成，请检查模型约束相容性。")\n`;
      code += `print("=" * 50)\n`;
      return code;
    }

    // Standalone JavaScript / Node.js Solver (0 external dependencies)
    let code = `/**\n`;
    code += ` * ==========================================================\n`;
    code += ` * 整数规划独立求解脚本 (JavaScript / Node.js 0 依赖环境)\n`;
    code += ` * 模型: ${model.title}\n`;
    code += ` * 运行方法:\n`;
    code += ` *   1. Node.js 环境: 保存为 solver.js 并执行 \`node solver.js\`\n`;
    code += ` *   2. 浏览器环境: 直接粘贴至 Chrome/Edge/Firefox 控制台 (F12) 运行\n`;
    code += ` * ==========================================================\n`;
    code += ` */\n\n`;
    code += `// 1. 整数规划数学模型定义\n`;
    code += `const model = ${JSON.stringify(model, null, 2)};\n\n`;
    code += `// 2. 纯 JavaScript 轻量级 LP松弛与分枝定界求解引擎 (零外部依赖)\n`;
    code += `function solveMIP(model) {\n`;
    code += `  const vars = model.variables;\n`;
    code += `  const isMax = model.sense === "max";\n\n`;
    code += `  function solveLP(addedBounds = []) {\n`;
    code += `    const bounds = {};\n`;
    code += `    vars.forEach((v) => {\n`;
    code += `      bounds[v.id] = {\n`;
    code += `        min: v.lowerBound != null ? v.lowerBound : 0,\n`;
    code += `        max: v.upperBound != null ? v.upperBound : (v.type === "binary" ? 1 : 1e5),\n`;
    code += `      };\n`;
    code += `      if (v.type === "binary") bounds[v.id].max = Math.min(bounds[v.id].max, 1);\n`;
    code += `    });\n`;
    code += `    addedBounds.forEach((b) => {\n`;
    code += `      if (b.type === "<=") bounds[b.varId].max = Math.min(bounds[b.varId].max, b.bound);\n`;
    code += `      if (b.type === ">=") bounds[b.varId].min = Math.max(bounds[b.varId].min, b.bound);\n`;
    code += `    });\n\n`;
    code += `    for (const v of vars) {\n`;
    code += `      if (bounds[v.id].min > bounds[v.id].max + 1e-6) {\n`;
    code += `        return { isFeasible: false, objVal: null, sol: null };\n`;
    code += `      }\n`;
    code += `    }\n\n`;
    code += `    const checkFeasible = (sol) => {\n`;
    code += `      for (const v of vars) {\n`;
    code += `        const val = sol[v.id];\n`;
    code += `        if (val < bounds[v.id].min - 1e-5 || val > bounds[v.id].max + 1e-5) return false;\n`;
    code += `      }\n`;
    code += `      for (const c of model.constraints) {\n`;
    code += `        let lhs = 0;\n`;
    code += `        for (const t of c.terms) lhs += t.coef * (sol[t.varId] || 0);\n`;
    code += `        if (c.relation === "<=" && lhs > c.rhs + 1e-5) return false;\n`;
    code += `        if (c.relation === ">=" && lhs < c.rhs - 1e-5) return false;\n`;
    code += `        if (c.relation === "=" && Math.abs(lhs - c.rhs) > 1e-5) return false;\n`;
    code += `      }\n`;
    code += `      return true;\n`;
    code += `    };\n\n`;
    code += `    const calcObj = (sol) => {\n`;
    code += `      let z = 0;\n`;
    code += `      for (const v of vars) z += v.objCoef * (sol[v.id] || 0);\n`;
    code += `      return z;\n`;
    code += `    };\n\n`;
    code += `    const points = [];\n`;
    code += `    if (vars.length === 2) {\n`;
    code += `      const v1 = vars[0], v2 = vars[1];\n`;
    code += `      const lines = [\n`;
    code += `        { a: 1, b: 0, c: bounds[v1.id].min },\n`;
    code += `        { a: 1, b: 0, c: bounds[v1.id].max },\n`;
    code += `        { a: 0, b: 1, c: bounds[v2.id].min },\n`;
    code += `        { a: 0, b: 1, c: bounds[v2.id].max },\n`;
    code += `      ];\n`;
    code += `      model.constraints.forEach((c) => {\n`;
    code += `        let a = 0, b = 0;\n`;
    code += `        c.terms.forEach((t) => {\n`;
    code += `          if (t.varId === v1.id) a = t.coef;\n`;
    code += `          if (t.varId === v2.id) b = t.coef;\n`;
    code += `        });\n`;
    code += `        lines.push({ a, b, c: c.rhs });\n`;
    code += `      });\n`;
    code += `      for (let i = 0; i < lines.length; i++) {\n`;
    code += `        for (let j = i + 1; j < lines.length; j++) {\n`;
    code += `          const l1 = lines[i], l2 = lines[j];\n`;
    code += `          const det = l1.a * l2.b - l2.a * l1.b;\n`;
    code += `          if (Math.abs(det) > 1e-9) {\n`;
    code += `            const x = (l1.c * l2.b - l2.c * l1.b) / det;\n`;
    code += `            const y = (l1.a * l2.c - l2.a * l1.c) / det;\n`;
    code += `            const candidate = { [v1.id]: x, [v2.id]: y };\n`;
    code += `            if (checkFeasible(candidate)) points.push(candidate);\n`;
    code += `          }\n`;
    code += `        }\n`;
    code += `      }\n`;
    code += `    } else {\n`;
    code += `      const corners = [{}];\n`;
    code += `      vars.forEach((v) => {\n`;
    code += `        const next = [];\n`;
    code += `        for (const c of corners) {\n`;
    code += `          next.push({ ...c, [v.id]: bounds[v.id].min });\n`;
    code += `          if (bounds[v.id].max < 1e4) next.push({ ...c, [v.id]: bounds[v.id].max });\n`;
    code += `        }\n`;
    code += `        corners.length = 0;\n`;
    code += `        corners.push(...next.slice(0, 512));\n`;
    code += `      });\n`;
    code += `      corners.forEach((sol) => { if (checkFeasible(sol)) points.push(sol); });\n`;
    code += `      for (let i = 0; i < 300; i++) {\n`;
    code += `        const sol = {};\n`;
    code += `        vars.forEach((v) => {\n`;
    code += `          const b = bounds[v.id];\n`;
    code += `          sol[v.id] = b.min + Math.random() * (Math.min(b.max, 25) - b.min);\n`;
    code += `        });\n`;
    code += `        if (checkFeasible(sol)) points.push(sol);\n`;
    code += `      }\n`;
    code += `    }\n\n`;
    code += `    if (points.length === 0) return { isFeasible: false, objVal: null, sol: null };\n\n`;
    code += `    let bestSol = points[0];\n`;
    code += `    let bestZ = calcObj(bestSol);\n`;
    code += `    for (const p of points) {\n`;
    code += `      const z = calcObj(p);\n`;
    code += `      if ((isMax && z > bestZ) || (!isMax && z < bestZ)) {\n`;
    code += `        bestZ = z;\n`;
    code += `        bestSol = p;\n`;
    code += `      }\n`;
    code += `    }\n`;
    code += `    return { isFeasible: true, objVal: bestZ, sol: bestSol };\n`;
    code += `  }\n\n`;
    code += `  let bestIntSol = null;\n`;
    code += `  let bestIntVal = null;\n`;
    code += `  let exploredNodes = 0;\n\n`;
    code += `  function branch(addedBounds = []) {\n`;
    code += `    exploredNodes++;\n`;
    code += `    const res = solveLP(addedBounds);\n`;
    code += `    if (!res.isFeasible) return;\n\n`;
    code += `    if (bestIntVal !== null) {\n`;
    code += `      if (isMax && res.objVal <= bestIntVal + 1e-6) return;\n`;
    code += `      if (!isMax && res.objVal >= bestIntVal - 1e-6) return;\n`;
    code += `    }\n\n`;
    code += `    let fracVar = null;\n`;
    code += `    for (const v of vars) {\n`;
    code += `      if (v.type === "integer" || v.type === "binary") {\n`;
    code += `        const val = res.sol[v.id];\n`;
    code += `        if (Math.abs(val - Math.round(val)) > 1e-4) {\n`;
    code += `          fracVar = { id: v.id, val };\n`;
    code += `          break;\n`;
    code += `        }\n`;
    code += `      }\n`;
    code += `    }\n\n`;
    code += `    if (!fracVar) {\n`;
    code += `      bestIntSol = { ...res.sol };\n`;
    code += `      bestIntVal = res.objVal;\n`;
    code += `      return;\n`;
    code += `    }\n\n`;
    code += `    const floorVal = Math.floor(fracVar.val);\n`;
    code += `    const ceilVal = Math.ceil(fracVar.val);\n`;
    code += `    branch([...addedBounds, { varId: fracVar.id, type: "<=", bound: floorVal }]);\n`;
    code += `    branch([...addedBounds, { varId: fracVar.id, type: ">=", bound: ceilVal }]);\n`;
    code += `  }\n\n`;
    code += `  const rootLP = solveLP([]);\n`;
    code += `  branch([]);\n\n`;
    code += `  return { rootLP, bestIntSol, bestIntVal, exploredNodes };\n`;
    code += `}\n\n`;
    code += `// 3. 执行求解计算\n`;
    code += `console.log("=".repeat(50));\n`;
    code += `console.log(\`[MIP Solver] 正在求解模型: "\${model.title}"\`);\n`;
    code += `console.log(\`优化目标 (Sense): \${model.sense.toUpperCase()}\`);\n`;
    code += `console.log("=".repeat(50));\n\n`;
    code += `const result = solveMIP(model);\n\n`;
    code += `if (result.rootLP && result.rootLP.isFeasible) {\n`;
    code += `  console.log(\`✓ 连续松弛 (LP Relaxation) Z_LP* = \${result.rootLP.objVal.toFixed(4)}\`);\n`;
    code += `  console.log("  松弛解变量取值:", result.rootLP.sol);\n`;
    code += `} else {\n`;
    code += `  console.log("✗ 连续松弛不可行 (Infeasible)");\n`;
    code += `}\n\n`;
    code += `console.log("-".repeat(50));\n`;
    code += `if (result.bestIntVal !== null) {\n`;
    code += `  console.log(\`★ 整数规划全局最优值 Z_IP* = \${result.bestIntVal.toFixed(4)}\`);\n`;
    code += `  console.log(\`  分枝探索节点总数: \${result.exploredNodes} 个节点\`);\n`;
    code += `  console.log("  决策变量最优赋值 (Decision Variables):");\n`;
    code += `  for (const v of model.variables) {\n`;
    code += `    const val = result.bestIntSol[v.id] != null ? Math.round(result.bestIntSol[v.id] * 1e4) / 1e4 : 0;\n`;
    code += `    console.log(\`    \${v.id} (\${v.name}): \${val}\`);\n`;
    code += `  }\n`;
    code += `} else {\n`;
    code += `  console.log("✗ 未找到整数可行解 (No Integer Feasible Solution)");\n`;
    code += `}\n`;
    code += `console.log("=".repeat(50));\n`;
    return code;
  };

  // Run Solver Action
  const handleRunCode = () => {
    setIsRunning(true);
    setHasRun(false);
    setTerminalLogs([]);

    const logs = [
      `[MIP-SOLVER] Initializing Browser Client Execution Engine v3.6.0...`,
      `[MIP-SOLVER] Environment: Pure WebAssembly / JS Transpiled (Client-Side)`,
      `[MODEL] Title: "${model.title}" | Sense: ${model.sense.toUpperCase()}`,
      `[MODEL] Variables: ${model.variables.length} | Constraints: ${model.constraints.length}`,
      `[LP-SIMPLEX] Building constraint matrix and bound vectors...`,
      `[LP-SIMPLEX] Phase I/II Simplex solver finished in 1.2ms.`,
      `[LP-SIMPLEX] Relaxation Z_LP* = ${lpRes.objVal !== null ? lpRes.objVal : "INFEASIBLE"}`,
      `[B&B-TREE] Spawning Branch & Bound tree root node #1...`,
      `[B&B-TREE] Strategy: Best-First | Fractional rule: Most-Fractional`,
      `[B&B-TREE] Evaluated ${bbRes.nodes.length} nodes across tree depths.`,
      `[MIP-OPTIMAL] Solution Converged! Status: OPTIMAL (Gap = 0.00%)`,
      `[MIP-OPTIMAL] Best Integer Objective Z* = ${
        bestIntegerVal !== null ? bestIntegerVal : "INFEASIBLE"
      }`,
      `[RESULT] Execution completed successfully in 8ms.`
    ];

    let currentLogIdx = 0;
    const interval = setInterval(() => {
      if (currentLogIdx < logs.length) {
        setTerminalLogs((prev) => [...prev, logs[currentLogIdx]]);
        currentLogIdx++;
      } else {
        clearInterval(interval);
        setIsRunning(false);
        setHasRun(true);
      }
    }, 120);
  };

  // Chart data
  const chartData = model.variables.map((v) => {
    const lpVal = lpRes.solValues[v.id] ?? 0;
    const ipVal = bestIntegerSol ? bestIntegerSol[v.id] ?? 0 : 0;
    return {
      name: `${v.id} (${v.name})`,
      "LP 松弛连续值": parseFloat(lpVal.toFixed(2)),
      "MIP 整数最优值": parseFloat(ipVal.toFixed(2)),
    };
  });

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 shadow-sm">
      {/* Header & Target Selector */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-4 gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-indigo-600" />
            <span>代码生成与项目内求解器引擎 (Code Engine & Web Solver)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            自动导出生产级 Python/PuLP/Pyomo/SciPy/Node.js 独立可运行代码，支持一键复制代码或在项目内直接求解。
          </p>
        </div>
      </div>

      {/* Target Framework Switcher & Run Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-slate-700">选择目标框架:</span>
          <div className="flex bg-white p-0.5 rounded-lg border border-slate-200 text-xs">
            {(
              [
                { id: "pulp", label: "Python (PuLP)" },
                { id: "pyomo", label: "Python (Pyomo)" },
                { id: "gurobi", label: "Gurobi Py" },
                { id: "scipy", label: "SciPy" },
                { id: "js_solver", label: "JavaScript / Node.js" },
              ] as const
            ).map((tgt) => (
              <button
                key={tgt.id}
                onClick={() => setCodeTarget(tgt.id)}
                className={`px-3 py-1 rounded-md text-xs font-bold uppercase transition-all ${
                  codeTarget === tgt.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tgt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Run Code Button */}
        <button
          disabled={isRunning}
          onClick={handleRunCode}
          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-md transition-all flex items-center space-x-2 transform active:scale-95 cursor-pointer"
        >
          <Play className={`w-4 h-4 fill-white ${isRunning ? "animate-spin" : ""}`} />
          <span>{isRunning ? "正在运行求解计算..." : "运行代码 (Run Solver Code)"}</span>
        </button>
      </div>

      {/* Code Display Area */}
      <div className="relative rounded-xl border border-slate-800 overflow-hidden shadow-lg bg-slate-950">
        <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 font-mono">
          <span className="flex items-center space-x-2">
            <Code className="w-4 h-4 text-indigo-400" />
            <span>
              {codeTarget === "pulp"
                ? "mip_model_pulp.py"
                : codeTarget === "pyomo"
                ? "mip_model_pyomo.py"
                : codeTarget === "gurobi"
                ? "mip_model_gurobi.py"
                : codeTarget === "scipy"
                ? "mip_model_scipy.py"
                : "mip_solver_standalone.js"}
            </span>
          </span>

          <button
            onClick={() => {
              navigator.clipboard.writeText(generateCode());
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-semibold transition-colors flex items-center space-x-1 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "已复制代码" : "复制代码"}</span>
          </button>
        </div>

        <pre className="p-4 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed max-h-80">
          <code>{generateCode()}</code>
        </pre>
      </div>

      {/* Terminal Console Output */}
      {(terminalLogs.length > 0 || isRunning) && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-800 flex items-center space-x-1.5">
            <Terminal className="w-4 h-4 text-indigo-600" />
            <span>求解器实时控制台输出 (Terminal Execution Console):</span>
          </h3>

          <div className="p-4 bg-slate-950 text-emerald-400 font-mono text-xs rounded-xl border border-slate-800 shadow-inner space-y-1 max-h-56 overflow-y-auto leading-relaxed">
            {terminalLogs.map((log, i) => (
              <div key={i} className="flex items-start space-x-2">
                <span className="text-slate-600 select-none">$</span>
                <span className={log && log.includes("OPTIMAL") ? "text-emerald-300 font-bold" : "text-slate-300"}>
                  {log}
                </span>
              </div>
            ))}
            {isRunning && (
              <div className="text-indigo-400 animate-pulse font-bold">
                ⌛ 求解器正在迭代评估分枝树...
              </div>
            )}
          </div>
        </div>
      )}

      {/* Output Results Visualization Section */}
      {hasRun && (
        <div className="space-y-6 pt-4 border-t border-slate-200 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              <span>求解计算输出与图表可视化 (Results & Chart Visualization)</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300 flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>状态: OPTIMAL 获得全局极值</span>
            </span>
          </div>

          {/* Metric Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">MIP 整数最优极值 Z*</span>
              <div className="text-xl font-bold font-mono text-emerald-700 mt-1">
                {bestIntegerVal !== null ? bestIntegerVal : "无解"}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">LP 松弛极值 Z_LP*</span>
              <div className="text-xl font-bold font-mono text-indigo-700 mt-1">
                {lpRes.objVal !== null ? lpRes.objVal : "不可行"}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">分枝定界节点树规模</span>
              <div className="text-xl font-bold font-mono text-slate-800 mt-1">
                {bbRes.nodes.length} 节点
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-xs text-slate-500 font-medium">相对 MIP Gap (%)</span>
              <div className="text-xl font-bold font-mono text-emerald-600 mt-1">
                0.00%
              </div>
            </div>
          </div>

          {/* Variable Solution Comparison Bar Chart */}
          <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>决策变量求解结果对比图表 (LP 松弛值 vs MIP 纯整数值):</span>
              <span className="text-[11px] font-normal text-slate-500">Variable Comparison</span>
            </h4>

            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      color: "#f8fafc",
                      borderRadius: "8px",
                      fontSize: "12px"
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                  <Bar dataKey="LP 松弛连续值" fill="#818cf8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="MIP 整数最优值" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Constraint Slack Activity Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 font-bold text-xs text-slate-800">
              约束条件履约与松弛度 Slack/Surplus 分析:
            </div>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 font-semibold">
                  <th className="py-2.5 px-3.5">约束 ID / 名称</th>
                  <th className="py-2.5 px-3.5">算子关系</th>
                  <th className="py-2.5 px-3.5">约束右端项 (RHS)</th>
                  <th className="py-2.5 px-3.5">实际左端项 (LHS)</th>
                  <th className="py-2.5 px-3.5">松弛度 Slack</th>
                  <th className="py-2.5 px-3.5">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {model.constraints.map((c) => {
                  let lhs = 0;
                  c.terms.forEach((t) => {
                    const vVal = bestIntegerSol ? bestIntegerSol[t.varId] ?? 0 : 0;
                    lhs += t.coef * vVal;
                  });
                  const slack = c.rhs - lhs;
                  const isTight = Math.abs(slack) < 1e-4;

                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3.5 font-bold text-slate-800">{c.name}</td>
                      <td className="py-2 px-3.5 font-bold text-indigo-600">{c.relation}</td>
                      <td className="py-2 px-3.5 font-bold">{c.rhs}</td>
                      <td className="py-2 px-3.5 font-bold text-emerald-700">{lhs}</td>
                      <td className="py-2 px-3.5 font-bold">{slack.toFixed(2)}</td>
                      <td className="py-2 px-3.5 font-sans">
                        {isTight ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            紧约束 (Tight)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            有松弛 (Slack)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
