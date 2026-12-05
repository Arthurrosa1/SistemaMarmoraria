import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { FaCheckCircle, FaExclamationCircle, FaTimes } from "react-icons/fa";

type ToastTipo = "sucesso" | "erro";
interface ToastItem {
  id: number;
  tipo: ToastTipo;
  mensagem: string;
}

interface ToastApi {
  sucesso: (mensagem: string) => void;
  erro: (erro: unknown) => void;
}

const ToastContext = createContext<ToastApi | null>(null);
let proximoId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remover = useCallback((id: number) => setToasts((atuais) => atuais.filter((t) => t.id !== id)), []);

  const mostrar = useCallback(
    (tipo: ToastTipo, mensagem: string) => {
      const id = proximoId++;
      setToasts((atuais) => [...atuais.slice(-3), { id, tipo, mensagem }]);
      setTimeout(() => remover(id), tipo === "erro" ? 6000 : 3500);
    },
    [remover],
  );

  const api = useMemo<ToastApi>(
    () => ({
      sucesso: (m) => mostrar("sucesso", m),
      erro: (e) => mostrar("erro", e instanceof Error ? e.message : String(e)),
    }),
    [mostrar],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tipo}`} role={t.tipo === "erro" ? "alert" : "status"}>
            {t.tipo === "sucesso" ? <FaCheckCircle aria-hidden /> : <FaExclamationCircle aria-hidden />}
            <span>{t.mensagem}</span>
            <button type="button" className="toast-close" onClick={() => remover(t.id)} aria-label="Fechar aviso">
              <FaTimes />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast precisa estar dentro de <ToastProvider>");
  return ctx;
}
