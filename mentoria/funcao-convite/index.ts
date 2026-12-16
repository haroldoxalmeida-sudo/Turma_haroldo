// Edge Function "mentoria-convite" (Supabase da Turma)
// Gera, SEM enviar e-mail, o link para o aluno criar a senha:
//   acao "convidar": conta nova -> convite; conta que já existe -> só informa.
//   acao "senha":    aluno da mentoria que esqueceu a senha -> link de nova senha.
// Só administradores da Turma (tabela admins) podem usar. A chave de serviço fica no servidor.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ erro: "Método não permitido." }, 405);
  try {
    const adm = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u, error: ue } = await adm.auth.getUser(jwt);
    if (ue || !u?.user) return json({ erro: "Entre de novo na página." }, 401);
    const { data: ad } = await adm.from("admins").select("user_id").eq("user_id", u.user.id).maybeSingle();
    if (!ad) return json({ erro: "Só o mentor pode fazer isso." }, 403);

    const b = await req.json().catch(() => ({}));
    const acao = b.acao === "senha" ? "senha" : "convidar";
    const email = String(b.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return json({ erro: "E-mail inválido." }, 400);
    const nome = String(b.nome || "").trim().slice(0, 120);
    const whatsapp = String(b.whatsapp || "").replace(/[^\d()+\s-]/g, "").slice(0, 30);

    const { data: ex, error: ee } = await adm.from("alunos").select("user_id,nome,whatsapp").eq("email", email).limit(1).maybeSingle();
    if (ee) throw ee;

    if (acao === "convidar") {
      if (ex) return json({ existe: true, user_id: ex.user_id, nome: ex.nome || "", whatsapp: ex.whatsapp || "" });
      if (!nome) return json({ erro: "Informe o nome do aluno." }, 400);
      const { data, error } = await adm.auth.admin.generateLink({ type: "invite", email, options: { data: { nome, whatsapp } } });
      if (error) return json({ erro: "Não foi possível criar o convite: " + error.message }, 400);
      return json({ existe: false, user_id: data.user.id, nome, whatsapp, token: data.properties.hashed_token, tipo: "invite" });
    }

    // nova senha: só para quem está na mentoria
    if (!ex) return json({ erro: "Não achei conta com esse e-mail." }, 404);
    const { data: m } = await adm.from("mentoria_alunos").select("user_id").eq("user_id", ex.user_id).maybeSingle();
    if (!m) return json({ erro: "Este e-mail não está na mentoria." }, 403);
    const { data, error } = await adm.auth.admin.generateLink({ type: "recovery", email });
    if (error) return json({ erro: "Não foi possível gerar o link: " + error.message }, 400);
    return json({ user_id: ex.user_id, token: data.properties.hashed_token, tipo: "recovery" });
  } catch (e) {
    console.error(e);
    return json({ erro: "Erro no servidor." }, 500);
  }
});
