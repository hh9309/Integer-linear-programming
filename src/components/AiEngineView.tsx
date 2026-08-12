import React, { useState, useEffect, useRef } from "react";
import { MIPModel } from "../types/lp";
import { solveLPRelaxation, runBranchAndBoundSimulation } from "../lib/lpSolver";
import {
  Sparkles,
  Settings,
  BrainCircuit,
  MessageSquare,
  Send,
  Key,
  CheckCircle2,
  AlertCircle,
  X,
  Bot,
  User,
  Trash2,
  Cpu,
  Eye,
  EyeOff,
  ShieldAlert,
  HelpCircle
} from "lucide-react";

interface AiEngineViewProps {
  model: MIPModel;
}

type LLMModelType = "gemini-3.6-flash" | "deepseek-v4-pro";

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
  modelName?: string;
}

export function AiEngineView({ model }: AiEngineViewProps) {
  // localStorage persistent settings
  const [apiKey, setApiKey] = useState<string>(() => {
    return localStorage.getItem("ip_lab_llm_api_key") || "";
  });
  const [selectedModel, setSelectedModel] = useState<LLMModelType>(() => {
    const saved = localStorage.getItem("ip_lab_llm_model");
    if (saved === "deepseek-v4-pro" || saved === "gemini-3.6-flash") {
      return saved as LLMModelType;
    }
    return "gemini-3.6-flash";
  });

  // Modal Settings State
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(apiKey);
  const [tempModel, setTempModel] = useState<LLMModelType>(selectedModel);
  const [showKeyPassword, setShowKeyPassword] = useState(false);
  const [settingsSuccessMsg, setSettingsSuccessMsg] = useState("");

  // Chat & Diagnosis States
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const [aiDiagnosisPrompt, setAiDiagnosisPrompt] = useState(
    "请分析当前整数规划模型的松弛 Gap、冗余约束，并给出 Branch & Bound 求解策略选择建议。"
  );
  const [diagnosisResult, setDiagnosisResult] = useState<string | null>(null);
  const [isDiagnosisLoading, setIsDiagnosisLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Solvers calculation for prompt context
  const lpRes = solveLPRelaxation(model);
  const bbRes = runBranchAndBoundSimulation(model, "most_fractional", "best_first");
  const lastStep = bbRes.history.length > 0 ? bbRes.history[bbRes.history.length - 1] : null;
  const bestIntegerVal = lastStep?.bestIntegerVal ?? null;

  // Initialize welcome chat message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome-msg",
          sender: "ai",
          text: `👋 你好！我是 **IP-Lab 大模型助手**。已载入当前模型：**${model.title}**。\n包含 ${model.variables.length} 个决策变量，${model.constraints.length} 个约束条件。当前 LP 松弛值 $Z_{LP}^* = ${lpRes.objVal ?? "无解"}$，分枝定界整数解 $Z_{IP}^* = ${bestIntegerVal ?? "无解"}$。\n\n请输入任何关于求解算法、割平面法、隐枚举法或建模优化的疑问！`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          modelName: selectedModel === "gemini-3.6-flash" ? "Gemini 3.6 Flash" : "DeepSeek V4 Pro"
        }
      ]);
    }
  }, [model]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isChatLoading]);

  // Open settings modal handler
  const handleOpenSettings = () => {
    setTempApiKey(apiKey);
    setTempModel(selectedModel);
    setSettingsSuccessMsg("");
    setShowSettingsModal(true);
  };

  // Save settings handler
  const handleSaveSettings = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanKey = tempApiKey.trim();
    setApiKey(cleanKey);
    setSelectedModel(tempModel);

    localStorage.setItem("ip_lab_llm_api_key", cleanKey);
    localStorage.setItem("ip_lab_llm_model", tempModel);

    setSettingsSuccessMsg("✅ 大模型参数配置保存成功！");
    setAuthError(null);
    setTimeout(() => {
      setShowSettingsModal(false);
      setSettingsSuccessMsg("");
    }, 1000);
  };

  // Build model context string for LLM system prompt
  const getModelContext = () => {
    let ctx = `【当前模型信息】\n`;
    ctx += `标题: ${model.title}\n`;
    ctx += `优化方向: ${model.sense.toUpperCase()}\n`;
    ctx += `目标函数: Z = ${model.variables.map((v) => `${v.objCoef}*${v.id}`).join(" + ")}\n`;
    ctx += `决策变量 (${model.variables.length}): ${model.variables
      .map((v) => `${v.id}(${v.name},类型:${v.type},界:[${v.lowerBound},${v.upperBound ?? "∞"}])`)
      .join("; ")}\n`;
    ctx += `约束条件 (${model.constraints.length}):\n`;
    model.constraints.forEach((c) => {
      ctx += `  - ${c.name}: ${c.terms.map((t) => `${t.coef}*${t.varId}`).join(" + ")} ${c.relation} ${c.rhs}\n`;
    });
    ctx += `求解器状态: LP松弛极值 Z_LP* = ${lpRes.objVal ?? "N/A"}; 分枝定界最优整数解 Z_IP* = ${bestIntegerVal ?? "N/A"}\n`;
    return ctx;
  };

  // Core API caller with browser fetch
  const callLLM = async (userPrompt: string): Promise<string> => {
    if (!apiKey.trim()) {
      throw new Error("MISSING_KEY");
    }

    const context = getModelContext();
    const systemPrompt = `你是一位运筹学、整数规划 (IP/MIP) 与组合优化领域的严谨专家教授。请针对用户提出的关于模型、算法或教学理论的问题进行清晰专业、结构化的解答。格式请使用 Markdown。`;
    const fullContent = `${systemPrompt}\n\n${context}\n\n【用户问题】:\n${userPrompt}`;

    if (selectedModel === "gemini-3.6-flash") {
      // Call Google Gemini REST API directly from browser
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: fullContent }]
            }
          ]
        })
      });

      if (!response.ok) {
        const errorJson = await response.json().catch(() => ({}));
        const msg = errorJson.error?.message || `Gemini API HTTP Error ${response.status}`;
        throw new Error(`Gemini API 错误: ${msg}`);
      }

      const data = await response.json();
      const textResult = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textResult) {
        throw new Error("Gemini API 未返回文本内容");
      }
      return textResult;
    } else {
      // Call DeepSeek REST API directly from browser
      const endpoint = `https://api.deepseek.com/chat/completions`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey.trim()}`
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `${context}\n\n${userPrompt}` }
          ],
          temperature: 0.3
        })
      });

      if (!response.ok) {
        const errorJson = await response.json().catch(() => ({}));
        const msg = errorJson.error?.message || `DeepSeek API HTTP Error ${response.status}`;
        throw new Error(`DeepSeek API 错误: ${msg}`);
      }

      const data = await response.json();
      const textResult = data.choices?.[0]?.message?.content;
      if (!textResult) {
        throw new Error("DeepSeek API 未返回文本内容");
      }
      return textResult;
    }
  };

  // Handle Send Chat Message
  const handleSendChatMessage = async (promptToSend?: string) => {
    const text = (promptToSend ?? chatInput).trim();
    if (!text) return;

    if (!apiKey.trim()) {
      setAuthError("⚠️ 请先在上方【设置大模型】中输入 API-Key 后再进行大模型对话。");
      handleOpenSettings();
      return;
    }

    setAuthError(null);
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!promptToSend) setChatInput("");
    setIsChatLoading(true);

    try {
      const responseText = await callLLM(text);
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: "ai",
        text: responseText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        modelName: selectedModel === "gemini-3.6-flash" ? "Gemini 3.6 Flash" : "DeepSeek V4 Pro"
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      if (err.message === "MISSING_KEY") {
        setAuthError("⚠️ 必须手工输入 API-Key 才能调用大模型，请点击齿轮进行设置。");
        handleOpenSettings();
      } else {
        // Handle API Call Error gracefully with informative message
        const errMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          sender: "ai",
          text: `❌ **调用失败**: ${err.message || "请求无法完成"}\n\n请检查 API-Key 格式及网络是否能够访问目标大模型服务节点。`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          modelName: selectedModel === "gemini-3.6-flash" ? "Gemini 3.6 Flash" : "DeepSeek V4 Pro"
        };
        setMessages((prev) => [...prev, errMsg]);
      }
    } finally {
      setIsChatLoading(false);
    }
  };

  // Handle AI Diagnosis Action
  const handleRunDiagnosis = async () => {
    if (!apiKey.trim()) {
      setAuthError("⚠️ 启动智能诊断必须输入 API-Key，请点击齿轮按钮进行设置。");
      handleOpenSettings();
      return;
    }

    setAuthError(null);
    setIsDiagnosisLoading(true);
    setDiagnosisResult(null);

    const diagnosisPrompt = `请对当前模型《${model.title}》进行深度的【运筹学诊断分析报告】，包含以下四大要素：
