import { useEffect, useId, useRef, type ReactNode } from "react";
import { FaTimes } from "react-icons/fa";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  largura?: "sm" | "md" | "lg";
}

export function Modal({ title, onClose, children, largura = "md" }: ModalProps) {
  const tituloId = useId();
  const caixaRef = useRef<HTMLDivElement>(null);
  // onClose costuma ser uma arrow function nova a cada render; guardamos em ref
  // para o efeito abaixo rodar só na montagem (senão o foco pularia a cada tecla).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const anteriorFocado = document.activeElement as HTMLElement | null;
    // foca o primeiro campo do formulário (ou a própria caixa)
    const primeiro = caixaRef.current?.querySelector<HTMLElement>("input, select, textarea, button:not(.modal-close)");
    (primeiro ?? caixaRef.current)?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCloseRef.current();
    }
    document.addEventListener("keydown", onKey);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflowAnterior;
      anteriorFocado?.focus();
    };
  }, []);

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div
        ref={caixaRef}
        className={`modal-box modal-${largura}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3 id={tituloId}>{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            <FaTimes />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

interface ConfirmProps {
  titulo: string;
  mensagem: ReactNode;
  confirmarLabel?: string;
  perigo?: boolean;
  carregando?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  titulo,
  mensagem,
  confirmarLabel = "Confirmar",
  perigo,
  carregando,
  onConfirm,
  onClose,
}: ConfirmProps) {
  return (
    <Modal title={titulo} onClose={onClose} largura="sm">
      <p className="confirm-text">{mensagem}</p>
      <div className="modal-actions">
        <button type="button" className="btn-secondary" onClick={onClose}>
          Cancelar
        </button>
        <button
          type="button"
          className={perigo ? "btn-danger" : "btn-primary"}
          onClick={onConfirm}
          disabled={carregando}
        >
          {carregando ? "Aguarde..." : confirmarLabel}
        </button>
      </div>
    </Modal>
  );
}
