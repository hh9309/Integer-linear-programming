export type VarType = "continuous" | "integer" | "binary";

export interface DecisionVariable {
  id: string;
  name: string;
  type: VarType;
  lowerBound: number;
  upperBound: number | null;
  objCoef: number; // Coefficient in objective function
}

export interface ConstraintTerm {
  varId: string;
  coef: number;
}

export type RelationType = "<=" | ">=" | "=";

export interface LinearConstraint {
  id: string;
  name: string;
  terms: ConstraintTerm[];
  relation: RelationType;
  rhs: number; // Right-hand side
}

export type OptimizationSense = "max" | "min";

export type SliceTab =
  | "theory"
  | "sandbox"
  | "bb_tree"
  | "implicit_enum"
  | "cases"
  | "code_engine"
  | "ai_engine"
  | "knowledge_guide";

export interface MIPModel {
  id?: string;
  title: string;
  description: string;
  sense: OptimizationSense;
  variables: DecisionVariable[];
  constraints: LinearConstraint[];
  problemType?: "IP" | "MIP" | "Binary";
}

export type NodeStatus =
  | "active" // Branching candidate
  | "integer_feasible" // Found pure integer solution, candidate for global bound update
  | "pruned_bound" // Pruned because relaxation bound is worse than best integer
  | "pruned_infeasible" // Pruned because LP relaxation is infeasible
  | "pruned_integrality" // Pruned because LP solution is already fully integer
  | "current"; // Currently evaluated step node

export interface SubproblemConstraint {
  varId: string;
  type: "<=" | ">=";
  bound: number;
}

export interface BBNode {
  id: number;
  parentId: number | null;
  depth: number;
  branchVarId?: string;
  branchCondition?: string; // e.g., "x1 <= 2" or "x1 >= 3"
  addedConstraints: SubproblemConstraint[];
  
  // LP Relaxation Result
  isFeasible: boolean;
  objVal: number | null;
  solValues: Record<string, number>; // varId -> value
  isInteger: boolean;
  fractionalVarId?: string;
  fractionalVarVal?: number;
  
  // Dual / Shadow Prices (constraintId -> shadow price)
  shadowPrices?: Record<string, number>;
  
  status: NodeStatus;
  pruneReason?: string;
  stepNumber: number;
  
  // Children node IDs
  childrenIds: number[];
}

export interface StepHistoryItem {
  stepIndex: number;
  currentNodeId: number;
  actionDescription: string;
  upperBound: number;
  lowerBound: number;
  bestIntegerSol: Record<string, number> | null;
  bestIntegerVal: number | null;
  openNodesCount: number;
  treeSnapshot: BBNode[];
}

export interface ImplicitEnumStep {
  step: number;
  branchVector: Record<string, number | null>; // varId -> 1, 0, or null (unassigned)
  subproblemZ: number | null;
  completionBestZ: number | null;
  isFeasible: boolean;
  isPruned: boolean;
  pruneReason: string;
  comment: string;
}

export interface CaseStudy {
  id: string;
  title: string;
  category: string;
  description: string;
  iconName: string;
  model: MIPModel;
  extraVisualData?: any;
}

export interface AiDiagnosisReport {
  mipGapAnalysis: string;
  shadowPriceExplanation: string;
  branchingStrategyRecommendation: string;
  searchOrderRecommendation: string;
  bottleneckConstraints: string;
}
