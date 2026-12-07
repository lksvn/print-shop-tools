// Dados da gráfica usados por 2 ou mais ferramentas. Só a ferramenta Cadastros edita; as outras só leem.
// Um objeto Dados = uma empresa (na fase multi-empresa vira uma linha por empresa_id).
import { formatarData, formatarMoeda, formatarTelefone, somarDiasUteis } from '@pst/ui'
import { carregar, salvar } from '@pst/ui/storage'

export type Endereco = {
  cep: string // só dígitos
  rua: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  uf: string
}

export const TIPOS_CHAVE_PIX = ['cpf', 'cnpj', 'telefone', 'email', 'aleatoria'] as const
export type TipoChavePix = (typeof TIPOS_CHAVE_PIX)[number] | '' // '' = ainda não escolhido (dados antigos)

export type Folha = { nome: string; larguraMm: number; alturaMm: number }
export type Papel = { nome: string; precos: Record<string, number> } // chave = nome da folha; ausente = indisponível
export type Prazo = { nome: string; de: number; ate: number } // dias úteis; 0 = no dia

export type Dados = {
  loja: { nome: string; telefone: string; endereco: Endereco; horario: string }
  pix: { tipo: TipoChavePix; chave: string; recebedor: string } // cidade do Pix = cidade do endereço
  folhas: Folha[]
  papeis: Papel[]
  prazos: Prazo[] // o primeiro é o padrão; produtos prontos escolhem um pelo nome
  producao: {
    sangriaMm: number
    margemMm: number // margem de segurança do texto até o corte
    dpi: number
    fontePt: number
    espacoMm: number // espaço entre artes montadas na mesma folha
    margemMaquinaMm: number // borda da folha em que a máquina não imprime
  }
  modeloOrcamento: string
}

export const CHAVE_DADOS = 'pst:dados:v1'

export const ENDERECO_VAZIO: Endereco = { cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' }

export const DADOS_PADRAO: Dados = {
  loja: { nome: '', telefone: '', endereco: ENDERECO_VAZIO, horario: '' },
  pix: { tipo: '', chave: '', recebedor: '' },
  folhas: [
    { nome: 'A6', larguraMm: 105, alturaMm: 148 },
    { nome: 'A5', larguraMm: 148, alturaMm: 210 },
    { nome: 'A4', larguraMm: 210, alturaMm: 297 },
    { nome: 'A3', larguraMm: 297, alturaMm: 420 },
  ],
  papeis: ['Couchê 240g', 'Sulfite color 90g', 'Sulfite 75g P/B', 'Couchê adesivo 150g', 'Couchê adesivo com recorte'].map(
    (nome) => ({ nome, precos: {} }),
  ),
  // Do especialista (2026-12-07): impressão digital sai no dia; produto de gráfica leva de 3 a 5 dias úteis.
  prazos: [
    { nome: 'Impressão digital', de: 0, ate: 0 },
    { nome: 'Gráfica', de: 3, ate: 5 },
  ],
  // shortcut: espacoMm e margemMaquinaMm são palpites até o especialista responder (aproveitamento, perguntas 2 e 3).
  producao: { sangriaMm: 3, margemMm: 5, dpi: 300, fontePt: 10, espacoMm: 2, margemMaquinaMm: 5 },
  modeloOrcamento: 'Olá, {cliente}! Segue o orçamento:\n\n{itens}\n\nTotal: {total}\nPrazo: {prazo}\n\n{loja}',
}

export function carregarDados(): Dados {
  const salvo = carregar(CHAVE_DADOS, DADOS_PADRAO)
  try {
    return validarDados(salvo)
  } catch {
    return DADOS_PADRAO // shortcut: dado salvo inválido volta ao padrão sem apagar a chave; só sobrescreve quando o usuário salvar
  }
}

export function salvarDados(dados: Dados) {
  salvar(CHAVE_DADOS, validarDados(dados))
}

// --- validação: usada ao carregar e ao importar um .json (fronteira de confiança) ---

function erro(campo: string, esperado: string): never {
  throw new Error(`Arquivo inválido: "${campo}" deveria ser ${esperado}.`)
}
function obj(v: unknown, campo: string): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) erro(campo, 'um objeto')
  return v as Record<string, unknown>
}
function texto(v: unknown, campo: string): string {
  if (typeof v !== 'string') erro(campo, 'um texto')
  return v
}
function numero(v: unknown, campo: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) erro(campo, 'um número maior ou igual a zero')
  return v
}
/** Campo novo: dado salvo antes dele existir não tem o campo, então usa o padrão (sem invalidar o resto). */
function numeroOu(v: unknown, padrao: number, campo: string): number {
  return v === undefined ? padrao : numero(v, campo)
}
function lista(v: unknown, campo: string): unknown[] {
  if (!Array.isArray(v)) erro(campo, 'uma lista')
  return v
}

