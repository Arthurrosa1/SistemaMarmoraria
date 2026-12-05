import type { ReactNode } from "react";
import "./StatCard.css";

import type { Tone } from "@/lib/status";

interface StatCardProps {
  title: string;
  value: ReactNode;
  subtitle?: ReactNode;
  /** true = verde, false = vermelho, undefined = neutro */
  trend?: boolean;
  icon?: ReactNode;
  tone?: Tone;
  carregando?: boolean;
}

export function StatCard({ title, value, subtitle, trend, icon, tone = "blue", carregando }: StatCardProps) {
  const trendClass = trend === undefined ? "neutral" : trend ? "up" : "down";
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-card-top">
        {icon && <span className="stat-card-icon">{icon}</span>}
        <span className="stat-card-title">{title}</span>
      </div>
      {carregando ? (
        <span className="skeleton skeleton-stat" />
      ) : (
        <>
          <div className="stat-card-value" title={typeof value === "string" ? value : undefined}>
            {value}
          </div>
          {subtitle && <span className={`stat-card-sub ${trendClass}`}>{subtitle}</span>}
        </>
      )}
    </div>
  );
}
