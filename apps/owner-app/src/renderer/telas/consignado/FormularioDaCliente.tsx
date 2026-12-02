import { Aviso, Botao, Campo } from '@corona/ui';
import { EstadoDaLista } from '../../componentes/EstadoDaLista';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type {
  CampoDaCliente,
  DadosDaCliente,
  TipoDeFotoDoCliente,
} from '../../../shared/consignado';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { FaltaDeCadastro } from '../../componentes/FaltaDeCadastro';
import { chamar, useBusca, type ErroDaTela } from '../../nucleo/chamadas';
import { jpegDoArquivo } from '../../nucleo/foto-de-arquivo';
import { useGuardaDeSaida } from '../../nucleo/guarda-de-saida';
import { TEXTOS_DE_CONSIGNADO } from '../../textos-consignado';
import { lerRepresentantes, type FichaDoCliente } from './dados';

const T = TEXTOS_DE_CONSIGNADO.clientes.formulario;

const TIPOS_DE_DOCUMENTO = ['CPF', 'RG', 'CI', 'OUTRO'] as const;

type Campos = Record<CampoDaCliente, string>;

const VAZIO: Campos = {
  nome: '',
  telefone: '',
  whatsapp: '',
  enderecoLogradouro: '',
  enderecoNumero: '',
  enderecoComplemento: '',
  enderecoBairro: '',
  enderecoCidade: '',
  enderecoUf: '',
  enderecoCep: '',
  documento: '',
  // A maioria das clientes tem cédula paraguaia.
  documentoTipo: 'CI',
  indicadoPorClienteId: '',
  indicadoPorNome: '',
  comoConheceu: '',
  comissaoPercentual: '30',
  observacoes: '',
};

const objeto = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {};
const texto = (v: unknown) => (typeof v === 'string' ? v : '');

/** O cadastro gravado, nos campos do formulário. */
function lerCadastro(bruto: unknown): { version: number; vendedorId: string; campos: Campos } {
  const c = objeto(bruto);
  const e = objeto(c.endereco);
  const comissao = Number(c.comissaoPercentual);
  return {
    version: Number(c.version),
    vendedorId: texto(c.vendedorResponsavelId),
    campos: {
      nome: texto(c.nome),
      telefone: texto(c.telefone),
      whatsapp: texto(c.whatsapp),
      enderecoLogradouro: texto(e.logradouro),
      enderecoNumero: texto(e.numero),
      enderecoComplemento: texto(e.complemento),
      enderecoBairro: texto(e.bairro),
      enderecoCidade: texto(e.cidade),
      enderecoUf: texto(e.uf),
      enderecoCep: texto(e.cep),
      documento: texto(c.documento),
      documentoTipo: texto(c.documentoTipo) || 'CI',
      indicadoPorClienteId: texto(c.indicadoPorClienteId),
      indicadoPorNome: texto(c.indicadoPorNome),
      comoConheceu: texto(c.comoConheceu),
      comissaoPercentual: Number.isFinite(comissao) ? String(comissao).replace('.', ',') : '30',
      observacoes: texto(c.observacoes),
    },
  };
}

/** "" vale 30; aceita vírgula; fora de 0 a 40 vira `null`. */
function comissaoDigitada(digitada: string): string | null {
  const t = digitada.trim().replace(',', '.') || '30';
  return /^\d{1,2}(\.\d{1,2})?$/.test(t) && Number(t) <= 40 ? t : null;
}

/** O que vai para o servidor: só o que foi preenchido (na correção, o que não vai fica em branco no cadastro). */
function paraEnviar(v: Campos, comissao: string): DadosDaCliente {
  const dados: DadosDaCliente = {};
  for (const [campo, valor] of Object.entries(v) as [CampoDaCliente, string][]) {
    if (valor.trim()) dados[campo] = valor.trim();
  }
  if (!dados.documento) delete dados.documentoTipo;
  if (dados.indicadoPorClienteId) delete dados.indicadoPorNome;
  dados.comissaoPercentual = comissao;
  return dados;
}

const TIPOS_DAS_FOTOS: readonly { tipo: TipoDeFotoDoCliente; rotulo: () => string }[] = [
  { tipo: 'cliente', rotulo: () => T.fotoCliente },
  { tipo: 'documento-frente', rotulo: () => T.fotoFrente },
  { tipo: 'documento-verso', rotulo: () => T.fotoVerso },
];

type Fotos = Partial<Record<TipoDeFotoDoCliente, Uint8Array>>;

/**
 * Cadastrar ou corrigir a cliente de um representante (§23.5). As fotos vêm de arquivo (chegam pelo WhatsApp). Quem
 * confere de verdade é o servidor; ela chega ao computador do representante quando ele se conectar.
 */