function endereco(v: unknown): Endereco {
  // Formato antigo (até 2026-11-17): endereço num texto só. Vai inteiro para "rua", sem perder nada.
  if (typeof v === 'string') return { ...ENDERECO_VAZIO, rua: v }
  const e = obj(v, 'loja.endereco')
  const campo = (k: keyof Endereco) => texto(e[k], `loja.endereco.${k}`)
  return {
    cep: campo('cep'),
    rua: campo('rua'),
    numero: campo('numero'),
    complemento: campo('complemento'),
    bairro: campo('bairro'),
    cidade: campo('cidade'),
    uf: campo('uf'),
  }
}

/** "Rua X, 123, sala 2 – Centro, São Paulo/SP" — para mensagens. Partes vazias somem. */
export function formatarEndereco(e: Endereco) {
  const linha1 = [e.rua, e.numero, e.complemento].filter(Boolean).join(', ')
  const cidade = [e.cidade, e.uf].filter(Boolean).join('/')
  return [linha1, [e.bairro, cidade].filter(Boolean).join(', ')].filter(Boolean).join(' – ')
}

function lerPrazos(v: unknown, antigo: unknown): Prazo[] {
  // Até 2026-12-07 havia um prazo só (loja.prazoDiasUteis). Se a loja tinha mudado o antigo padrão (2), ele vira o prazo padrão.
  if (v === undefined) {
    if (antigo === undefined || antigo === 2) return DADOS_PADRAO.prazos
    const n = numero(antigo, 'loja.prazoDiasUteis')
    return [{ ...DADOS_PADRAO.prazos[0], de: n, ate: n }, ...DADOS_PADRAO.prazos.slice(1)]
  }
  const prazos = lista(v, 'prazos').map((p, i) => {
    const o = obj(p, `prazos[${i}]`)
    const de = numero(o.de, `prazos[${i}].de`)
    // "Até" menor que "de" (no meio da digitação) vira igual a "de".
    return { nome: texto(o.nome, `prazos[${i}].nome`), de, ate: Math.max(de, numero(o.ate, `prazos[${i}].ate`)) }
  })
  if (prazos.length === 0) erro('prazos', 'uma lista com pelo menos um prazo')
  return prazos
}

function tipoChave(v: unknown): TipoChavePix {
  if (v === undefined) return '' // formato antigo, sem tipo
  if (v === '' || TIPOS_CHAVE_PIX.includes(v as never)) return v as TipoChavePix
  erro('pix.tipo', `um destes: ${TIPOS_CHAVE_PIX.join(', ')}`)
}

/** Confere o formato e devolve só os campos conhecidos. Lança Error com mensagem em português. */
export function validarDados(entrada: unknown): Dados {
  const d = obj(entrada, 'dados')
  const loja = obj(d.loja, 'loja')
  const pix = obj(d.pix, 'pix')
  const producao = obj(d.producao, 'producao')
  return {
    loja: {
      nome: texto(loja.nome, 'loja.nome'),
      telefone: texto(loja.telefone, 'loja.telefone'),
      endereco: endereco(loja.endereco),
      horario: texto(loja.horario, 'loja.horario'),
    },
    pix: {
      tipo: tipoChave(pix.tipo),
      chave: texto(pix.chave, 'pix.chave'),
      recebedor: texto(pix.recebedor, 'pix.recebedor'),
    },
    folhas: lista(d.folhas, 'folhas').map((f, i) => {
      const o = obj(f, `folhas[${i}]`)
      return {
        nome: texto(o.nome, `folhas[${i}].nome`),
        larguraMm: numero(o.larguraMm, `folhas[${i}].larguraMm`),
        alturaMm: numero(o.alturaMm, `folhas[${i}].alturaMm`),
      }
    }),
    papeis: lista(d.papeis, 'papeis').map((p, i) => {
      const o = obj(p, `papeis[${i}]`)
      const precos = obj(o.precos, `papeis[${i}].precos`)
      return {
        nome: texto(o.nome, `papeis[${i}].nome`),
        precos: Object.fromEntries(
          Object.entries(precos).map(([folha, v]) => [folha, numero(v, `papeis[${i}].precos.${folha}`)]),
        ),
      }
    }),
    prazos: lerPrazos(d.prazos, loja.prazoDiasUteis),
    producao: {
      sangriaMm: numero(producao.sangriaMm, 'producao.sangriaMm'),
      margemMm: numero(producao.margemMm, 'producao.margemMm'),
      dpi: numero(producao.dpi, 'producao.dpi'),
      fontePt: numero(producao.fontePt, 'producao.fontePt'),
      espacoMm: numeroOu(producao.espacoMm, DADOS_PADRAO.producao.espacoMm, 'producao.espacoMm'),
      margemMaquinaMm: numeroOu(producao.margemMaquinaMm, DADOS_PADRAO.producao.margemMaquinaMm, 'producao.margemMaquinaMm'),
    },
    modeloOrcamento: texto(d.modeloOrcamento, 'modeloOrcamento'),
  }
}

