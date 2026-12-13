import { createNode, type PageNode } from "./schema";

/**
 * Templates de seção prontos (pt-BR). Cada chamada retorna um PageNode novo
 * (ids novos), pronto para `insertNode(tree, null, index, template())`.
 */

function node(
  type: PageNode["type"],
  props: Record<string, unknown>,
  desktop: PageNode["style"]["desktop"] = {},
  children?: PageNode[],
): PageNode {
  const n = createNode(type);
  n.props = { ...n.props, ...props };
  n.style.desktop = { ...n.style.desktop, ...desktop };
  if (children) n.children = children;
  return n;
}

function section(
  background: string,
  children: PageNode[],
  extra: PageNode["style"]["desktop"] = {},
): PageNode {
  const inner = node("container", {}, {}, children);
  return node(
    "section",
    {},
    { backgroundColor: background, paddingTop: 72, paddingBottom: 72, ...extra },
    [inner],
  );
}

const centered = { textAlign: "center" as const, marginLeft: "auto", marginRight: "auto" };

export function heroTemplate(): PageNode {
  return section("#eff6ff", [
    node("heading", { text: "Sua empresa com presença profissional na internet", level: 1 }, {
      ...centered, fontSize: 44, maxWidth: 820,
    }),
    node("text", {
      text: "Site rápido, atendimento organizado no WhatsApp e tudo num só lugar. Peça uma proposta sem compromisso.",
    }, { ...centered, maxWidth: 640, fontSize: 19 }),
    node("container", {}, { textAlign: "center" }, [
      node("button", { text: "Pedir proposta", href: "#contato" }),
    ]),
  ]);
}

export function benefitsTemplate(): PageNode {
  const card = (icon: string, title: string, text: string) =>
    node("container", {}, {
      backgroundColor: "#ffffff", borderRadius: 16, padding: 28,
      boxShadow: "0 8px 24px rgba(15,23,42,0.06)", width: "100%",
    }, [
      node("icon", { name: icon, size: 36 }),
      node("heading", { text: title, level: 3 }, { fontSize: 20, marginBottom: 8 }),
      node("text", { text }, { fontSize: 15, marginBottom: 0 }),
    ]);
  const columns = node("columns", { columns: 3, gap: 24 }, {}, [
    card("zap", "Rapidez", "Página leve que abre rápido no celular do seu cliente."),
    card("shield", "Confiança", "Visual profissional que passa credibilidade desde o primeiro clique."),
    card("message-circle", "Atendimento", "Botão direto para o WhatsApp e formulário que vira lead."),
  ]);
  return section("#f8fafc", [
    node("heading", { text: "Por que escolher a gente", level: 2 }, centered),
    node("text", { text: "Tudo o que sua empresa precisa para vender mais online." }, { ...centered, marginBottom: 40 }),
    columns,
  ]);
}

export function testimonialsTemplate(): PageNode {
  const quote = (text: string, author: string) =>
    node("container", {}, {
      backgroundColor: "#ffffff", borderRadius: 16, padding: 28,
      boxShadow: "0 8px 24px rgba(15,23,42,0.06)", width: "100%",
    }, [
      node("icon", { name: "star", size: 24 }),
      node("text", { text: `“${text}”` }, { fontSize: 16 }),
      node("text", { text: author }, { fontSize: 14, fontWeight: 700, color: "#0f172a", marginBottom: 0 }),
    ]);
  return section("#ffffff", [
    node("heading", { text: "Quem contratou, recomenda", level: 2 }, centered),
    node("spacer", { height: 24 }),
    node("columns", { columns: 3, gap: 24 }, {}, [
      quote("O site ficou pronto rápido e já recebo pedidos pelo formulário toda semana.", "Cliente satisfeito"),
      quote("Atendimento nota dez. Mudaram o texto e as fotos no mesmo dia.", "Cliente satisfeito"),
      quote("Profissionalismo do início ao fim. Recomendo de olhos fechados.", "Cliente satisfeito"),
    ]),
  ]);
}

