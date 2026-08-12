import React, { useRef, useEffect } from "react";
import { MIPModel } from "../types/lp";

interface FeasibilityCanvasProps {
  model: MIPModel;
  lpSol: Record<string, number>;
  lpObjVal: number | null;
  isFeasible: boolean;
}

export const FeasibilityCanvas: React.FC<FeasibilityCanvasProps> = ({
  model,
  lpSol,
  lpObjVal,
  isFeasible,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const vars = model.variables;
  const is2D = vars.length >= 2;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !is2D) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Coordinate System Mapping
    const padding = 50;
    const maxX = 12;
    const maxY = 12;

    const toCanvasX = (x: number) => padding + (x / maxX) * (width - 2 * padding);
    const toCanvasY = (y: number) => height - padding - (y / maxY) * (height - 2 * padding);

    // Draw Grid Lines & Integers
    ctx.strokeStyle = "#e2e8f0"; // slate-200
    ctx.lineWidth = 1;

    for (let x = 0; x <= maxX; x++) {
      const cx = toCanvasX(x);
      ctx.beginPath();
      ctx.moveTo(cx, padding);
      ctx.lineTo(cx, height - padding);
      ctx.stroke();

      // Axis label
      ctx.fillStyle = "#64748b"; // slate-500
      ctx.font = "10px sans-serif";
      ctx.fillText(x.toString(), cx - 3, height - padding + 15);
    }

    for (let y = 0; y <= maxY; y++) {
      const cy = toCanvasY(y);
      ctx.beginPath();
      ctx.moveTo(padding, cy);
      ctx.lineTo(width - padding, cy);
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.font = "10px sans-serif";
      ctx.fillText(y.toString(), padding - 20, cy + 3);
    }

    // Draw Axes (X1 & X2)
    ctx.strokeStyle = "#475569"; // slate-600
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.stroke();

    // Axis Titles
    ctx.fillStyle = "#1e293b"; // slate-800
    ctx.font = "12px sans-serif font-semibold";
    ctx.fillText(`${vars[0]?.name || "x1"} (${vars[0]?.id})`, width - padding - 60, height - padding + 35);
    ctx.fillText(`${vars[1]?.name || "x2"} (${vars[1]?.id})`, padding - 35, padding - 15);

    // Draw Integer Lattice Points (整数字段格点)
    for (let ix = 0; ix <= maxX; ix++) {
      for (let iy = 0; iy <= maxY; iy++) {
        const cx = toCanvasX(ix);
        const cy = toCanvasY(iy);
        ctx.fillStyle = "#94a3b8"; // slate-400
        ctx.beginPath();
        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!isFeasible) {
      ctx.fillStyle = "#ef4444";
      ctx.font = "14px sans-serif";
      ctx.fillText("无可行域 (Infeasible)", width / 2 - 60, height / 2);
      return;
    }

    // Draw Constraint Lines
    const colors = ["#4f46e5", "#2563eb", "#059669", "#d97706", "#db2777"];
    model.constraints.forEach((c, idx) => {
      let a1 = 0;
      let a2 = 0;
      c.terms.forEach((t) => {
        if (t.varId === vars[0].id) a1 = t.coef;
        if (t.varId === vars[1].id) a2 = t.coef;
      });

      const color = colors[idx % colors.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;

      ctx.beginPath();
      if (Math.abs(a2) > 1e-5) {
        // Line y = (rhs - a1*x) / a2
        const yAt0 = (c.rhs - a1 * 0) / a2;
        const yAtMax = (c.rhs - a1 * maxX) / a2;
        ctx.moveTo(toCanvasX(0), toCanvasY(yAt0));
        ctx.lineTo(toCanvasX(maxX), toCanvasY(yAtMax));
      } else if (Math.abs(a1) > 1e-5) {
        // Vertical line x = rhs / a1
        const xVal = c.rhs / a1;
        ctx.moveTo(toCanvasX(xVal), toCanvasY(0));
        ctx.lineTo(toCanvasX(xVal), toCanvasY(maxY));
      }
      ctx.stroke();
    });

    // Draw LP Relaxation Solution Vertex Point (松弛最优解)
    const lpX = lpSol[vars[0].id] ?? 0;
    const lpY = lpSol[vars[1].id] ?? 0;

    const cx = toCanvasX(lpX);
    const cy = toCanvasY(lpY);

    // Halo pulse for LP solution
    ctx.fillStyle = "rgba(79, 70, 229, 0.2)";
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#4f46e5"; // indigo-600
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // LP Solution Label
    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 11px monospace";
    ctx.fillText(
      `LP* (${lpX.toFixed(2)}, ${lpY.toFixed(2)}) Z=${lpObjVal?.toFixed(2)}`,
      cx + 10,
      cy - 10
    );

    // Draw integer feasible points in lattice inside LP solution
    const ipX = Math.floor(lpX);
    const ipY = Math.floor(lpY);
    const ipCx = toCanvasX(ipX);
    const ipCy = toCanvasY(ipY);

    ctx.fillStyle = "#059669"; // emerald-600
    ctx.beginPath();
    ctx.arc(ipCx, ipCy, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#047857";
    ctx.font = "bold 10px monospace";
    ctx.fillText(`IP* (${ipX}, ${ipY})`, ipCx + 8, ipCy + 12);
  }, [model, lpSol, lpObjVal, isFeasible, is2D]);

  if (!is2D) {
    return (
      <div className="h-64 bg-slate-50 rounded-xl border border-slate-200 flex flex-col items-center justify-center p-6 text-center text-slate-500">
        <p className="text-sm font-medium">该模型包含 {vars.length} 个变量。2D 几何包络绘图仅支持 2 维连续视角。</p>
        <p className="text-xs text-slate-400 mt-1">您可以使用右侧约束矩阵分析器与单纯形松弛表表单查看高维松弛解。</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 relative overflow-hidden shadow-sm">
      <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
        <span className="font-bold text-slate-800">可行域凸包与极值渲染 (2D Geometric Visualizer)</span>
        <div className="flex items-center space-x-3">
          <span className="flex items-center space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block"></span>
            <span>LP 松弛解</span>
          </span>
          <span className="flex items-center space-x-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
            <span>整数可行格点</span>
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={420}
        height={340}
        className="w-full h-auto bg-slate-50 rounded border border-slate-200 cursor-crosshair"
      />
    </div>
  );
};