export function FormularioDaCliente({
  ponte,
  editar,
  aoVoltar,
  aoSalvar,
}: {
  ponte: PonteDoCorona;
  /** A ficha aberta, quando é uma correção. */
  editar?: FichaDoCliente;
  aoVoltar: () => void;
  aoSalvar: (clienteId: string) => void;
}) {
  // O mesmo identificador em todas as tentativas: salvar de novo depois de uma queda não duplica.
  const [id] = useState(() => editar?.clienteId ?? crypto.randomUUID());
  const [vendedorId, setVendedorId] = useState('');
  const [v, setV] = useState<Campos>(VAZIO);
  const [version, setVersion] = useState<number | null>(null);
  const [fotos, setFotos] = useState<Fotos>({});
  const [mexeu, setMexeu] = useState(false);
  const [falta, setFalta] = useState<string | null>(null);
  const [erro, setErro] = useState<ErroDaTela | null>(null);
  const [fotoNaoSubiu, setFotoNaoSubiu] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const representantes = useBusca(
    () => chamar(ponte, 'vendedores.escolha'),
    'cliente-representantes',
  );
  const cadastro = useBusca(
    () =>
      editar
        ? chamar(ponte, 'consignado.clienteCadastro', { id })
        : Promise.resolve({ ok: true as const, dados: null }),
    `cliente-cadastro-${id}`,
  );
  const doRepresentante = useBusca(
    () =>
      vendedorId
        ? chamar(ponte, 'consignado.clientesDoRepresentante', { id: vendedorId })
        : Promise.resolve({ ok: true as const, dados: [] as unknown }),
    `cliente-do-representante-${vendedorId}`,
  );

  useEffect(() => {
    if (!cadastro.dados) return;
    const lido = lerCadastro(cadastro.dados);
    setV(lido.campos);
    setVersion(lido.version);
    setVendedorId(lido.vendedorId);
    setMexeu(false);
    setErro(null);
  }, [cadastro.dados]);

  useGuardaDeSaida(useCallback(() => mexeu, [mexeu]));

  const lista = representantes.dados ? lerRepresentantes(representantes.dados) : [];
  const outros = (Array.isArray(doRepresentante.dados) ? doRepresentante.dados : [])
    .map(objeto)
    .map((c) => ({ id: texto(c.id), nome: texto(c.nome), documento: texto(c.documento) }))
    .filter((c) => c.id && c.id !== id);
  const normal = (d: string) => d.trim().toLowerCase();
  const repetido = normal(v.documento)
    ? outros.find((c) => normal(c.documento) === normal(v.documento))
    : undefined;

  const mudar = (campo: CampoDaCliente) => (e: { target: { value: string } }) => {
    setV((x) => ({ ...x, [campo]: e.target.value }));
    setMexeu(true);
    setFalta(null);
  };

  function oQueFalta(): string | null {
    if (!editar && !vendedorId) return T.faltaRepresentante;
    const obrigatorios = [
      v.nome,
      v.telefone.trim() || v.whatsapp,
      v.enderecoLogradouro,
      v.enderecoNumero,
      v.enderecoBairro,
      v.enderecoCidade,
      v.enderecoUf,
    ];
    if (obrigatorios.some((x) => !x.trim())) return T.faltaObrigatorio;
    if (comissaoDigitada(v.comissaoPercentual) === null) return T.comissaoInvalida;
    if (!editar && TIPOS_DAS_FOTOS.some((f) => !fotos[f.tipo])) return T.faltaFoto;
    return null;
  }

  async function registrar(dados: DadosDaCliente): Promise<void> {
    const r = await chamar(ponte, 'consignado.clienteRegistrar', {
      id,
      vendedorId,
      ...dados,
      foto: fotos.cliente,
      fotoDocumentoFrente: fotos['documento-frente'],
      fotoDocumentoVerso: fotos['documento-verso'],
    });
    if (!r.ok) {
      setErro(r.erro);
      return;
    }
    setMexeu(false);
    aoSalvar(id);
  }

  async function corrigir(dados: DadosDaCliente): Promise<void> {
    const r = await chamar<{ version?: number }>(ponte, 'consignado.clienteCorrigir', {
      id,
      version,
      ...dados,
    });
    if (!r.ok) {
      setErro(r.erro);
      return;
    }
    let atual = r.dados?.version ?? version;
    const faltam: Fotos = { ...fotos };
    for (const { tipo } of TIPOS_DAS_FOTOS) {
      const bytes = faltam[tipo];
      if (!bytes) continue;
      const foto = await chamar(ponte, 'consignado.clienteTrocarFoto', { id, tipo, bytes });
      if (!foto.ok) {
        // Cada foto que subiu mudou a versão do cadastro: lê a de agora para o próximo "salvar".
        const lido = await chamar(ponte, 'consignado.clienteCadastro', { id });
        if (lido.ok) atual = lerCadastro(lido.dados).version;
        setVersion(atual);
        setFotos(faltam);
        setFotoNaoSubiu(true);
        setErro(foto.erro);
        return;
      }
      delete faltam[tipo];
    }
    setMexeu(false);
    aoSalvar(id);
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (salvando) return;
    setErro(null);
    setFotoNaoSubiu(false);
    const problema = oQueFalta();
    setFalta(problema);
    const comissao = comissaoDigitada(v.comissaoPercentual);
    if (problema || comissao === null) return;
    setSalvando(true);
    const dados = paraEnviar(v, comissao);
    await (editar ? corrigir(dados) : registrar(dados));
    setSalvando(false);
  }

  const campo = (
    nome: CampoDaCliente,
    rotulo: string,
    extra: { obrigatorio?: boolean; ajuda?: string; inputMode?: 'tel' | 'decimal' } = {},
  ) => (
    <Campo
      id={`cliente-${nome}`}
      rotulo={extra.obrigatorio ? `${rotulo} *` : rotulo}
      value={v[nome]}
      autoComplete="off"
      onChange={mudar(nome)}
      {...(extra.ajuda ? { ajuda: extra.ajuda } : {})}
      {...(extra.inputMode ? { inputMode: extra.inputMode } : {})}
      {...(nome === 'indicadoPorNome' ? { disabled: Boolean(v.indicadoPorClienteId) } : {})}
    />
  );

  const temFoto: Record<TipoDeFotoDoCliente, boolean> = {
    cliente: editar?.cadastro.temFoto ?? false,
    'documento-frente': editar?.cadastro.temFotoDoDocumentoFrente ?? false,
    'documento-verso': editar?.cadastro.temFotoDoDocumentoVerso ?? false,
  };

  return (
    <div className="gestao-tela">
      <div>
        <Botao onClick={aoVoltar}>{T.voltar}</Botao>
      </div>
      <h1 className="gestao-titulo">{editar ? T.tituloEditar : T.tituloNovo}</h1>
      {!editar && representantes.dados && lista.length === 0 ? (
        <FaltaDeCadastro
          mensagem={T.semRepresentante}
          rotuloDoBotao={T.cadastrarRepresentante}
          rota="pessoas/vendedores"
        />
      ) : null}
      <EstadoDaLista
        carregando={Boolean(editar) && version === null && !cadastro.erro}
        erro={cadastro.erro?.mensagem ?? representantes.erro?.mensagem ?? null}
        textoCarregando={T.carregando}
        aoTentarDeNovo={() => {
          cadastro.recarregar();
          representantes.recarregar();
        }}
      >
        <form
          className="gestao-formulario gestao-formulario--larga"
          noValidate
          onSubmit={(e) => void salvar(e)}
        >
          <p className="gestao-texto">{T.obrigatorios}</p>
          {editar ? (
            <dl className="gestao-ficha">
              <dt>{T.representante}</dt>
              <dd>{editar.cadastro.representante}</dd>
            </dl>
          ) : (
            <div className="cs-campo">
              <label htmlFor="cliente-representante">{`${T.representante} *`}</label>
              <select
                id="cliente-representante"
                value={vendedorId}
                aria-describedby="cliente-representante-ajuda"
                onChange={(e) => {
                  setVendedorId(e.target.value);
                  setV((x) => ({ ...x, indicadoPorClienteId: '' }));
                  setMexeu(true);
                  setFalta(null);
                }}
              >
                <option value="">{T.escolhaRepresentante}</option>
                {lista.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nome}
                  </option>
                ))}
              </select>
              <p id="cliente-representante-ajuda" className="gestao-texto">
                {T.representanteAjuda}
              </p>
            </div>
          )}
          {campo('nome', T.nome, { obrigatorio: true })}
          {campo('telefone', T.telefone, { obrigatorio: true, inputMode: 'tel' })}
          {campo('whatsapp', T.whatsapp, { inputMode: 'tel' })}
          {campo('enderecoLogradouro', T.enderecoLogradouro, { obrigatorio: true })}
          {campo('enderecoNumero', T.enderecoNumero, { obrigatorio: true })}
          {campo('enderecoComplemento', T.enderecoComplemento)}
          {campo('enderecoBairro', T.enderecoBairro, { obrigatorio: true })}
          {campo('enderecoCidade', T.enderecoCidade, { obrigatorio: true })}
          {campo('enderecoUf', T.enderecoUf, { obrigatorio: true })}
          {campo('enderecoCep', T.enderecoCep)}
          <div className="cs-campo">
            <label htmlFor="cliente-documentoTipo">{T.documentoTipo}</label>
            <select
              id="cliente-documentoTipo"
              value={v.documentoTipo}
              onChange={mudar('documentoTipo')}
            >
              {TIPOS_DE_DOCUMENTO.map((t) => (
                <option key={t} value={t}>
                  {T.tiposDeDocumento[t]}
                </option>
              ))}
            </select>
          </div>
          {campo('documento', T.documento)}
          {repetido ? <Aviso tipo="atencao">{T.documentoRepetido(repetido.nome)}</Aviso> : null}
          <fieldset className="gestao-grupo">
            <legend>{T.indicadoPor}</legend>
            <p className="gestao-texto">{T.indicadoPorAjuda}</p>
            <div className="cs-campo">
              <label htmlFor="cliente-indicadoPorClienteId">{T.indicadoPorCliente}</label>
              <select
                id="cliente-indicadoPorClienteId"
                value={v.indicadoPorClienteId}
                onChange={mudar('indicadoPorClienteId')}
              >
                <option value="">{T.nenhumIndicado}</option>
                {outros.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>
            {campo('indicadoPorNome', T.indicadoPorNome)}
          </fieldset>
          {campo('comoConheceu', T.comoConheceu)}
          {campo('comissaoPercentual', T.comissao, {
            obrigatorio: true,
            ajuda: T.comissaoAjuda,
            inputMode: 'decimal',
          })}
          {campo('observacoes', T.observacoes)}

          <fieldset className="gestao-grupo">
            <legend>{T.fotos}</legend>
            <p className="gestao-texto">{T.fotosAjuda}</p>
            <div className="gestao-fotos-do-cliente">
              {TIPOS_DAS_FOTOS.map(({ tipo, rotulo }) => (
                <FotoDeArquivo
                  key={tipo}
                  rotulo={editar ? rotulo() : `${rotulo()} *`}
                  bytes={fotos[tipo]}
                  jaTem={temFoto[tipo]}
                  aoEscolher={(bytes) => {
                    setFotos((f) => ({ ...f, [tipo]: bytes }));
                    setMexeu(true);
                    setFalta(null);
                  }}
                />
              ))}
            </div>
          </fieldset>

          {falta ? <Aviso tipo="erro">{falta}</Aviso> : null}
          {fotoNaoSubiu ? <Aviso tipo="atencao">{T.fotoNaoSubiu}</Aviso> : null}
          {erro ? <AvisoDeErro erro={erro} aoAtualizar={cadastro.recarregar} /> : null}
          <div className="gestao-rodape-do-formulario">
            <Botao type="submit" variante="primario" disabled={salvando}>
              {salvando ? T.salvando : T.salvar}
            </Botao>
          </div>
        </form>
      </EstadoDaLista>
    </div>
  );
}