export function pricingTemplate(): PageNode {
  const plan = (name: string, price: string, features: string[], highlight = false) =>
    node("container", {}, {
      backgroundColor: highlight ? "#2563eb" : "#ffffff",
      borderRadius: 20, padding: 32, width: "100%",
      boxShadow: "0 12px 32px rgba(15,23,42,0.10)",
    }, [
      node("heading", { text: name, level: 3 }, {
        fontSize: 18, color: highlight ? "#bfdbfe" : "#2563eb", marginBottom: 8,
      }),
      node("heading", { text: price, level: 3 }, {
        fontSize: 36, color: highlight ? "#ffffff" : "#0f172a", marginBottom: 20,
      }),
      ...features.map((f) =>
        node("text", { text: `✓ ${f}` }, {
          fontSize: 15, marginBottom: 10, color: highlight ? "#eff6ff" : "#334155",
        }),
      ),
      node("spacer", { height: 12 }),
      node("button", { text: "Quero este plano", href: "#contato" }, highlight
        ? { backgroundColor: "#ffffff", color: "#2563eb" }
        : {}),
    ]);
  return section("#f8fafc", [
    node("heading", { text: "Planos para cada momento", level: 2 }, centered),
    node("text", { text: "Sem fidelidade. Cancele quando quiser." }, { ...centered, marginBottom: 40 }),
    node("columns", { columns: 3, gap: 24 }, {}, [
      plan("Essencial", "R$ 147/mês", ["Site institucional", "Formulário de contato", "Suporte por e-mail"]),
      plan("Profissional", "R$ 197/mês", ["Tudo do Essencial", "WhatsApp integrado", "Blog e SEO básico"], true),
      plan("Empresarial", "R$ 497/mês", ["Tudo do Profissional", "Atendimento prioritário", "Páginas ilimitadas"]),
    ]),
  ]);
}

export function faqTemplate(): PageNode {
  const item = (q: string, a: string) =>
    node("container", {}, {
      backgroundColor: "#ffffff", borderRadius: 14, padding: 24, marginBottom: 14,
      borderWidth: 1, borderStyle: "solid", borderColor: "#e2e8f0",
    }, [
      node("heading", { text: q, level: 3 }, { fontSize: 17, marginBottom: 8 }),
      node("text", { text: a }, { fontSize: 15, marginBottom: 0 }),
    ]);
  return section("#ffffff", [
    node("heading", { text: "Perguntas frequentes", level: 2 }, centered),
    node("spacer", { height: 24 }),
    item("Quanto tempo leva para o site ficar pronto?", "Em média de 3 a 7 dias úteis após o envio do conteúdo."),
    item("Preciso ter domínio próprio?", "Não. Publicamos num endereço nosso e, quando quiser, conectamos o seu domínio."),
    item("Posso editar o site depois?", "Sim. Você recebe acesso ao editor e altera textos e imagens quando quiser."),
  ]);
}

export function ctaTemplate(): PageNode {
  return section("#2563eb", [
    node("heading", { text: "Pronto para começar?", level: 2 }, {
      ...centered, color: "#ffffff", fontSize: 36,
    }),
    node("text", { text: "Fale com a nossa equipe e receba uma proposta hoje mesmo." }, {
      ...centered, color: "#dbeafe", marginBottom: 28,
    }),
    node("container", {}, { textAlign: "center" }, [
      node("button", { text: "Chamar no WhatsApp", href: "#contato" }, {
        backgroundColor: "#ffffff", color: "#2563eb",
      }),
    ]),
  ]);
}

export function footerTemplate(): PageNode {
  const col = (title: string, lines: string[]) =>
    node("container", {}, { width: "100%" }, [
      node("heading", { text: title, level: 3 }, { fontSize: 16, color: "#ffffff", marginBottom: 14 }),
      ...lines.map((l) =>
        node("text", { text: l }, { fontSize: 14, color: "#94a3b8", marginBottom: 8 }),
      ),
    ]);
  const s = section("#0f172a", [
    node("columns", { columns: 3, gap: 32 }, {}, [
      col("Sua empresa", ["Soluções digitais para o seu negócio crescer."]),
      col("Contato", ["contato@suaempresa.com.br", "(00) 00000-0000"]),
      col("Horário", ["Segunda a sexta, das 8h às 18h"]),
    ]),
    node("divider", {}, { borderColor: "#1e293b" }),
    node("text", { text: "© Sua empresa. Todos os direitos reservados." }, {
      ...centered, fontSize: 13, color: "#64748b", marginBottom: 0,
    }),
  ], { paddingTop: 56, paddingBottom: 32 });
  return s;
}

export interface SectionTemplate {
  id: string;
  name: string;
  description: string;
  create: () => PageNode;
}

export const TEMPLATES: SectionTemplate[] = [
  { id: "hero", name: "Hero", description: "Título forte, subtítulo e botão", create: heroTemplate },
  { id: "beneficios", name: "Benefícios", description: "Três cartões com ícone", create: benefitsTemplate },
  { id: "depoimentos", name: "Depoimentos", description: "Avaliações de clientes", create: testimonialsTemplate },
  { id: "precos", name: "Preços", description: "Três planos lado a lado", create: pricingTemplate },
  { id: "faq", name: "FAQ", description: "Perguntas frequentes", create: faqTemplate },
  { id: "cta", name: "Chamada (CTA)", description: "Faixa azul com botão", create: ctaTemplate },
  { id: "rodape", name: "Rodapé", description: "Contato, horário e direitos", create: footerTemplate },
];
