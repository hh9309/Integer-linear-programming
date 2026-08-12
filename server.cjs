var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json({ limit: "5mb" }));
var getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("GEMINI_API_KEY not set in environment variables");
  }
  return new import_genai.GoogleGenAI({
    apiKey: apiKey || "placeholder-key",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
};
app.post("/api/ai/generate-model", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }
    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `\u4F60\u662F\u4E00\u4E2A\u8FD0\u7B79\u5B66\u4E0E\u6574\u6570\u89C4\u5212\u4E13\u5BB6\u3002\u8BF7\u6839\u636E\u4EE5\u4E0B\u81EA\u7136\u8BED\u8A00\u63CF\u8FF0\uFF0C\u6784\u5EFA\u5BF9\u5E94\u7684\u6574\u6570\u89C4\u5212 (IP) / \u6DF7\u5408\u6574\u6570\u89C4\u5212 (MIP) / 0-1 \u89C4\u5212\u6A21\u578B\u3002

\u7528\u6237\u63CF\u8FF0: "${prompt}"

\u8BF7\u8F93\u51FA JSON \u683C\u5F0F\uFF0C\u5B57\u6BB5\u8981\u6C42\u5982\u4E0B:
- title: \u6A21\u578B\u7B80\u77ED\u6807\u9898 (\u5982 "0-1\u80CC\u5305\u4F18\u5316", "\u751F\u4EA7\u6392\u4EA7\u51B3\u7B56")
- description: \u6A21\u578B\u5EFA\u6A21\u80CC\u666F\u4E0E\u51B3\u7B56\u903B\u8F91\u8BF4\u660E
- sense: "max" \u6216 "min"
- variables: \u51B3\u7B56\u53D8\u91CF\u6570\u7EC4\uFF0C\u6BCF\u4E2A\u53D8\u91CF\u5305\u542B:
  - id: \u53D8\u91CF\u6807\u8BC6\u7B26 (\u5982 "x1", "x2", "y1")
  - name: \u53D8\u91CF\u4E2D\u6587\u8BF4\u660E (\u5982 "\u4EA7\u54C1A\u751F\u4EA7\u91CF")
  - type: "continuous" | "integer" | "binary"
  - lowerBound: \u6570\u5B57\uFF0C\u9ED8\u8BA4 0
  - upperBound: \u6570\u5B57\u6216 null (\u65E0\u4E0A\u9650)
  - objCoef: \u76EE\u6807\u51FD\u6570\u4E2D\u7684\u7CFB\u6570 (\u6570\u5B57)
- constraints: \u7EA6\u675F\u6761\u4EF6\u6570\u7EC4\uFF0C\u6BCF\u4E2A\u7EA6\u675F\u5305\u542B:
  - id: \u7EA6\u675F\u6807\u8BC6\u7B26 (\u5982 "c1")
  - name: \u7EA6\u675F\u542B\u4E49\u8BF4\u660E (\u5982 "\u539F\u6750\u6599\u9884\u7B97\u9650\u5236")
  - terms: \u6570\u7EC4\uFF0C\u6BCF\u9879\u4E3A { varId: string, coef: number }
  - relation: "<=" | ">=" | "="
  - rhs: \u53F3\u7AEF\u5E38\u6570\u6570\u5B57 (Right-Hand Side)
- problemType: "IP" | "MIP" | "Binary"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: import_genai.Type.OBJECT,
          properties: {
            title: { type: import_genai.Type.STRING },
            description: { type: import_genai.Type.STRING },
            sense: { type: import_genai.Type.STRING },
            problemType: { type: import_genai.Type.STRING },
            variables: {
              type: import_genai.Type.ARRAY,
              items: {
                type: import_genai.Type.OBJECT,
                properties: {
                  id: { type: import_genai.Type.STRING },
                  name: { type: import_genai.Type.STRING },
                  type: { type: import_genai.Type.STRING },
                  lowerBound: { type: import_genai.Type.NUMBER },
                  upperBound: { type: import_genai.Type.NUMBER },
                  objCoef: { type: import_genai.Type.NUMBER }
                },
                required: ["id", "name", "type", "lowerBound", "objCoef"]
              }
            },
            constraints: {
              type: import_genai.Type.ARRAY,
              items: {
                type: import_genai.Type.OBJECT,
                properties: {
                  id: { type: import_genai.Type.STRING },
                  name: { type: import_genai.Type.STRING },
                  relation: { type: import_genai.Type.STRING },
                  rhs: { type: import_genai.Type.NUMBER },
                  terms: {
                    type: import_genai.Type.ARRAY,
                    items: {
                      type: import_genai.Type.OBJECT,
                      properties: {
                        varId: { type: import_genai.Type.STRING },
                        coef: { type: import_genai.Type.NUMBER }
                      },
                      required: ["varId", "coef"]
                    }
                  }
                },
                required: ["id", "name", "relation", "rhs", "terms"]
              }
            }
          },
          required: ["title", "sense", "variables", "constraints"]
        }
      }
    });
    const parsed = JSON.parse(response.text || "{}");
    return res.json({ success: true, model: parsed });
  } catch (error) {
    console.error("AI Model Generation Error:", error);
    return res.status(500).json({
      error: error.message || "Failed to generate model with AI"
    });
  }
});
app.post("/api/ai/diagnose", async (req, res) => {
  try {
    const { model, relaxedSolution, bestInteger, upperBound, lowerBound, mipGap, currentNode } = req.body;
    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: `\u4F60\u662F\u4E00\u4E2A\u9AD8\u7EA7\u8FD0\u7B79\u5B66\u6C42\u89E3\u5F15\u64CE\u8BCA\u65AD\u4E13\u5BB6\u3002\u8BF7\u5BF9\u4EE5\u4E0B MIP \u6A21\u578B\u53CA\u5176\u5F53\u524D\u7684 LP \u677E\u5F1B\u4E0E\u5206\u679D\u5B9A\u754C\u6C42\u89E3\u72B6\u6001\u8FDB\u884C\u6DF1\u5EA6\u5256\u6790\u4E0E\u8BCA\u65AD\u3002

\u6A21\u578B\u6982\u8981:
- \u6807\u9898: ${model?.title || "\u81EA\u5B9A\u4E49MIP\u6A21\u578B"}
- \u76EE\u6807: ${model?.sense === "max" ? "\u6700\u5927\u5316" : "\u6700\u5C0F\u5316"}
- MIP Gap: ${(mipGap * 100).toFixed(2)}% (\u4E0A\u754C: ${upperBound}, \u4E0B\u754C: ${lowerBound})
- \u677E\u5F1B\u89E3 (Relaxation Solution): ${JSON.stringify(relaxedSolution || {})}
- \u5F53\u524D\u6700\u4F18\u6574\u6570\u89E3 (Best Integer): ${bestInteger !== null ? bestInteger : "\u6682\u672A\u627E\u5230"}
- \u5F53\u524D\u5256\u6790\u8282\u70B9: ${JSON.stringify(currentNode || {})}

\u8BF7\u5206\u6790\u5E76\u7ED9\u51FA JSON \u683C\u5F0F\u8BCA\u65AD\u62A5\u544A:
1. mipGapAnalysis: \u5173\u4E8E MIP Gap \u62C9\u5927\u6216\u6536\u655B\u901F\u5EA6\u7684\u8FD0\u7B79\u5B66\u673A\u5236\u89E3\u91CA (Markdown)
2. shadowPriceExplanation: \u5F71\u5B50\u4EF7\u683C (Shadow Price / Dual Value) \u548C\u7D27\u7EA6\u675F (Binding Constraints) \u7684\u7ECF\u6D4E/\u7BA1\u7406\u5B66\u542B\u4E49\u89E3\u91CA
3. branchingStrategyRecommendation: \u5206\u679D\u53D8\u91CF\u9009\u62E9\u7B56\u7565\u5EFA\u8BAE (\u4F8B\u5982 Strong Branching, Most Fractional, Pseudo-Cost) \u53CA\u539F\u56E0
4. searchOrderRecommendation: \u8282\u70B9\u641C\u7D22\u7B56\u7565 (DFS \u6DF1\u5EA6\u4F18\u5148\u3001BFS \u5E7F\u5EA6\u4F18\u5148\u3001Best-First \u6700\u4F73\u4F18\u5148) \u9002\u7528\u6027\u8BCA\u65AD
5. bottleneckConstraints: \u74F6\u9888\u7EA6\u675F\u5206\u6790 (\u54EA\u6761\u7EA6\u675F\u5BFC\u81F4\u677E\u5F1B\u89E3\u51FA\u73B0\u4E25\u91CD\u5C0F\u6570\u90E8\u5206)`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: import_genai.Type.OBJECT,
          properties: {
            mipGapAnalysis: { type: import_genai.Type.STRING },
            shadowPriceExplanation: { type: import_genai.Type.STRING },
            branchingStrategyRecommendation: { type: import_genai.Type.STRING },
            searchOrderRecommendation: { type: import_genai.Type.STRING },
            bottleneckConstraints: { type: import_genai.Type.STRING }
          },
          required: [
            "mipGapAnalysis",
            "shadowPriceExplanation",
            "branchingStrategyRecommendation",
            "searchOrderRecommendation",
            "bottleneckConstraints"
          ]
        }
      }
    });
    const diagnosis = JSON.parse(response.text || "{}");
    return res.json({ success: true, diagnosis });
  } catch (error) {
    console.error("AI Diagnosis Error:", error);
    return res.status(500).json({
      error: error.message || "Failed to generate diagnosis with AI"
    });
  }
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
