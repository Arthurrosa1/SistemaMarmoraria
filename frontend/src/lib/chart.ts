// Estilo comum dos tooltips do recharts no tema escuro.
export const tooltipStyle = {
  contentStyle: {
    background: "#171922",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 12,
    color: "#f2f1ec",
    fontSize: 13,
  },
  labelStyle: { color: "#9a9ba8", marginBottom: 4 },
  itemStyle: { color: "#f2f1ec" },
  cursor: { fill: "rgba(255,255,255,0.03)" },
} as const;

export const axisTick = { fontSize: 12, fill: "#9a9ba8" } as const;
