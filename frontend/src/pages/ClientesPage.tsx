import { useMemo, useState, type FormEvent } from "react";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";

import { useClientes, useExcluirCliente, useSalvarCliente } from "@/api/hooks";
import { TIPOS_CLIENTE, type Cliente, type ClienteInput, type TipoCliente } from "@/api/types";
import { Badge, TableStatus } from "@/components/Feedback";
import { FormActions, Input, SearchBox, Select } from "@/components/Form";
import { ConfirmDialog, Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { contem, formatDate } from "@/lib/format";

const VAZIO: ClienteInput = { nome: "", tipo: "Pessoa física", telefone: "", email: "", documento: "", endereco: "" };

function ClienteForm({ cliente, onClose }: { cliente?: Cliente; onClose: () => void }) {
  const toast = useToast();
  const salvar = useSalvarCliente();
  const [dados, setDados] = useState<ClienteInput>(cliente ? { ...cliente } : VAZIO);
  const [erro, setErro] = useState("");

  const campo = (nome: keyof ClienteInput) => ({
    value: dados[nome],
    onChange: (e: { target: { value: string } }) => setDados((d) => ({ ...d, [nome]: e.target.value })),
  });

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!dados.nome.trim()) {
      setErro("Informe o nome do cliente.");
      return;
    }
    try {
      const salvo = await salvar.mutateAsync({ id: cliente?.id, dados });
      toast.sucesso(cliente ? "Cliente atualizado." : `Cliente ${salvo.nome} cadastrado.`);
      onClose();
    } catch (err) {
      setErro(err instanceof Error ? err.message : String(err));
    }
  }

  const empresa = dados.tipo === "Empresa";

  return (
    <form onSubmit={enviar}>
      {erro && <span className="form-error">{erro}</span>}
      <Input
        label={empresa ? "Razão social" : "Nome"}
        required
        placeholder={empresa ? "Ex: Construtora Vale Sul" : "Ex: Ricardo Almeida"}
        {...campo("nome")}
      />
      <div className="form-row">
        <Select label="Tipo" value={dados.tipo} onChange={(e) => setDados((d) => ({ ...d, tipo: e.target.value as TipoCliente }))}>
          {TIPOS_CLIENTE.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
        <Input label={empresa ? "CNPJ" : "CPF"} placeholder={empresa ? "00.000.000/0000-00" : "000.000.000-00"} {...campo("documento")} />
      </div>
      <div className="form-row">
        <Input label="Telefone" type="tel" placeholder="(47) 99999-0000" {...campo("telefone")} />
        <Input label="E-mail" type="email" placeholder="contato@exemplo.com" {...campo("email")} />
      </div>
      <Input label="Endereço" placeholder="Rua, número, bairro, cidade" {...campo("endereco")} />
      <FormActions onCancel={onClose} enviando={salvar.isPending} label={cliente ? "Salvar alterações" : "Cadastrar cliente"} />
    </form>
  );
}

export default function ClientesPage() {
  const toast = useToast();
  const { data: clientes = [], isLoading, error, refetch } = useClientes();
  const excluir = useExcluirCliente();

  const [busca, setBusca] = useState("");
  const [editando, setEditando] = useState<Cliente | "novo" | null>(null);
  const [excluindo, setExcluindo] = useState<Cliente | null>(null);

  const filtrados = useMemo(
    () => clientes.filter((c) => contem(busca, c.nome, c.telefone, c.email, c.documento, c.codigo)),
    [clientes, busca],
  );

  function confirmarExclusao() {
    if (!excluindo) return;
    excluir.mutate(excluindo.id, {
      onSuccess: () => {
        toast.sucesso(`${excluindo.nome} foi excluído.`);
        setExcluindo(null);
      },
      onError: (e) => {
        toast.erro(e);
        setExcluindo(null);
      },
    });
  }

  return (
    <>
      <div className="page-toolbar" style={{ marginTop: 0 }}>
        <SearchBox value={busca} onChange={setBusca} placeholder="Buscar por nome, telefone, e-mail ou documento..." />
        <button className="btn-primary" onClick={() => setEditando("novo")}>
          <FaPlus /> Novo cliente
        </button>
      </div>

      <section className="panel">
        <h3>
          Clientes<span className="contador">{filtrados.length}</span>
        </h3>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Tipo</th>
                <th>Contato</th>
                <th className="num">Pedidos</th>
                <th>Último pedido</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              <TableStatus
                colSpan={6}
                carregando={isLoading}
                erro={error}
                onRetry={() => refetch()}
                vazio={!filtrados.length}
                mensagemVazio={clientes.length ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}
              />
              {filtrados.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.nome}</strong>
                    <span className="sub">
                      {c.codigo}
                      {c.documento && ` · ${c.documento}`}
                    </span>
                  </td>
                  <td>
                    <Badge tone={c.tipo === "Empresa" ? "purple" : "gray"}>{c.tipo}</Badge>
                  </td>
                  <td>
                    {c.telefone || "—"}
                    {c.email && <span className="sub">{c.email}</span>}
                  </td>
                  <td className="num">{c.totalPedidos}</td>
                  <td>{formatDate(c.ultimoPedido)}</td>
                  <td>
                    <div className="table-actions">
                      <button className="btn-mini ghost" onClick={() => setEditando(c)} aria-label={`Editar ${c.nome}`}>
                        <FaEdit />
                      </button>
                      <button
                        className="btn-mini ghost"
                        onClick={() => setExcluindo(c)}
                        aria-label={`Excluir ${c.nome}`}
                        disabled={c.totalPedidos > 0}
                        title={c.totalPedidos > 0 ? "Clientes com pedidos não podem ser excluídos" : undefined}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {editando && (
        <Modal title={editando === "novo" ? "Novo cliente" : "Editar cliente"} onClose={() => setEditando(null)}>
          <ClienteForm cliente={editando === "novo" ? undefined : editando} onClose={() => setEditando(null)} />
        </Modal>
      )}

      {excluindo && (
        <ConfirmDialog
          titulo="Excluir cliente"
          mensagem={
            <>
              Excluir <strong>{excluindo.nome}</strong>? Essa ação não pode ser desfeita.
            </>
          }
          confirmarLabel="Excluir"
          perigo
          carregando={excluir.isPending}
          onConfirm={confirmarExclusao}
          onClose={() => setExcluindo(null)}
        />
      )}
    </>
  );
}
