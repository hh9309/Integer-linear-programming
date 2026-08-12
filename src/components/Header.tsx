import React from "react";
import {
  Layers,
  Cpu,
  GitFork,
  Search,
  Binary,
  BookOpen,
  Code2,
  Sparkles,
  FileDown,
  RotateCcw,
  SlidersHorizontal,
  GraduationCap,
} from "lucide-react";
import { SliceTab } from "../types/lp";

interface HeaderProps {
  activeTab: SliceTab;
  setActiveTab: (tab: SliceTab) => void;
  onOpenReport: () => void;
  onResetModel: () => void;
  modelTitle: string;
  problemType?: string;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenReport,
  onResetModel,
  modelTitle,
  problemType,
}) => {
  const tabs = [
    { id: "theory" as SliceTab, label: "1. 松弛理论", icon: BookOpen },
    { id: "sandbox" as SliceTab, label: "2. 模型沙盒", icon: SlidersHorizontal },
    { id: "bb_tree" as SliceTab, label: "3. 分枝定界树", icon: GitFork },
    { id: "implicit_enum" as SliceTab, label: "4. 0-1隐枚举", icon: Binary },
    { id: "cases" as SliceTab, label: "5. 六大案例", icon: Layers },
    { id: "code_engine" as SliceTab, label: "6. 代码引擎", icon: Code2 },
    { id: "ai_engine" as SliceTab, label: "7. AI 诊断引擎", icon: Sparkles },
    { id: "knowledge_guide" as SliceTab, label: "8. 知识导引", icon: GraduationCap },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm text-slate-800">
      {/* Top Banner Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Brand & Title */}
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
            IP
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                整数规划与组合优化实验室
              </h1>
              <span className="text-xs px-2 py-0.5 rounded bg-indigo-50 text-indigo-600 font-semibold border border-indigo-100">
                v2.5
              </span>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
              <span>当前载入模型: <strong className="text-slate-800 font-semibold">{modelTitle}</strong></span>
              {problemType && (
                <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[10px] font-mono border border-slate-200">
                  {problemType}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onResetModel}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors shadow-sm"
            title="重置为默认 2D 模型"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>重置模型</span>
          </button>

          <button
            onClick={onOpenReport}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all transform active:scale-95"
          >
            <FileDown className="w-4 h-4" />
            <span>导出报告</span>
          </button>
        </div>
      </div>

      {/* Slice Toolbar Tabs (Professional Polish 切片导航) */}
      <div className="bg-slate-50/80 border-t border-slate-200 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center space-x-1 overflow-x-auto py-1 scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-all duration-150 ${
                  isActive
                    ? "bg-white text-indigo-700 shadow-sm border border-indigo-200 font-semibold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