/** Renomeia uma folha mantendo os preços dos papéis ligados a ela. */
export function renomearFolha(dados: Dados, antigo: string, novo: string): Dados {
  return {
    ...dados,
    folhas: dados.folhas.map((f) => (f.nome === antigo ? { ...f, nome: novo } : f)),
    papeis: dados.papeis.map((p) => {
      if (!(antigo in p.precos)) return p
      const { [antigo]: preco, ...resto } = p.precos
      return { ...p, precos: { ...resto, [novo]: preco } }
    }),
  }
}

/** Remove uma folha e os preços dela em todos os papéis. */
export function removerFolha(dados: Dados, nome: string): Dados {
  return {
    ...dados,
    folhas: dados.folhas.filter((f) => f.nome !== nome),
    papeis: dados.papeis.map((p) => {
      const { [nome]: _removido, ...resto } = p.precos
      return { ...p, precos: resto }
    }),
  }
}

// --- Campos de mensagem que vêm dos Cadastros ({loja}, {prazo}…), usados por respostas e orçamentos ---

/** Campos que o atendente preenche na hora de enviar (o prazo ele escolhe entre os dos Cadastros). */
export const CAMPOS_NA_HORA = {
  cliente: 'Nome do cliente. Você digita na hora de enviar.',
  prazo: 'Prazo de produção: "hoje", uma data ou "de 3 a 5 dias úteis". Você escolhe na hora entre os prazos dos Cadastros.',
} as const

/** Campos que só existem na mensagem de orçamento: a ferramenta de orçamento monta. */
export const CAMPOS_ORCAMENTO = {
  itens: 'Lista dos itens, com quantidade e preço. Montada pela ferramenta de orçamento.',
  total: 'Total do orçamento.',
} as const

export const CAMPOS_AUTOMATICOS = {
  loja: 'Nome da gráfica.',
  telefone: 'Telefone / WhatsApp da gráfica.',
  endereco: 'Endereço da gráfica, numa linha.',
  horario: 'Horário de atendimento.',
  pix: 'Chave Pix da gráfica.',
  prazo: 'Prazo padrão de produção: "hoje", uma data ou "de 3 a 5 dias úteis".',
  sangria: 'Sangria pedida no arquivo, em mm.',
  margem: 'Distância mínima do texto até o corte, em mm.',
  dpi: 'Resolução mínima das imagens (DPI).',
} as const

/** Prazo pelo nome; nome que não existe mais (ou vazio) usa o padrão, o primeiro da lista. */
export const prazoDe = (dados: Dados, nome?: string) => dados.prazos.find((p) => p.nome === nome) ?? dados.prazos[0]

/** "hoje", uma data ("sexta-feira, 12/12") ou um intervalo ("de 3 a 5 dias úteis"). */
// shortcut: intervalo sai em dias, não em datas, até o especialista dizer qual prefere na mensagem (Cadastros, pergunta 5).
export function textoPrazo(p: Prazo, hoje = new Date()) {
  if (p.ate === 0) return 'hoje'
  if (p.de === p.ate) return formatarData(somarDiasUteis(hoje, p.ate))
  return p.de === 0 ? `até ${p.ate} dias úteis` : `de ${p.de} a ${p.ate} dias úteis`
}

