"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type TrainingType = { id: string; name: string; comments: string };

export function TrainingTypeManager() {
  const [client] = useState(() => { try { return getSupabaseBrowserClient(); } catch { return null; } });
  const [session, setSession] = useState<Session | null>(null);
  const [items, setItems] = useState<TrainingType[]>([]);
  const [name, setName] = useState("");
  const [comments, setComments] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(() => Boolean(client));

  useEffect(() => {
    if (!client) return;
    void client.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    if (!client || !session) return;
    void client.from("training_types").select("id,name,comments").order("name").then(({ data, error: queryError }) => {
      setLoading(false);
      if (queryError) setError("Não foi possível carregar os tipos de treino."); else setItems(data ?? []);
    });
  }, [client, session]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) { setError("Informe o nome do tipo de treino."); return; }
    if (!client) return;
    setError("");
    const payload = { name: name.trim(), comments: comments.trim() };
    const result = editing
      ? await client.from("training_types").update(payload).eq("id", editing).select("id,name,comments").single()
      : await client.from("training_types").insert(payload).select("id,name,comments").single();
    if (result.error) { setError("Não foi possível salvar o tipo de treino."); return; }
    setItems((current) => editing ? current.map((item) => item.id === editing ? result.data : item) : [...current, result.data].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
    setName(""); setComments(""); setEditing(null);
  }

  async function remove(id: string) {
    if (!client) return;
    const { error: deleteError } = await client.from("training_types").delete().eq("id", id);
    if (deleteError) setError("Não foi possível excluir o tipo de treino."); else setItems((current) => current.filter((item) => item.id !== id));
  }

  if (!session && !loading) return <main className="auth-shell"><section className="auth-card"><h1>Tipos de treino</h1><p>Entre pela página inicial para gerenciar os tipos de treino.</p><Link href="/">Voltar ao início</Link></section></main>;
  return <main className="directory-shell"><header className="app-header"><div><p className="brand-kicker">CONFIGURAÇÕES</p><h1>Tipos de treino</h1></div><Link className="sign-out-button" href="/">Voltar</Link></header><section className="directory-content training-types-content"><form className="training-type-form" onSubmit={(event) => void save(event)}><label className="form-label" htmlFor="training-type-name">Nome</label><input id="training-type-name" maxLength={120} required value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Técnica"/><label className="form-label" htmlFor="training-type-comments">Comentários <span>(opcional)</span></label><textarea id="training-type-comments" maxLength={1000} rows={3} value={comments} onChange={(event) => setComments(event.target.value)} />{error && <p role="alert" className="form-error">{error}</p>}<div className="form-actions"><button className="save-button" type="submit">{editing ? "Salvar alterações" : "Adicionar tipo"}</button>{editing && <button className="cancel-button" type="button" onClick={() => { setEditing(null); setName(""); setComments(""); }}>Cancelar</button>}</div></form>{loading ? <p role="status" className="empty-state">Carregando tipos de treino…</p> : items.length ? <ul className="athlete-list" aria-label="Tipos de treino">{items.map((item) => <li className="training-type-row" key={item.id}><span className="athlete-copy"><span className="athlete-name">{item.name}</span><span className="athlete-comment">{item.comments || "Nenhum comentário"}</span></span><button className="type-action" onClick={() => { setEditing(item.id); setName(item.name); setComments(item.comments); }} type="button">Editar</button><button className="type-action delete" onClick={() => void remove(item.id)} type="button">Excluir</button></li>)}</ul> : <p className="empty-state">Nenhum tipo de treino cadastrado.</p>}</section></main>;
}
