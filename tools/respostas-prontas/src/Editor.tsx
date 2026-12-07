import { useId, useMemo, useState } from 'react'
import { Button, Input, Label, TextoComCampos } from '@pst/ui'
import { CAMPOS_NA_HORA, camposParaTags, carregarDados } from '@pst/dados'
import type { Resposta } from './texto'

const NA_HORA = {
  cliente: CAMPOS_NA_HORA.cliente,
  valor: 'Valor do pedido, só o número. Você digita na hora de enviar.',
  entrega: 'Data em que o cliente quer o pedido. Você escolhe na hora.',
  prazo: CAMPOS_NA_HORA.prazo,
  aprovarAte: 'Último dia útil para aprovar a arte e entregar na data pedida, com o prazo escolhido. Calculado na hora.',
}

type Props = {
  resposta: Resposta
  aoSalvar: (r: Resposta) => void
  aoCancelar: () => void
  aoApagar: () => void
}

export function Editor({ resposta, aoSalvar, aoCancelar, aoApagar }: Props) {
  const [titulo, setTitulo] = useState(resposta.titulo)
  const [texto, setTexto] = useState(resposta.texto)
  const [erro, setErro] = useState('')
  const ids = { titulo: useId(), texto: useId() }
  const campos = useMemo(() => camposParaTags(carregarDados(), NA_HORA), [])

  function salvar() {
    if (!titulo.trim()) return setErro('Dê um título para a resposta.')
    if (!texto.trim()) return setErro('O texto não pode ficar vazio.')
    aoSalvar({ ...resposta, titulo: titulo.trim(), texto })
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor={ids.titulo}>Título</Label>
        <Input id={ids.titulo} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={ids.texto}>Texto</Label>
        <TextoComCampos id={ids.texto} valor={texto} aoMudar={setTexto} campos={campos} />
      </div>
      {erro && (
        <p role="alert" className="text-sm text-erro">
          {erro}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={salvar}>Salvar</Button>
        <Button variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Button>
        <Button
          variante="perigo"
          className="ml-auto"
          onClick={() => confirm(`Apagar a resposta "${resposta.titulo}"?`) && aoApagar()}
        >
          Apagar
        </Button>
      </div>
    </div>
  )
}
