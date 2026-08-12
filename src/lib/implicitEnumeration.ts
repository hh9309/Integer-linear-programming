import { MIPModel, ImplicitEnumStep } from "../types/lp";

export function runImplicitEnumeration(model: MIPModel): ImplicitEnumStep[] {
  const binaryVars = model.variables.filter((v) => v.type === "binary" || v.type === "integer");
  const varIds = binaryVars.map((v) => v.id);
  const isMax = model.sense === "max";

  const steps: ImplicitEnumStep[] = [];
  let stepCounter = 0;

  let bestVal: number | null = null;
  let bestVector: Record<string, number> | null = null;

  // DFS traversal over binary decision tree
  function dfs(
    index: number,
    currentVector: Record<string, number | null>
  ) {
    if (stepCounter >= 30) return; // Cap for step-by-step clarity
    stepCounter++;

    // Calculate current objective value for fixed variables
    let fixedObj = 0;
    let maxPossibleObj = 0;
    let minPossibleObj = 0;

    varIds.forEach((id) => {
      const v = model.variables.find((v) => v.id === id);
      const coef = v?.objCoef ?? 0;
      const assigned = currentVector[id];

      if (assigned === 1) {
        fixedObj += coef;
        maxPossibleObj += coef;
        minPossibleObj += coef;
      } else if (assigned === 0) {
        // Adds 0
      } else {
        // Free variable
        if (coef > 0) maxPossibleObj += coef;
        if (coef < 0) minPossibleObj += coef;
      }
    });

    const optimisticBound = isMax ? maxPossibleObj : minPossibleObj;

    // Check bound filter test
    let prunedByBound = false;
    let boundReason = "";
    if (bestVal !== null) {
      if (isMax && optimisticBound <= bestVal) {
        prunedByBound = true;
        boundReason = `界限过滤剪枝：乐观上界 (${optimisticBound}) <= 当前最优解 (${bestVal})`;
      } else if (!isMax && optimisticBound >= bestVal) {
        prunedByBound = true;
        boundReason = `界限过滤剪枝：乐观下界 (${optimisticBound}) >= 当前最优解 (${bestVal})`;
      }
    }

    // Check constraint feasibility test under optimistic free variable assignment
    let prunedByInfeasible = false;
    let infeasibleReason = "";

    for (const c of model.constraints) {
      let currentLhs = 0;
      let maxPossibleLhs = 0;
      let minPossibleLhs = 0;

      c.terms.forEach((t) => {
        const assigned = currentVector[t.varId];
        if (assigned === 1) {
          currentLhs += t.coef;
          maxPossibleLhs += t.coef;
          minPossibleLhs += t.coef;
        } else if (assigned === 0) {
          // 0
        } else {
          // Free variable
          if (t.coef > 0) maxPossibleLhs += t.coef;
          if (t.coef < 0) minPossibleLhs += t.coef;
        }
      });

      if (c.relation === "<=" && minPossibleLhs > c.rhs) {
        prunedByInfeasible = true;
        infeasibleReason = `约束过滤剪枝：即使自由变量取最小贡献，约束 '${c.name}' (${minPossibleLhs} > ${c.rhs}) 依然违约。`;
        break;
      }
      if (c.relation === ">=" && maxPossibleLhs < c.rhs) {
        prunedByInfeasible = true;
        infeasibleReason = `约束过滤剪枝：即使自由变量取最大贡献，约束 '${c.name}' (${maxPossibleLhs} < ${c.rhs}) 依然违约。`;
        break;
      }
    }

    // Is fully assigned?
    const isFullyAssigned = varIds.every((id) => currentVector[id] !== null);

    let isFeasible = !prunedByInfeasible;
    if (isFullyAssigned) {
      // Exact feasibility test for full vector
      for (const c of model.constraints) {
        let lhs = 0;
        c.terms.forEach((t) => {
          lhs += t.coef * (currentVector[t.varId] ?? 0);
        });
        if (c.relation === "<=" && lhs > c.rhs) isFeasible = false;
        if (c.relation === ">=" && lhs < c.rhs) isFeasible = false;
        if (c.relation === "=" && lhs !== c.rhs) isFeasible = false;
      }
    }

    const isPruned = prunedByBound || prunedByInfeasible || (isFullyAssigned && !isFeasible);
    const pruneReason = prunedByBound
      ? boundReason
      : prunedByInfeasible
      ? infeasibleReason
      : isFullyAssigned && !isFeasible
      ? "完全赋值后不满足绝对约束条件"
      : "";

    if (isFullyAssigned && isFeasible) {
      if (
        bestVal === null ||
        (isMax && fixedObj > bestVal) ||
        (!isMax && fixedObj < bestVal)
      ) {
        bestVal = fixedObj;
        bestVector = {};
        varIds.forEach((id) => {
          bestVector![id] = currentVector[id]!;
        });
      }
    }

    steps.push({
      step: stepCounter,
      branchVector: { ...currentVector },
      subproblemZ: isFullyAssigned ? fixedObj : optimisticBound,
      completionBestZ: bestVal,
      isFeasible,
      isPruned,
      pruneReason,
      comment: isFullyAssigned
        ? isFeasible
          ? `完全赋值节点：获得 0-1 可行解 Z = ${fixedObj}，更新当前最优解！`
          : `完全赋值节点：不可行。`
        : isPruned
        ? pruneReason
        : `扩展分支：当前设定 [${Object.entries(currentVector)
            .filter(([, v]) => v !== null)
            .map(([k, v]) => `${k}=${v}`)
            .join(", ")}]，通过过滤检验，继续下探。`,
    });

    if (isPruned || isFullyAssigned || index >= varIds.length) return;

    // Branch on next free variable (e.g. Try x_k = 1 then x_k = 0)
    const nextVarId = varIds[index];

    // Branch 1: x_k = 1
    dfs(index + 1, { ...currentVector, [nextVarId]: 1 });

    // Branch 0: x_k = 0
    dfs(index + 1, { ...currentVector, [nextVarId]: 0 });
  }

  // Initial state: all variables free
  const initVector: Record<string, number | null> = {};
  varIds.forEach((id) => (initVector[id] = null));

  dfs(0, initVector);

  return steps;
}
