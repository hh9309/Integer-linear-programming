import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Initialize Gemini Client
const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("GEMINI_API_KEY not set in environment variables");
  }
  return new GoogleGenAI({
    apiKey: apiKey || "placeholder-key",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// API Route: AI Natural Language Model Generator
app.post("/api/ai/generate-model", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `你是一个运筹学与整数规划专家。请根据以下自然语言描述，构建对应的整数规划 (IP) / 混合整数规划 (MIP) / 0-1 规划模型。

用户描述: "${prompt}"

请输出 JSON 格式，字段要求如下:
- title: 模型简短标题 (如 "0-1背包优化", "生产排产决策")
- description: 模型建模背景与决策逻辑说明
- sense: "max" 或 "min"
- variables: 决策变量数组，每个变量包含:
  - id: 变量标识符 (如 "x1", "x2", "y1")
  - name: 变量中文说明 (如 "产品A生产量")
  - type: "continuous" | "integer" | "binary"
  - lowerBound: 数字，默认 0
  - upperBound: 数字或 null (无上限)
  - objCoef: 目标函数中的系数 (数字)
- constraints: 约束条件数组，每个约束包含:
  - id: 约束标识符 (如 "c1")
  - name: 约束含义说明 (如 "原材料预算限制")
  - terms: 数组，每项为 { varId: string, coef: number }
  - relation: "<=" | ">=" | "="
  - rhs: 右端常数数字 (Right-Hand Side)
- problemType: "IP" | "MIP" | "Binary"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            sense: { type: Type.STRING },
            problemType: { type: Type.STRING },
            variables: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  type: { type: Type.STRING },
                  lowerBound: { type: Type.NUMBER },
                  upperBound: { type: Type.NUMBER },
                  objCoef: { type: Type.NUMBER },
                },
                required: ["id", "name", "type", "lowerBound", "objCoef"],
              },
            },
            constraints: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  relation: { type: Type.STRING },
                  rhs: { type: Type.NUMBER },
                  terms: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        varId: { type: Type.STRING },
                        coef: { type: Type.NUMBER },
                      },
                      required: ["varId", "coef"],
                    },
                  },
                },
                required: ["id", "name", "relation", "rhs", "terms"],
              },
            },
          },
          required: ["title", "sense", "variables", "constraints"],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json({ success: true, model: parsed });
  } catch (error: any) {
    console.error("AI Model Generation Error:", error);
    return res.status(500).json({
      error: error.message || "Failed to generate model with AI",
    });
  }
});

// API Route: AI MIP Diagnosis & Shadow Price Analysis
app.post("/api/ai/diagnose", async (req, res) => {
  try {
    const { model, relaxedSolution, bestInteger, upperBound, lowerBound, mipGap, currentNode } = req.body;

    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `你是一个高级运筹学求解引擎诊断专家。请对以下 MIP 模型及其当前的 LP 松弛与分枝定界求解状态进行深度剖析与诊断。

模型概要:
- 标题: ${model?.title || "自定义MIP模型"}
- 目标: ${model?.sense === "max" ? "最大化" : "最小化"}
- MIP Gap: ${(mipGap * 100).toFixed(2)}% (上界: ${upperBound}, 下界: ${lowerBound})
- 松弛解 (Relaxation Solution): ${JSON.stringify(relaxedSolution || {})}
- 当前最优整数解 (Best Integer): ${bestInteger !== null ? bestInteger : "暂未找到"}
- 当前剖析节点: ${JSON.stringify(currentNode || {})}

请分析并给出 JSON 格式诊断报告:
1. mipGapAnalysis: 关于 MIP Gap 拉大或收敛速度的运筹学机制解释 (Markdown)
2. shadowPriceExplanation: 影子价格 (Shadow Price / Dual Value) 和紧约束 (Binding Constraints) 的经济/管理学含义解释
3. branchingStrategyRecommendation: 分枝变量选择策略建议 (例如 Strong Branching, Most Fractional, Pseudo-Cost) 及原因
4. searchOrderRecommendation: 节点搜索策略 (DFS 深度优先、BFS 广度优先、Best-First 最佳优先) 适用性诊断
5. bottleneckConstraints: 瓶颈约束分析 (哪条约束导致松弛解出现严重小数部分)`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mipGapAnalysis: { type: Type.STRING },
            shadowPriceExplanation: { type: Type.STRING },
            branchingStrategyRecommendation: { type: Type.STRING },
            searchOrderRecommendation: { type: Type.STRING },
            bottleneckConstraints: { type: Type.STRING },
          },
          required: [
            "mipGapAnalysis",
            "shadowPriceExplanation",
            "branchingStrategyRecommendation",
            "searchOrderRecommendation",
            "bottleneckConstraints",
          ],
        },
      },
    });

    const diagnosis = JSON.parse(response.text || "{}");
    return res.json({ success: true, diagnosis });
  } catch (error: any) {
    console.error("AI Diagnosis Error:", error);
    return res.status(500).json({
      error: error.message || "Failed to generate diagnosis with AI",
    });
  }
});

async function startServer() {
  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
