"use client";

import { useMemo, useState, type FormEvent } from "react";
import { filterAthletesByName, type Athlete } from "@/domain/athlete";

const initialAthletes: Athlete[] = [
  { id: "athlete-1", name: "Mariana Costa", comments: "Treino de recurvo na quarta-feira." },
  { id: "athlete-2", name: "Rafael Nogueira", comments: "" },
  { id: "athlete-3", name: "Beatriz Almeida", comments: "Confirmar presença na próxima etapa." },
  { id: "athlete-4", name: "Lucas Ferreira", comments: "" },
];

function getInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toLocaleUpperCase("pt-BR");
}

export function AthleteDirectory() {
  const [athletes, setAthletes] = useState(initialAthletes);
  const [query, setQuery] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [comments, setComments] = useState("");
  const [formError, setFormError] = useState("");

  const searchResult = useMemo(() => {
    try {
      return { athletes: filterAthletesByName(athletes, query), error: "" };
    } catch {
      return { athletes: [], error: "Expressão regular inválida. Confira a busca e tente novamente." };
    }
  }, [athletes, query]);

  function handleCreateAthlete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName) {
      setFormError("Informe o nome do atleta.");
      return;
    }

    setAthletes((currentAthletes) => [
      { id: crypto.randomUUID(), name: normalizedName, comments: comments.trim() },
      ...currentAthletes,
    ]);
    setQuery("");
    setName("");
    setComments("");
    setFormError("");
    setIsFormOpen(false);
  }

  function closeForm() {
    setIsFormOpen(false);
    setName("");
    setComments("");
    setFormError("");
  }

  return (
    <main className="directory-shell">
      <header className="app-header">
        <div className="header-brand">
          <span className="brand-mark" aria-hidden="true">AL</span>
          <div><p className="brand-kicker">TIRO COM ARCO</p><h1>Minha equipe</h1></div>
        </div>
        <span className="athlete-count" aria-label={`${athletes.length} atletas`}>{athletes.length}</span>
      </header>

      <section className="directory-content" aria-label="Lista de atletas">
        <label className="search-box">
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
          <input
            aria-label="Buscar atletas por nome"
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar atleta"
            type="search"
            value={query}
          />
          {query && <button aria-label="Limpar busca" className="clear-search" onClick={() => setQuery("")} type="button">×</button>}
        </label>
        <p className="search-hint">A busca aceita expressões regulares e ignora maiúsculas e minúsculas.</p>

        {searchResult.error ? (
          <p className="empty-state" role="alert">{searchResult.error}</p>
        ) : searchResult.athletes.length ? (
          <ul className="athlete-list" aria-label="Atletas encontrados">
            {searchResult.athletes.map((athlete) => (
              <li className="athlete-row" key={athlete.id}>
                <span className="avatar" aria-hidden="true">{getInitials(athlete.name)}</span>
                <span className="athlete-copy"><span className="athlete-name">{athlete.name}</span><span className="athlete-comment">{athlete.comments || "Nenhum comentário"}</span></span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state"><span className="empty-target" aria-hidden="true">◎</span><p>Nenhum atleta encontrado.</p><span>Tente outra busca ou cadastre um novo atleta.</span></div>
        )}
      </section>

      <button aria-label="Adicionar atleta" className="floating-button" onClick={() => setIsFormOpen(true)} type="button">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
      </button>

      {isFormOpen && (
        <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}>
          <section aria-labelledby="create-title" aria-modal="true" className="create-dialog" role="dialog">
            <div className="dialog-heading"><div><p className="dialog-kicker">NOVA PESSOA NA EQUIPE</p><h2 id="create-title">Cadastrar atleta</h2></div><button aria-label="Fechar" className="close-button" onClick={closeForm} type="button">×</button></div>
            <form onSubmit={handleCreateAthlete}>
              <label className="form-label" htmlFor="athlete-name">Nome</label>
              <input autoComplete="name" autoFocus id="athlete-name" maxLength={120} onChange={(event) => setName(event.target.value)} placeholder="Nome do atleta" value={name} />
              <label className="form-label" htmlFor="athlete-comments">Comentários <span>(opcional)</span></label>
              <textarea id="athlete-comments" maxLength={1000} onChange={(event) => setComments(event.target.value)} placeholder="Adicione uma observação" rows={4} value={comments} />
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="form-actions"><button className="cancel-button" onClick={closeForm} type="button">Cancelar</button><button className="save-button" type="submit">Salvar atleta</button></div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