1. **模型松弛 Gap 诊断**: 分析绝对 Gap (|Z_LP* - Z_IP*|) 与相对 Gap，说明连续松弛解离整数顶点的偏异程度。
2. **约束冗余性与松弛 Slack 评测**: 指出是否有潜在冗余约束，并评估割平面 (Cut Generator) 插入可能性。
3. **分枝定界 (Branch & Bound) 建议**: 推荐节点搜索策略 (如 Best-First 或 Depth-First) 及分枝变量选择法则。
4. **模型改写或算法提炼建议**: 提出如何改写为标准 0-1 背包或指派问题模型以加速收敛。`;

    try {
      const report = await callLLM(diagnosisPrompt);
      setDiagnosisResult(report);
    } catch (err: any) {
      if (err.message === "MISSING_KEY") {
        setAuthError("⚠️ 必须输入 API-Key 才能启动诊断！");
        handleOpenSettings();
      } else {
        setDiagnosisResult(`❌ **诊断服务调用异常**: ${err.message}`);
      }
    } finally {
      setIsDiagnosisLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 shadow-sm">
      {/* Top Header Row with Gear Icon */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-4 gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <span>AI 智能模型诊断与结构提炼引擎 (LLM Engine)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            集成大模型自动分析模型 Gap、提炼数学结构并提供交互式运筹学问答助手
          </p>
        </div>

        {/* Model Status & Settings Gear Button */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs">
            <Cpu className="w-4 h-4 text-indigo-600" />
            <span className="font-bold text-slate-700">
              {selectedModel === "gemini-3.6-flash" ? "Gemini 3.6 Flash" : "DeepSeek V4 Pro"}
            </span>
            {apiKey.trim() ? (
              <span className="flex items-center space-x-1 text-emerald-600 font-bold ml-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>API Key 已就绪</span>
              </span>
            ) : (
              <span className="flex items-center space-x-1 text-amber-600 font-bold ml-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>未配置 Key</span>
              </span>
            )}
          </div>

          {/* Gear Settings Button */}
          <button
            onClick={handleOpenSettings}
            className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 transition-all flex items-center space-x-1.5 text-xs font-bold cursor-pointer hover:shadow-sm"
            title="设置大模型及 API Key"
          >
            <Settings className="w-4 h-4 text-indigo-600 animate-spin-slow" />
            <span>设置大模型</span>
          </button>
        </div>
      </div>

      {/* Global Auth Warning Banner */}
      {authError && (
        <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between text-xs text-amber-900 animate-fadeIn">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold">{authError}</span>
          </div>
          <button
            onClick={handleOpenSettings}
            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-bold text-[11px] shrink-0"
          >
            立即配置 API-Key
          </button>
        </div>
      )}

      {/* Main Grid: AI Diagnosis + LLM Dialogue Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: AI Model Diagnosis (5 cols) */}
        <div className="lg:col-span-5 space-y-4 flex flex-col justify-between bg-slate-50 p-5 rounded-xl border border-slate-200">
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-slate-800 font-bold text-xs">
              <BrainCircuit className="w-4 h-4 text-indigo-600" />
              <span>模型自动诊断与运筹解法分析</span>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-slate-600">
                诊断诉求或提示词 (Prompt):
              </label>
              <textarea
                rows={3}
                value={aiDiagnosisPrompt}
                onChange={(e) => setAiDiagnosisPrompt(e.target.value)}
                placeholder="在此自定义诊断偏好..."
                className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <button
              disabled={isDiagnosisLoading}
              onClick={handleRunDiagnosis}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <BrainCircuit className={`w-4 h-4 ${isDiagnosisLoading ? "animate-spin" : ""}`} />
              <span>{isDiagnosisLoading ? "大模型正在推理诊断中..." : "启动 AI 智能模型诊断"}</span>
            </button>

            {/* Diagnostic Report Output Box */}
            {diagnosisResult ? (
              <div className="p-4 bg-white rounded-xl border border-slate-200 text-xs leading-relaxed text-slate-700 space-y-2 shadow-inner max-h-96 overflow-y-auto">
                <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center space-x-1.5 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>运筹诊断报告 ({selectedModel === "gemini-3.6-flash" ? "Gemini 3.6" : "DeepSeek V4"})</span>
                </h4>
                <div className="whitespace-pre-wrap font-sans space-y-1.5 leading-relaxed">
                  {diagnosisResult}
                </div>
              </div>
            ) : (
              <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl bg-white/60 space-y-2 text-slate-400">
                <HelpCircle className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs">点击“启动 AI 智能模型诊断”生成完整的松弛 Gap 与分枝策略推演报告。</p>
              </div>
            )}
          </div>

          <div className="pt-2 text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-200/60">
            <span>部署模式: Static Browser API Direct</span>
            <span className="font-mono text-indigo-600">Client-Side Ready</span>
          </div>
        </div>

        {/* Right Column: Conversational Dialogue Box (7 cols) */}
        <div className="lg:col-span-7 flex flex-col h-[520px] bg-slate-900 rounded-xl border border-slate-800 shadow-xl overflow-hidden">
          {/* Chat Header */}
          <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-indigo-600/20 rounded-lg text-indigo-400 border border-indigo-500/30">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-200 flex items-center space-x-2">
                  <span>大模型回答问题对话框</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                    {selectedModel === "gemini-3.6-flash" ? "Gemini 3.6 Flash" : "DeepSeek V4 Pro"}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">实时运筹学理论与建模优化对话交互</p>
              </div>
            </div>

            <button
              onClick={() => setMessages([])}
              className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors text-xs flex items-center space-x-1"
              title="清空历史对话"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>清空</span>
            </button>
          </div>

          {/* Chat Message List Feed */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start space-x-2.5 ${
                  msg.sender === "user" ? "flex-row-reverse space-x-reverse" : "flex-row"
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white font-bold text-[11px] ${
                    msg.sender === "user"
                      ? "bg-indigo-600"
                      : "bg-slate-800 border border-slate-700 text-indigo-400"
                  }`}
                >
                  {msg.sender === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Bubble Content */}
                <div
                  className={`max-w-[85%] p-3 rounded-xl leading-relaxed text-xs space-y-1 ${
                    msg.sender === "user"
                      ? "bg-indigo-600 text-white rounded-tr-none shadow-sm"
                      : "bg-slate-800 border border-slate-700/80 text-slate-200 rounded-tl-none"
                  }`}
                >
                  <div className="whitespace-pre-wrap font-sans">{msg.text}</div>
                  <div
                    className={`text-[10px] text-right mt-1 ${
                      msg.sender === "user" ? "text-indigo-200" : "text-slate-500"
                    }`}
                  >
                    {msg.timestamp} {msg.modelName && `• ${msg.modelName}`}
                  </div>
                </div>
              </div>
            ))}

            {isChatLoading && (
              <div className="flex items-center space-x-2 text-indigo-400 text-xs font-mono animate-pulse p-2">
                <Bot className="w-4 h-4" />
                <span>大模型推理思考中...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Prompt Recommendation Chips */}
          <div className="px-3 py-2 bg-slate-950/80 border-t border-slate-800/80 flex items-center space-x-2 overflow-x-auto text-[11px] no-scrollbar">
            <span className="text-slate-500 shrink-0 font-bold">快捷提问:</span>
            {[
              "如何优化当前模型的 Branch & Bound 深度优先级？",
              "解释 0-1 隐枚举法的背负约束过滤机制",
              "分析当前模型的松弛 Gap 及割平面生成建议"
            ].map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendChatMessage(q)}
                className="px-2.5 py-1 bg-slate-800 hover:bg-indigo-900/60 text-slate-300 hover:text-indigo-200 border border-slate-700 hover:border-indigo-500 rounded-full shrink-0 transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Chat Input Bar */}
          <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center space-x-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendChatMessage();
                }
              }}
              placeholder={apiKey ? "输入关于运筹模型的疑问 (按 Enter 发送)..." : "请先设置 API-Key 才能开启对话..."}
              className="flex-1 px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 placeholder-slate-500"
            />

            <button
              disabled={isChatLoading || !chatInput.trim()}
              onClick={() => handleSendChatMessage()}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg transition-all shadow-sm cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal: LLM Configuration Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 space-y-6 shadow-2xl relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Settings className="w-5 h-5 text-indigo-600" />
                <span>大模型参数与 API Key 配置 (LLM Settings)</span>
              </h3>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Notification Badge */}
            {settingsSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-bold text-emerald-800 flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{settingsSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-5 text-xs">
              {/* 1. 手工输入 API-Key */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-800 flex items-center justify-between">
                  <span className="flex items-center space-x-1.5">
                    <Key className="w-4 h-4 text-indigo-600" />
                    <span>1. 手工输入 API-Key (Manual API Key Input)</span>
                  </span>
                  <span className="text-[11px] text-indigo-600 font-normal">必须项</span>
                </label>

                <div className="relative flex items-center">
                  <input
                    type={showKeyPassword ? "text" : "password"}
                    value={tempApiKey}
                    onChange={(e) => setTempApiKey(e.target.value)}
                    placeholder={
                      tempModel === "gemini-3.6-flash"
                        ? "输入 Gemini API Key (如 AIzaSy...)"
                        : "输入 DeepSeek API Key (如 sk-...)"
                    }
                    className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKeyPassword(!showKeyPassword)}
                    className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showKeyPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  锁定的 Key 将安全存储于本地浏览器缓存 (localStorage) 中。GitHub 静态部署后可直接发起大模型 Client-Side 请求，不经过任何中间第三方代理。
                </p>
              </div>

              {/* 2. 选择大模型 */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-800 flex items-center space-x-1.5">
                  <Cpu className="w-4 h-4 text-indigo-600" />
                  <span>2. 选择大模型 (Select LLM Model)</span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {/* Option A: Gemini 3.6 Flash */}
                  <div
                    onClick={() => setTempModel("gemini-3.6-flash")}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all space-y-1 ${
                      tempModel === "gemini-3.6-flash"
                        ? "bg-indigo-50/80 border-indigo-600 ring-2 ring-indigo-500/30 text-indigo-950 font-bold"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs">gemini 3 flash</span>
                      {tempModel === "gemini-3.6-flash" && (
                        <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 font-normal">
                      Google DeepMind 多模态超低延迟推理引擎
                    </p>
                  </div>

                  {/* Option B: DeepSeek V4 Pro */}
                  <div
                    onClick={() => setTempModel("deepseek-v4-pro")}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all space-y-1 ${
                      tempModel === "deepseek-v4-pro"
                        ? "bg-indigo-50/80 border-indigo-600 ring-2 ring-indigo-500/30 text-indigo-950 font-bold"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs">deepseek-v4-pro</span>
                      {tempModel === "deepseek-v4-pro" && (
                        <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 font-normal">
                      DeepSeek 深度逻辑推理与运筹学编程大模型
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. 确认大模型 Button */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  取消
                </button>

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>3. 确认大模型设置</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