/** Uma foto escolhida de arquivo, com a miniatura do que vai ser enviado. */
function FotoDeArquivo({
  rotulo,
  bytes,
  jaTem,
  aoEscolher,
}: {
  rotulo: string;
  bytes: Uint8Array | undefined;
  jaTem: boolean;
  aoEscolher: (bytes: Uint8Array) => void;
}) {
  const [estado, setEstado] = useState<'parada' | 'preparando' | 'nao-serve'>('parada');
  const [url, setUrl] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!bytes) {
      setUrl(null);
      return;
    }
    const novo = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'image/jpeg' }));
    setUrl(novo);
    return () => URL.revokeObjectURL(novo);
  }, [bytes]);

  async function escolher(arquivo: File | undefined): Promise<void> {
    if (!arquivo) return;
    setEstado('preparando');
    const jpeg = await jpegDoArquivo(arquivo);
    setEstado(jpeg ? 'parada' : 'nao-serve');
    if (jpeg) aoEscolher(jpeg);
  }

  return (
    <div className="gestao-foto-do-cliente">
      <p className="gestao-texto">
        <strong>{rotulo}</strong>
      </p>
      <input
        ref={entrada}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp"
        aria-label={rotulo}
        onChange={(e) => {
          void escolher(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <Botao aria-label={T.escolherDe(rotulo)} onClick={() => entrada.current?.click()}>
        {T.escolher}
      </Botao>
      {estado === 'preparando' ? <p role="status">{T.preparando}</p> : null}
      {estado === 'nao-serve' ? <Aviso tipo="erro">{T.arquivoNaoServe}</Aviso> : null}
      {url ? (
        <>
          <img src={url} alt="" className="gestao-foto-do-cliente__imagem" />
          <p className="gestao-texto">{T.fotoEscolhida}</p>
        </>
      ) : jaTem ? (
        <p className="gestao-texto">{T.jaTemFoto}</p>
      ) : null}
    </div>
  );
}
