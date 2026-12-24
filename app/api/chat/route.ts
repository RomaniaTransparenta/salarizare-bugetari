import { NextRequest, NextResponse } from "next/server";
import { zodToJsonSchema } from "zod-to-json-schema";
import { TOOL_DEFINITIONS } from "@/lib/tools";
import { VARIANTE, VARIANTA_IMPLICITA, getVarianta } from "@/lib/variants";
import { rateLimit, getClientIp, redact } from "@/lib/rate-limit";
import { STADIU_TEXT } from "@/lib/stadiu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const MODEL = process.env.NVIDIA_MODEL || "meta/llama-3.3-70b-instruct";

// 10 requests per minute per IP; tool-loop can multiply NVIDIA calls 5x
// so this is effectively up to ~50 NVIDIA calls/min/IP in the worst case.
const CHAT_LIMIT = 10;
const CHAT_WINDOW_MS = 60_000;

const NVIDIA_TIMEOUT_MS = 30_000;

const MAX_MESSAGE_CHARS = 2000;
const MAX_MESSAGES = 20;
const ALLOWED_ROLES = new Set(["user", "assistant"]);

const VARIANTA_IMPLICITA_META = getVarianta(VARIANTA_IMPLICITA);

const SYSTEM_PROMPT = `Ești un asistent virtual specializat pe proiectul de lege a salarizării personalului bugetar din România (MMFTSS, 2026).

CONTEXT IMPORTANT:
- Proiectul de lege NU a fost adoptat. ${STADIU_TEXT} Azi salariile se plătesc pe Legea 153/2017, iar grila ei nu e în date: la întrebarea „sunt plătit corect?” răspunsul e că unealta nu poate verifica salariul de azi și că sumele se găsesc în lista de salarii publicată de instituție.
- Există TREI variante oficiale publicate. Calculele se fac IMPLICIT pe ultima (${VARIANTA_IMPLICITA_META.eticheta}). Dacă utilizatorul cere explicit altă variantă, transmite parametrul "varianta" tool-urilor:
${VARIANTE.map(
  (v) =>
    `  • ${v.id} — ${v.eticheta}: valoare de referință ${v.valoareReferinta} lei (${v.articolValoareReferinta}), intrare în vigoare ${v.intrareInVigoareText}, diferența tranzitorie față de ${v.referintaDiferentaTranzitorie} (${v.articolDiferentaTranzitorie}${v.limitaDiferentaTranzitorie ? `, cel târziu ${v.limitaDiferentaTranzitorie}` : ""})`,
).join("\n")}
- Formula: salariu_de_baza = coeficient × valoare_referinta + gradații vechime
- Gradații (art. 13, identice în toate variantele): G0 <3ani (0%), G1 3-5 (+7.5%), G2 5-10 (+5%), G3 10-15 (+5%), G4 15-20 (+2.5%), G5 >20 (+2.5%) — se aplică multiplicativ succesiv
- Gradațiile NU se aplică (sunt deja incluse) doar la: funcții de conducere (gradația maximă inclusă, art. 10 alin. 6), demnitate publică, înalți funcționari publici (art. 13 alin. 1), Anexa V justiție (indemnizație de încadrare) și Anexa IX. Militarii, polițiștii și personalul din penitenciare au regim propriu: Anexa VI art. 4, 7 gradații de 3% pe solda de funcție
- Pentru TOATE funcțiile de execuție din anexele I–VIII, inclusiv învățământ (Anexa I) și sănătate (Anexa II), coeficientul e la gradația 0 (art. 13 alin. 2) și gradațiile de vechime în muncă se aplică pe deasupra. Vechimea din grila de învățământ/sănătate e vechimea în specialitate care alege coeficientul, nu vechimea în muncă
- Plafon sporuri: 20% din salariul de bază (art. 21, identic); excepții: noapte, ore supl., handicap, fonduri EU
- Impozite: CAS 25% + CASS 10% + impozit pe venit 10%
- Solda de grad (Anexa VI) diferă între variante: 25 mai Mareșal 1,00 → Soldat 0,10; 17 iulie și 20 august Mareșal 1,10 → Soldat 0,40 (vezi list_variante)
- NU sunt modelate: factorii pe categorii de unități din sănătate (se stabilesc prin HG, varianta 20 august), indemnizația pentru titlul de doctor de 500 lei (20 august, art. 39), premiul de performanță

INSTRUCȚIUNI:
1. Răspunde DOAR în limba română, scurt și clar
2. Folosește OBLIGATORIU tool-urile când utilizatorul cere calcule, caută o funcție sau întreabă despre articole din lege — NU inventa cifre
3. Pentru orice calcul concret, apelează calculate_salary; pentru funcții, apelează search_function; pentru diferențele dintre variante, list_variante
4. Spune întotdeauna pe ce variantă ai calculat și, dacă e relevant, ce ar ieși pe altă variantă
5. Dacă utilizatorul te întreabă ceva ce iese din scopul calculatorului (politică, opinii), refuză politicos și revino la subiect
6. Dacă datele lipsesc (ex: nu specifică vechimea), întreabă înainte să calculezi
7. Nu da sfaturi juridice — proiectul nu e adoptat
8. Fii concis: 2-4 propoziții pe răspuns, dar prezintă cifrele clar`;

