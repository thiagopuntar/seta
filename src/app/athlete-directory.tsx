"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import Link from "next/link";
import { filterAthletesByName, type Athlete } from "@/domain/athlete";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function getInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toLocaleUpperCase("pt-BR");
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Não foi possível conectar ao Supabase. Tente novamente.";
}

export function AthleteDirectory() {
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const [supabase] = useState(() => {
    try {
      return { client: getSupabaseBrowserClient(), configurationError: "" };
    } catch (error) {
      return { client: null, configurationError: getErrorMessage(error) };
    }
  });
  const [session, setSession] = useState<Session | null>(null);
  const [isInitializing, setIsInitializing] = useState(Boolean(supabase.client));
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [comments, setComments] = useState("");
  const [formError, setFormError] = useState("");
  const [pageError, setPageError] = useState("");
  const [authError, setAuthError] = useState(supabase.configurationError);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [isSavingAthlete, setIsSavingAthlete] = useState(false);

  useEffect(() => {
    const client = supabase.client;
    if (!client) return;

    void client.auth.getSession().then(({ data, error }) => {
      if (error) setAuthError(getErrorMessage(error));
      setSession(data.session);
      setIsInitializing(false);
    });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsLoading(Boolean(nextSession));
      setPageError("");
      if (!nextSession) setAthletes([]);
      setAuthError("");
    });
    return () => subscription.unsubscribe();
  }, [supabase.client]);

  useEffect(() => {
    if (!session) return;
    let isCurrent = true;
    void supabase.client?.from("athletes").select("id,name,comments").order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!isCurrent) return;
        if (error) setPageError("Não foi possível carregar seus atletas. Tente atualizar a página.");
        else setAthletes(data ?? []);
        setIsLoading(false);
      });
    return () => { isCurrent = false; };
  }, [session, supabase.client]);

  const searchResult = useMemo(() => {
    try {
      return { athletes: filterAthletesByName(athletes, query), error: "" };
    } catch {
      return { athletes: [], error: "Expressão regular inválida. Confira a busca e tente novamente." };
    }
  }, [athletes, query]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");
    setIsSubmittingAuth(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        setAuthError("Informe um e-mail válido.");
        return;
      }
      const client = supabase.client;
      if (!client) throw new Error("A conexão com o Supabase não está configurada.");
      const result = await client.auth.signInWithPassword({ email: normalizedEmail, password });
      if (result.error) throw result.error;
    } catch (error) {
      const errorCode = error && typeof error === "object" && "code" in error ? error.code : undefined;
      if (errorCode === "email_provider_disabled") {
        setAuthError("O login por e-mail está desativado no Supabase. Peça ao responsável para ativar o provedor Email.");
      } else {
        setAuthError("E-mail ou senha inválidos. Confira os dados e tente novamente.");
      }
    } finally {
      setIsSubmittingAuth(false);
    }
  }

  async function handleSignOut() {
    if (!supabase.client) return;
    const { error } = await supabase.client.auth.signOut();
    if (error) setPageError("Não foi possível sair agora. Tente novamente.");
  }

  async function handleCreateAthlete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName) {
      setFormError("Informe o nome do atleta.");
      return;
    }

    setIsSavingAthlete(true);
    setFormError("");
    if (!supabase.client) return;
    const { data, error } = await supabase.client
      .from("athletes")
      .insert({ name: normalizedName, comments: comments.trim() })
      .select("id,name,comments")
      .single();
    setIsSavingAthlete(false);
    if (error) {
      setFormError("Não foi possível salvar o atleta. Tente novamente.");
      return;
    }
    setAthletes((currentAthletes) => [data, ...currentAthletes]);
    setQuery("");
    setName("");
    setComments("");
    setIsFormOpen(false);
  }

  function closeForm() {
    setIsFormOpen(false);
    setName("");
    setComments("");
    setFormError("");
  }

  if (isInitializing) return <main className="auth-shell"><p role="status">Conectando ao Seta…</p></main>;

  if (!session) {
    return (
      <main className="auth-shell">
        <section className="auth-card" aria-labelledby="auth-title">
          <span className="brand-mark auth-brand" aria-hidden="true">AL</span>
          <p className="brand-kicker auth-kicker">TIRO COM ARCO</p>
          <h1 id="auth-title">Minha equipe</h1>
          <p className="auth-description">Entre com o e-mail usado como identificador e a senha fornecida pelo responsável. Não enviamos e-mails.</p>
          <form className="auth-form" onSubmit={handleAuth}>
            <label className="form-label" htmlFor="auth-email">E-mail</label>
            <input autoComplete="username" id="auth-email" onChange={(event) => setEmail(event.target.value)} placeholder="nome@exemplo.com" required type="email" value={email} />
            <label className="form-label" htmlFor="auth-password">Senha</label>
            <input autoComplete="current-password" id="auth-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
            {authError && <p className="form-error" role="alert">{authError}</p>}
            <button className="auth-submit" disabled={isSubmittingAuth} type="submit">{isSubmittingAuth ? "Aguarde…" : "Entrar"}</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="directory-shell">
      <header className="app-header">
        <div className="header-brand">
          <span className="brand-mark" aria-hidden="true">AL</span>
          <div><p className="brand-kicker">TIRO COM ARCO</p><h1>Minha equipe</h1></div>
        </div>
        <div className="header-actions">
          <span className="athlete-count" aria-label={`${athletes.length} atletas`}>{athletes.length}</span>
          <div className="avatar-menu-wrap"><button aria-expanded={isAvatarMenuOpen} aria-label="Abrir menu da conta" className="account-avatar" onClick={() => setIsAvatarMenuOpen((open) => !open)} type="button">{getInitials(session.user.email ?? "Conta")}</button>{isAvatarMenuOpen && <div className="avatar-menu"><Link href="/training-types" onClick={() => setIsAvatarMenuOpen(false)}>Tipos de treino</Link><button onClick={() => void handleSignOut()} type="button">Sair</button></div>}</div>
        </div>
      </header>

      <section className="directory-content" aria-label="Lista de atletas">
        <label className="search-box">
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
          <input aria-label="Buscar atletas por nome" autoComplete="off" onChange={(event) => setQuery(event.target.value)} placeholder="Buscar atleta" type="search" value={query} />
          {query && <button aria-label="Limpar busca" className="clear-search" onClick={() => setQuery("")} type="button">×</button>}
        </label>
        <p className="search-hint">A busca aceita expressões regulares e ignora maiúsculas e minúsculas.</p>

        {pageError ? <p className="empty-state" role="alert">{pageError}</p> : isLoading ? <p className="empty-state" role="status">Carregando atletas…</p> : searchResult.error ? (
          <p className="empty-state" role="alert">{searchResult.error}</p>
        ) : searchResult.athletes.length ? (
          <ul className="athlete-list" aria-label="Atletas encontrados">
            {searchResult.athletes.map((athlete) => (
              <li key={athlete.id}>
                <Link aria-label={`Abrir detalhes de ${athlete.name}`} className="athlete-row" href={`/athletes/${athlete.id}`}>
                  <span className="avatar" aria-hidden="true">{getInitials(athlete.name)}</span>
                  <span className="athlete-copy"><span className="athlete-name">{athlete.name}</span><span className="athlete-comment">{athlete.comments || "Nenhum comentário"}</span></span>
                  <svg aria-hidden="true" className="athlete-chevron" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6" /></svg>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state"><span className="empty-target" aria-hidden="true">◎</span><p>Nenhum atleta encontrado.</p><span>Cadastre um atleta para começar sua equipe.</span></div>
        )}
      </section>

      <button aria-label="Adicionar atleta" className="floating-button" onClick={() => setIsFormOpen(true)} type="button">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
      </button>

      {isFormOpen && (
        <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}>
          <section aria-labelledby="create-title" aria-modal="true" className="create-dialog" role="dialog">
            <div className="dialog-heading"><div><p className="dialog-kicker">NOVA PESSOA NA EQUIPE</p><h2 id="create-title">Cadastrar atleta</h2></div><button aria-label="Fechar" className="close-button" onClick={closeForm} type="button">×</button></div>
            <form onSubmit={(event) => void handleCreateAthlete(event)}>
              <label className="form-label" htmlFor="athlete-name">Nome</label>
              <input autoComplete="name" autoFocus id="athlete-name" maxLength={120} onChange={(event) => setName(event.target.value)} placeholder="Nome do atleta" value={name} />
              <label className="form-label" htmlFor="athlete-comments">Comentários <span>(opcional)</span></label>
              <textarea id="athlete-comments" maxLength={1000} onChange={(event) => setComments(event.target.value)} placeholder="Adicione uma observação" rows={4} value={comments} />
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="form-actions"><button className="cancel-button" onClick={closeForm} type="button">Cancelar</button><button className="save-button" disabled={isSavingAthlete} type="submit">{isSavingAthlete ? "Salvando…" : "Salvar atleta"}</button></div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
