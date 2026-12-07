// Prazos com nome ("Impressão digital", "Gráfica"…): o primeiro é o padrão; os produtos prontos guardam o nome do seu.
import type { Dados, Prazo } from '@pst/dados'
import { Button, Input } from '@pst/ui'
import type { Editar } from './App'

const dias = (v: string) => Math.max(0, Math.floor(Number(v) || 0))

export function Prazos({ dados, editar, avisar }: { dados: Dados; editar: Editar; avisar: (msg: string) => void }) {
  const mudar = (i: number, m: Partial<Prazo>) => editar((d) => ({ ...d, prazos: d.prazos.map((p, j) => (j === i ? { ...p, ...m } : p)) }))

  // Nome só muda ao sair do campo: vazio ou repetido no meio da digitação desligaria os produtos que usam o prazo.
  function renomear(campo: HTMLInputElement, i: number) {
    const novo = campo.value.trim()
    const antigo = dados.prazos[i].nome
    if (novo === antigo) return
    if (!novo || dados.prazos.some((p) => p.nome === novo)) {
      campo.value = antigo
      avisar(novo ? `Já existe o prazo "${novo}".` : 'O nome do prazo não pode ficar vazio.')
      return
    }
    mudar(i, { nome: novo })
  }

  function adicionar() {
    let n = dados.prazos.length + 1
    while (dados.prazos.some((p) => p.nome === `Prazo ${n}`)) n++
    editar((d) => ({ ...d, prazos: [...d.prazos, { nome: `Prazo ${n}`, de: 1, ate: 1 }] }))
  }

  return (
    <div className="grid gap-3">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-texto-3">
            <th className="pb-1 font-medium">Nome</th>
            <th className="pb-1 font-medium">De (dias)</th>
            <th className="pb-1 font-medium">Até (dias)</th>
            <th>
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {dados.prazos.map((p, i) => (
            // A chave é o nome: ao renomear ou remover, os campos não ficam com o valor de outra linha.
            <tr key={p.nome}>
              <td className="py-1 pr-2">
                <Input aria-label={`Nome do prazo ${i + 1}`} defaultValue={p.nome} onBlur={(e) => renomear(e.currentTarget, i)} />
              </td>
              <td className="py-1 pr-2">
                <Input aria-label={`${p.nome}: de quantos dias úteis`} type="number" min={0} className="w-20" value={p.de} onChange={(e) => mudar(i, { de: dias(e.target.value) })} />
              </td>
              <td className="py-1 pr-2">
                <Input aria-label={`${p.nome}: até quantos dias úteis`} type="number" min={0} className="w-20" value={p.ate} onChange={(e) => mudar(i, { ate: dias(e.target.value) })} />
              </td>
              <td className="py-1 text-right">
                {i === 0 ? (
                  <span className="text-xs text-texto-3">Padrão</span>
                ) : (
                  <Button variante="secundario" aria-label={`Remover o prazo ${p.nome}`} onClick={() => editar((d) => ({ ...d, prazos: d.prazos.filter((_, j) => j !== i) }))}>
                    Remover
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button variante="secundario" className="justify-self-start" onClick={adicionar}>
        Adicionar prazo
      </Button>
    </div>
  )
}