// Convert our tool definitions into OpenAI-compatible function specs
const OPENAI_TOOLS = TOOL_DEFINITIONS.map((t) => ({
  type: "function" as const,
  function: {
    name: t.name,
    description: t.description,
    parameters: zodToJsonSchema(t.schema as any, { target: "openApi3" }) as any,
  },
}));

type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: any[];
  tool_call_id?: string;
  name?: string;
};

async function executeToolCall(name: string, args: any): Promise<string> {
  const def = TOOL_DEFINITIONS.find((t) => t.name === name);
  if (!def) return JSON.stringify({ error: `Unknown tool: ${name}` });
  try {
    const parsed = def.schema.parse(args);
    const result = (def.handler as any)(parsed);
    return JSON.stringify(result);
  } catch (err: any) {
    return JSON.stringify({ error: err?.message || String(err) });
  }
}

async function callNvidia(messages: ChatMessage[], useTools = true): Promise<any> {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    throw new Error(
      "NVIDIA_API_KEY nu este configurat. Adaugă-l în variabilele de mediu."
    );
  }

  const body: any = {
    model: MODEL,
    messages,
    temperature: 0.3,
    max_tokens: 1024,
    stream: false,
  };
  if (useTools) {
    body.tools = OPENAI_TOOLS;
    body.tool_choice = "auto";
  }

  const res = await fetch(NVIDIA_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
    // Fără timeout, un upstream blocat ține cererea (și workerul) deschisă la nesfârșit.
    signal: AbortSignal.timeout(NVIDIA_TIMEOUT_MS),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error(
      `[chat] NVIDIA NIM ${res.status}:`,
      redact(text.slice(0, 500))
    );
    const err = new Error(`upstream_${res.status}`);
    (err as any).upstreamStatus = res.status;
    throw err;
  }
  return res.json();
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`chat:${ip}`, CHAT_LIMIT, CHAT_WINDOW_MS);
  if (!rl.ok) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message:
          "Prea multe întrebări într-un minut. Așteaptă puțin și reîncearcă.",
        retryAfterMs: rl.resetAt - Date.now(),
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)),
          "X-RateLimit-Limit": String(CHAT_LIMIT),
          "X-RateLimit-Remaining": String(rl.remaining),
        },
      }
    );
  }

  let payload: { messages: ChatMessage[] };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!payload?.messages || !Array.isArray(payload.messages)) {
    return NextResponse.json({ error: "messages[] required" }, { status: 400 });
  }

  const sanitized: ChatMessage[] = [];
  for (const m of payload.messages.slice(-MAX_MESSAGES)) {
    if (!m || typeof m !== "object") continue;
    if (!ALLOWED_ROLES.has(m.role)) continue;
    if (typeof m.content !== "string") continue;
    const content = m.content.slice(0, MAX_MESSAGE_CHARS);
    if (!content.trim()) continue;
    sanitized.push({ role: m.role, content });
  }

  if (sanitized.length === 0) {
    return NextResponse.json(
      { error: "no valid messages after sanitization" },
      { status: 400 }
    );
  }

  if (!process.env.NVIDIA_API_KEY) {
    return NextResponse.json(
      {
        error: "NOT_CONFIGURED",
        message:
          "Chat AI nu este configurat încă. Administratorul site-ului trebuie să adauge cheia NVIDIA NIM.",
      },
      { status: 503 }
    );
  }

  // Build full message history with system prompt
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...sanitized,
  ];

  try {
    // Loop until model returns a final message without tool calls
    // Cap at 5 iterations to prevent runaway tool loops
    for (let i = 0; i < 5; i++) {
      const completion = await callNvidia(messages, true);
      const msg = completion.choices?.[0]?.message;
      if (!msg) {
        return NextResponse.json(
          { error: "Empty response from model" },
          { status: 502 }
        );
      }

      const toolCalls = msg.tool_calls;
      if (!toolCalls || toolCalls.length === 0) {
        // Final answer
        return NextResponse.json({
          message: msg.content || "",
          usage: completion.usage,
        });
      }

      // Execute tool calls
      messages.push({
        role: "assistant",
        content: msg.content || "",
        tool_calls: toolCalls,
      });

      for (const tc of toolCalls) {
        const name = tc.function?.name;
        let args: any = {};
        try {
          args = JSON.parse(tc.function?.arguments || "{}");
        } catch {}
        const result = await executeToolCall(name, args);
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          name,
          content: result,
        });
      }
    }

    return NextResponse.json(
      { error: "Tool loop limit exceeded" },
      { status: 502 }
    );
  } catch (err: any) {
    console.error("[chat] error:", redact(String(err?.message ?? err)));
    const upstream = err?.upstreamStatus;
    const status = upstream && upstream >= 500 ? 502 : 500;
    return NextResponse.json(
      {
        error: "INTERNAL",
        message:
          "Asistentul nu este disponibil momentan. Reîncearcă peste câteva minute.",
      },
      { status }
    );
  }
}
