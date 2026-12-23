import { createFileRoute, Link, Outlet, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { Loading } from "@/components/States";
import { Toaster } from "@/components/ui/sonner";
import { GoogleButton } from "@/components/GoogleButton";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Painel" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminLayout,
});

type State = { status: "loading" } | { status: "out" } | { status: "denied"; user: User } | { status: "admin"; user: User };

function AdminLayout() {
  const [state, setState] = useState<State>({ status: "loading" });
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    const check = async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) return setState({ status: "out" });
      const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      setState(isAdmin ? { status: "admin", user } : { status: "denied", user });
    };
    void check();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void check();
      if (event === "SIGNED_OUT") queryClient.removeQueries({ queryKey: ["admin"] });
    });
    return () => sub.subscription.unsubscribe();
  }, [queryClient]);

  const signOut = async () => {
    queryClient.removeQueries({ queryKey: ["admin"] });
    await supabase.auth.signOut();
    await router.navigate({ to: "/admin" });
  };

  if (state.status === "loading") return <Loading />;
  if (state.status === "out") return <SignIn />;
  if (state.status === "denied")
    return (
      <div className="mx-auto max-w-md space-y-4">
        <h1 className="text-2xl font-bold">Sem acesso</h1>
        <p>A conta {state.user.email} ainda não tem permissão de administrador.</p>
        <button onClick={signOut} className="min-h-12 rounded-xl border-2 border-primary px-4 font-bold text-primary">Sair</button>
      </div>
    );

  return (
    <div className="space-y-4">
      <Toaster richColors position="top-center" />
      <nav className="flex flex-col gap-1 border-b border-border pb-2 sm:flex-row sm:items-center">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
          <Link to="/admin" activeOptions={{ exact: true }} className="flex min-h-12 shrink-0 items-center rounded-lg px-3 font-bold whitespace-nowrap data-[status=active]:bg-secondary">Fornecedores</Link>
          <Link to="/admin/validar" className="flex min-h-12 shrink-0 items-center rounded-lg px-3 font-bold whitespace-nowrap data-[status=active]:bg-secondary">Validar</Link>
          <Link to="/admin/sem-foto" className="flex min-h-12 shrink-0 items-center rounded-lg px-3 font-bold whitespace-nowrap data-[status=active]:bg-secondary">Sem foto</Link>
          <Link to="/admin/importar" className="flex min-h-12 shrink-0 items-center rounded-lg px-3 font-bold whitespace-nowrap data-[status=active]:bg-secondary">Importar</Link>
        </div>
        <div className="flex items-center justify-between gap-2 sm:ml-auto">
          <span className="truncate text-sm text-muted-foreground">{state.user.email}</span>
          <button onClick={signOut} className="min-h-12 shrink-0 rounded-lg px-3 font-bold text-primary">Sair</button>
        </div>
      </nav>
      <Outlet />
    </div>
  );
}

function SignIn() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg("E-mail ou senha incorretos (ou e-mail ainda não confirmado).");
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
      setMsg(error ? "Não foi possível criar a conta." : "Conta criada. Confirme pelo link enviado ao seu e-mail. Ela só terá acesso depois que o papel de administrador for concedido.");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold">{mode === "in" ? "Entrar no painel" : "Criar conta"}</h1>
      <label className="block space-y-1">
        <span className="font-bold">E-mail</span>
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-12 w-full rounded-xl border-2 border-input bg-card px-3" />
      </label>
      <label className="block space-y-1">
        <span className="font-bold">Senha</span>
        <input type="password" required minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-12 w-full rounded-xl border-2 border-input bg-card px-3" />
      </label>
      {msg && <p role="alert" className="font-bold">{msg}</p>}
      <GoogleButton redirectTo="/admin" />
      <p className="text-center text-muted-foreground">ou com e-mail e senha</p>
      <button disabled={busy} className="min-h-[60px] w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-60">
        {busy ? "Aguarde..." : mode === "in" ? "Entrar" : "Criar conta"}
      </button>
      <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }} className="min-h-12 w-full font-bold text-primary">
        {mode === "in" ? "Primeiro acesso? Criar conta" : "Já tenho conta"}
      </button>
    </form>
  );
}
