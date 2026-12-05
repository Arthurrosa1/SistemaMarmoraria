import type { ReactNode } from "react";
import { FaExclamationTriangle, FaInbox } from "react-icons/fa";

import type { Tone } from "@/lib/status";

export function Spinner({ size = 28 }: { size?: number }) {
  return <span className="spinner" style={{ width: size, height: size }} role="status" aria-label="Carregando" />;
}

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function EmptyState({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <FaInbox aria-hidden />
      <strong>{titulo}</strong>
      {children && <span>{children}</span>}
    </div>
  );
}

export function ErrorState({ erro, onRetry }: { erro: unknown; onRetry?: () => void }) {
  return (
    <div className="empty-state erro">
      <FaExclamationTriangle aria-hidden />
      <strong>Não foi possível carregar os dados</strong>
      <span>{erro instanceof Error ? erro.message : "Erro inesperado."}</span>
      {onRetry && (
        <button type="button" className="btn-secondary" onClick={onRetry}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}

/** Linhas de "carregando / erro / vazio" dentro de um <tbody>. */
export function TableStatus({
  colSpan,
  carregando,
  erro,
  vazio,
  mensagemVazio,
  onRetry,
}: {
  colSpan: number;
  carregando: boolean;
  erro: unknown;
  vazio: boolean;
  mensagemVazio: string;
  onRetry?: () => void;
}) {
  if (carregando) {
    return (
      <>
        {Array.from({ length: 4 }, (_, i) => (
          <tr key={i} className="skeleton-row">
            <td colSpan={colSpan}>
              <span className="skeleton" />
            </td>
          </tr>
        ))}
      </>
    );
  }
  if (erro) {
    return (
      <tr>
        <td colSpan={colSpan}>
          <ErrorState erro={erro} onRetry={onRetry} />
        </td>
      </tr>
    );
  }
  if (vazio) {
    return (
      <tr>
        <td colSpan={colSpan}>
          <EmptyState titulo={mensagemVazio} />
        </td>
      </tr>
    );
  }
  return null;
}