/**
 * Tags para o editor de texto (TextoComCampos): os campos da tela + os dos Cadastros com o valor de agora.
 * O {prazo} dos Cadastros sai da lista quando a tela já o oferece como campo da hora.
 */
export function camposParaTags(dados: Dados, naHora: Record<string, string>) {
  const valores: Record<string, string> = valoresAutomaticos(dados)
  return [
    ...Object.entries(naHora).map(([campo, descricao]) => ({ campo, descricao, naHora: true })),
    ...Object.entries(CAMPOS_AUTOMATICOS)
      .filter(([campo]) => !(campo in naHora))
      .map(([campo, descricao]) => ({ campo, descricao, valor: valores[campo] })),
  ]
}

const meioDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)
const diaUtil = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6

/**
 * Último dia útil para aprovar a arte e ainda entregar em `entrega` com este prazo. Usa o "até" do prazo, o pior caso.
 * Responde "dá para entregar no sábado? até quando preciso aprovar?".
 */
// shortcut: aprovação só em dia útil e sem horário limite; ajustar quando o especialista responder (Cadastros, pergunta 4).
export function aprovarAte(entrega: Date, p: Prazo): Date {
  const limite = meioDia(entrega)
  const d = meioDia(entrega)
  while (!diaUtil(d) || somarDiasUteis(d, p.ate) > limite) d.setDate(d.getDate() - 1)
  return d
}

/** Campos automáticos das mensagens. `prazo` muda por produto; sem ele, vale o prazo padrão. */
// prazoDias não aparece mais na lista de campos (o {prazo} já diz tudo), mas continua preenchido para textos antigos que o usam.
export function valoresAutomaticos(dados: Dados, hoje = new Date(), prazo = dados.prazos[0]): Record<keyof typeof CAMPOS_AUTOMATICOS | 'prazoDias', string> {
  return {
    loja: dados.loja.nome,
    telefone: formatarTelefone(dados.loja.telefone),
    endereco: formatarEndereco(dados.loja.endereco),
    horario: dados.loja.horario,
    pix: dados.pix.chave,
    prazo: textoPrazo(prazo, hoje),
    prazoDias: prazo.de === prazo.ate ? String(prazo.ate) : `${prazo.de} a ${prazo.ate}`,
    sangria: String(dados.producao.sangriaMm),
    margem: String(dados.producao.margemMm),
    dpi: String(dados.producao.dpi),
  }
}

// --- Preços: a mesma conta para todos os orçamentos (rápido e de PDF) ---

export type ItemOrcamento = { papel: string; folha: string; quantidade: number }

/** Preço de um papel numa folha. undefined = papel não existe nessa folha (ou não cadastrado). */
export const precoDe = (dados: Dados, papel: string, folha: string): number | undefined =>
  dados.papeis.find((p) => p.nome === papel)?.precos[folha]

const centavos = (v: number) => Math.round(v * 100) / 100

/** Subtotal de cada item e total. Itens sem preço ficam fora do total e voltam em semPreco. */
export function calcularOrcamento(dados: Dados, itens: ItemOrcamento[]) {
  const linhas = itens.map((item) => {
    const unitario = precoDe(dados, item.papel, item.folha)
    return { ...item, unitario, subtotal: unitario === undefined ? undefined : centavos(unitario * item.quantidade) }
  })
  return {
    linhas,
    total: centavos(linhas.reduce((soma, l) => soma + (l.subtotal ?? 0), 0)),
    semPreco: linhas.filter((l) => l.unitario === undefined),
  }
}

export const reais = (v: number) => `R$ ${formatarMoeda(v)}`

/** Linhas dos itens para a mensagem ao cliente ({itens}). Itens sem preço ou com quantidade 0 ficam de fora. */
export const textoDosItens = (linhas: ReturnType<typeof calcularOrcamento>['linhas']) =>
  linhas
    .filter((l) => l.unitario !== undefined && l.subtotal !== undefined && l.quantidade > 0)
    .map((l) => `• ${l.quantidade} × ${l.folha} ${l.papel} (${reais(l.unitario!)} cada): ${reais(l.subtotal!)}`)
    .join('\n')

export * from './montagem'
export * from './pedidos'
