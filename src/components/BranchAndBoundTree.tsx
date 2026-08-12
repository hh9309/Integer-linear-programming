import React, { useState, useEffect, useMemo } from "react";
import { MIPModel, BBNode, StepHistoryItem } from "../types/lp";
import {
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  GitBranch,
  Layers,
  LayoutGrid,
  CheckCircle2,
  AlertTriangle,
  Scissors,
  Zap,
  Sparkles,
  Info,
  Sliders,
  Scale
} from "lucide-react";

interface BranchAndBoundTreeProps {
  model: MIPModel;
  bbSimulation: {
    nodes: BBNode[];
    history: StepHistoryItem[];
  };
  bbSearchStrategy: "best_first" | "dfs" | "bfs";
  setBbSearchStrategy: (strategy: "best_first" | "dfs" | "bfs") => void;
  currentStepIndex: number;
  setCurrentStepIndex: React.Dispatch<React.SetStateAction<number>>;
  selectedNodeId: number | null;
  setSelectedNodeId: (id: number | null) => void;
}

export function BranchAndBoundTree({
  model,
  bbSimulation,
  bbSearchStrategy,
  setBbSearchStrategy,
  currentStepIndex,
  setCurrentStepIndex,
  selectedNodeId,
  setSelectedNodeId,
}: BranchAndBoundTreeProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState<number>(1000); // ms per step
  const [viewMode, setViewMode] = useState<"tree" | "grid">("tree");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "integer" | "pruned">("all");

  const totalSteps = bbSimulation.history.length;
  const currentStep = bbSimulation.history[currentStepIndex] || bbSimulation.history[0];
  const activeTreeNodes = currentStep?.treeSnapshot || bbSimulation.nodes;

  // Selected node details
  const selectedNode =
    activeTreeNodes.find((n) => n.id === selectedNodeId) || activeTreeNodes[0];

  // Auto-play timer effect
  useEffect(() => {
    let timer: any = null;
    if (isPlaying) {
      if (currentStepIndex >= totalSteps - 1) {
        setIsPlaying(false);
      } else {
        timer = setInterval(() => {
          setCurrentStepIndex((prev) => Math.min(prev + 1, totalSteps - 1));
        }, playSpeed);
      }
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, currentStepIndex, totalSteps, playSpeed, setCurrentStepIndex]);

  // Group nodes by depth for hierarchical tree view
  const nodesByDepth = useMemo(() => {
    const map = new Map<number, BBNode[]>();
    activeTreeNodes.forEach((node) => {
      const depth = node.depth;
      if (!map.has(depth)) {
        map.set(depth, []);
      }
      map.get(depth)!.push(node);
    });
    return Array.from(map.entries()).sort(([d1], [d2]) => d1 - d2);
  }, [activeTreeNodes]);

  // Filtered nodes for grid view
  const filteredNodes = useMemo(() => {
    if (statusFilter === "all") return activeTreeNodes;
    if (statusFilter === "active") return activeTreeNodes.filter((n) => n.status === "active");
    if (statusFilter === "integer") return activeTreeNodes.filter((n) => n.status === "integer_feasible");
    if (statusFilter === "pruned") return activeTreeNodes.filter((n) => (n.status || "").startsWith("pruned"));
    return activeTreeNodes;
  }, [activeTreeNodes, statusFilter]);

  const getNodeStatusBadge = (node: BBNode, isCurrentStepNode: boolean) => {
    if (isCurrentStepNode) {
      return (
        <span className="flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300 animate-pulse">
          <Zap className="w-3 h-3 text-indigo-600 fill-indigo-600" />
          <span>评估中</span>
        </span>
      );
    }
    if (node.status === "integer_feasible") {
      return (
        <span className="flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <Sparkles className="w-3 h-3 text-emerald-600 fill-emerald-600" />
          <span>纯整数解</span>
        </span>
      );
    }
    if ((node.status || "").startsWith("pruned")) {
      let label = "剪枝";
      if (node.status === "pruned_bound") label = "界限剪枝";
      if (node.status === "pruned_infeasible") label = "不可行剪枝";
      if (node.status === "pruned_integrality") label = "整数解剪枝";

      return (
        <span className="flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
          <Scissors className="w-3 h-3 text-rose-600" />
          <span>{label}</span>
        </span>
      );
    }
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
        活跃分枝
      </span>
    );
  };

  const getNodeCardStyle = (node: BBNode) => {
    const isCurrentStepNode = currentStep?.currentNodeId === node.id;
    const isSelected = selectedNodeId === node.id;

    let base = "node-transition relative p-3 rounded-xl border text-left overflow-hidden cursor-pointer shadow-sm";

    if (isCurrentStepNode) {
      base += " bg-gradient-to-br from-indigo-50 via-indigo-100/70 to-violet-50 border-indigo-500 ring-2 ring-indigo-500/50 shadow-lg scale-105 z-10 animate-node-glow";
    } else if (node.status === "integer_feasible") {
      base += " bg-gradient-to-br from-emerald-50 via-teal-50 to-green-100 border-emerald-400 text-emerald-950 shadow-emerald-100/80 hover:scale-102";
    } else if ((node.status || "").startsWith("pruned")) {
      base += " bg-gradient-to-br from-rose-50 via-red-50 to-amber-50/60 border-red-300 text-red-950 shadow-sm opacity-90 animate-node-prune hover:opacity-100";
    } else {
      base += " bg-gradient-to-br from-indigo-50/70 via-sky-50/50 to-white border-indigo-200 text-indigo-950 hover:border-indigo-400 hover:shadow-md hover:scale-102";
    }

    if (isSelected && !isCurrentStepNode) {
      base += " ring-2 ring-indigo-600 border-indigo-600 shadow-md";
    }

    return base;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Interactive Tree Area */}
      <div className="lg:col-span-8 space-y-4">
        {/* Step Control & Player Toolbar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            {/* Search Strategy Selector */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-700 flex items-center space-x-1">
                <GitBranch className="w-4 h-4 text-indigo-600" />
                <span>搜索策略:</span>
              </span>
              <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                {(["best_first", "dfs", "bfs"] as const).map((strategy) => (
                  <button
                    key={strategy}
                    onClick={() => {
                      setIsPlaying(false);
                      setBbSearchStrategy(strategy);
                      setCurrentStepIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      bbSearchStrategy === strategy
                        ? "bg-white text-indigo-700 shadow-sm border border-indigo-100 font-bold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {strategy === "best_first"
                      ? "优先最佳 (Best-First)"
                      : strategy === "dfs"
                      ? "深度优先 (DFS)"
                      : "广度优先 (BFS)"}
                  </button>
                ))}
              </div>
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center space-x-2">
              <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                <button
                  onClick={() => setViewMode("tree")}
                  className={`flex items-center space-x-1 px-2.5 py-1 rounded-md font-semibold transition-all ${
                    viewMode === "tree"
                      ? "bg-white text-indigo-700 shadow-sm border border-indigo-100 font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>树形层级图</span>
                </button>
                <button
                  onClick={() => setViewMode("grid")}
                  className={`flex items-center space-x-1 px-2.5 py-1 rounded-md font-semibold transition-all ${
                    viewMode === "grid"
                      ? "bg-white text-indigo-700 shadow-sm border border-indigo-100 font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>节点矩阵</span>
                </button>
              </div>
            </div>
          </div>

          {/* Playback Controls & Progress Slider */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-1.5">
              <button
                title="重置到第一步"
                disabled={currentStepIndex <= 0}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIndex(0);
                }}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 transition-colors"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>

              <button
                title="上一步"
                disabled={currentStepIndex <= 0}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIndex((prev) => Math.max(prev - 1, 0));
                }}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                title={isPlaying ? "暂停自动推演" : "播放自动分枝推演"}
                onClick={() => setIsPlaying(!isPlaying)}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-sm transition-all transform active:scale-95 ${
                  isPlaying ? "bg-amber-600 hover:bg-amber-700" : "bg-indigo-600 hover:bg-indigo-700"
                }`}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
                <span>{isPlaying ? "暂停推演" : "自动推演"}</span>
              </button>

              <button
                title="下一步"
                disabled={currentStepIndex >= totalSteps - 1}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIndex((prev) => Math.min(prev + 1, totalSteps - 1));
                }}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                title="跳转到最终搜索结果"
                disabled={currentStepIndex >= totalSteps - 1}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStepIndex(totalSteps - 1);
                }}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 transition-colors"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>

            {/* Slider & Speed Picker */}
            <div className="flex items-center space-x-3 flex-1 max-w-xs">
              <input
                type="range"
                min={0}
                max={totalSteps - 1}
                value={currentStepIndex}
                onChange={(e) => {
                  setIsPlaying(false);
                  setCurrentStepIndex(parseInt(e.target.value, 10));
                }}
                className="w-full accent-indigo-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg"
              />
              <span className="text-xs font-mono font-bold text-slate-800 whitespace-nowrap">
                {currentStepIndex + 1} / {totalSteps}
              </span>
            </div>

            <div className="flex items-center space-x-1.5 text-xs text-slate-500">
              <span>速度:</span>
              <select
                value={playSpeed}
                onChange={(e) => setPlaySpeed(parseInt(e.target.value, 10))}
                className="bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 text-xs font-bold text-slate-700"
              >
                <option value={1500}>0.5x (慢速)</option>
                <option value={1000}>1.0x (标准)</option>
                <option value={500}>2.0x (快速)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tree Topology Canvas / Visual Container */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 min-h-[460px] shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-2">
            <div className="flex items-center space-x-2">
              <GitBranch className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-bold text-slate-800">
                分枝定界决策树拓扑图 (Branch & Bound Tree Animation Canvas)
              </span>
            </div>
            <div className="flex items-center space-x-3 text-[11px]">
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block animate-pulse"></span>
                <span>当前评估</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                <span>纯整数解</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                <span>剪枝节点</span>
              </span>
            </div>
          </div>

          {/* View Mode 1: Hierarchical Level-by-Level Tree Diagram */}
          {viewMode === "tree" && (
            <div className="space-y-6 my-auto py-2">
              {nodesByDepth.map(([depth, levelNodes]) => (
                <div key={depth} className="relative space-y-2">
                  <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                    <span>Depth {depth} (层级 {depth})</span>
                    <div className="flex-1 h-px bg-slate-100"></div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {levelNodes.map((node) => {
                      const isCurrentStepNode = currentStep?.currentNodeId === node.id;
                      return (
                        <div
                          key={node.id}
                          onClick={() => setSelectedNodeId(node.id)}
                          className={`animate-node-expand ${getNodeCardStyle(node)}`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono font-bold text-xs text-slate-900">
                              Node #{node.id}
                            </span>
                            {getNodeStatusBadge(node, isCurrentStepNode)}
                          </div>

                          <div className="text-xs font-mono text-slate-700 mt-1 flex items-center justify-between">
                            <span>极值 Z:</span>
                            <strong className="text-slate-900 text-xs">
                              {node.objVal !== null ? node.objVal : "不可行"}
                            </strong>
                          </div>

                          {node.branchCondition && (
                            <div className="text-[10px] font-mono text-indigo-700 mt-1.5 bg-indigo-50/90 px-1.5 py-0.5 rounded border border-indigo-100 flex items-center justify-between">
                              <span>分枝条件:</span>
                              <span className="font-bold">{node.branchCondition}</span>
                            </div>
                          )}

                          {node.parentId && (
                            <div className="text-[9px] text-slate-400 font-mono mt-1 text-right">
                              ↑ Parent Node #{node.parentId}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* View Mode 2: Grid View */}
          {viewMode === "grid" && (
            <div className="space-y-3 my-auto py-2">
              {/* Filter chips */}
              <div className="flex items-center space-x-2 text-xs mb-3">
                <span className="text-slate-500 font-semibold">状态筛选:</span>
                {(
                  [
                    { id: "all", label: "全部节点" },
                    { id: "active", label: "活跃分枝" },
                    { id: "integer", label: "纯整数解" },
                    { id: "pruned", label: "剪枝节点" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-2 py-0.5 rounded text-xs font-semibold transition-all ${
                      statusFilter === f.id
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filteredNodes.map((node) => {
                  const isCurrentStepNode = currentStep?.currentNodeId === node.id;
                  return (
                    <div
                      key={node.id}
                      onClick={() => setSelectedNodeId(node.id)}
                      className={`animate-node-expand ${getNodeCardStyle(node)}`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono font-bold text-xs text-slate-900">
                          Node #{node.id}
                        </span>
                        {getNodeStatusBadge(node, isCurrentStepNode)}
                      </div>

                      <div className="text-xs font-mono text-slate-700 mt-1">
                        Z ={" "}
                        <strong className="text-slate-900">
                          {node.objVal !== null ? node.objVal : "不可行"}
                        </strong>
                      </div>

                      {node.branchCondition && (
                        <div className="text-[10px] font-mono text-indigo-700 mt-1.5 bg-indigo-50 px-1 py-0.5 rounded border border-indigo-100">
                          {node.branchCondition}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Footer Indicator */}
          <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2 shadow-inner">
            <div className="flex items-center space-x-2">
              <Info className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                推演说明: <strong>{currentStep.actionDescription}</strong>
              </span>
            </div>
            <div className="flex items-center space-x-3 font-mono text-xs">
              <span className="text-emerald-700 font-bold">
                当前最佳整数解 Z*: {currentStep.bestIntegerVal ?? "暂无"}
              </span>
              <span className="text-indigo-700 font-bold">
                未搜索开放节点数: {currentStep.openNodesCount}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Node Inspector */}
      <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-sm h-fit">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
          <span className="flex items-center space-x-1.5">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <span>节点剖析器 (Node Inspector)</span>
          </span>
          <span className="font-mono text-xs text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
            Node #{selectedNode?.id}
          </span>
        </h3>

        {selectedNode ? (
          <div className="space-y-4 text-xs">
            {/* Status Summary */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">父节点 ID:</span>
                <span className="font-mono font-bold text-slate-800">
                  {selectedNode.parentId ? `Node #${selectedNode.parentId}` : "无 (根节点)"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">拓扑深度 (Depth):</span>
                <span className="font-mono font-bold text-slate-800">{selectedNode.depth}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">求解状态:</span>
                <span className="font-bold text-indigo-700">{selectedNode.status}</span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                <span className="text-slate-600 font-semibold">松弛极值 (Z_LP*):</span>
                <span className="font-mono font-bold text-indigo-700 text-sm">
                  {selectedNode.objVal !== null ? selectedNode.objVal : "无可行解"}
                </span>
              </div>
            </div>

            {/* Variable Assignments & Integrality Check */}
            <div className="space-y-2">
              <h4 className="font-bold text-slate-800 flex items-center justify-between">
                <span>变量松弛解与整数性检测:</span>
                <span className="text-[10px] font-normal text-slate-500">Variables Solution</span>
              </h4>

              <div className="p-3 bg-slate-900 rounded-xl text-slate-200 font-mono space-y-1.5 text-[11px] shadow-inner">
                {model.variables.map((v) => {
                  const val = selectedNode.solValues[v.id];
                  const isFrac = val !== undefined && !Number.isInteger(val);
                  return (
                    <div key={v.id} className="flex justify-between items-center">
                      <span className="text-slate-400">
                        {v.id} ({v.name}):
                      </span>
                      <span
                        className={`font-bold ${
                          isFrac ? "text-amber-300 underline" : "text-emerald-400"
                        }`}
                      >
                        {val !== undefined ? val : "N/A"}
                        {isFrac && <span className="text-[9px] ml-1 text-amber-400 font-sans">(非整)</span>}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Added Subproblem Branch Constraints */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-800">子问题分枝约束 (Branch Constraints):</h4>
              {selectedNode.addedConstraints.length === 0 ? (
                <p className="text-slate-400 italic bg-slate-50 p-2 rounded border border-slate-100">
                  无 (根节点原始模型规范)
                </p>
              ) : (
                <div className="space-y-1">
                  {selectedNode.addedConstraints.map((sc, i) => (
                    <div
                      key={i}
                      className="p-2 bg-indigo-50/80 border border-indigo-100 rounded-lg text-indigo-800 font-mono text-[11px] flex items-center justify-between"
                    >
                      <span>子约束 #{i + 1}:</span>
                      <strong className="font-bold">
                        {sc.varId} {sc.type} {sc.bound}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pruning Reason Banner */}
            {selectedNode.pruneReason && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 space-y-1">
                <span className="font-bold flex items-center space-x-1 text-rose-900">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>剪枝原因说明:</span>
                </span>
                <p className="text-xs leading-relaxed">{selectedNode.pruneReason}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-slate-400 text-xs text-center py-6">
            请点击左侧节点进行详细剖析。
          </p>
        )}
      </div>
    </div>
  );
}
