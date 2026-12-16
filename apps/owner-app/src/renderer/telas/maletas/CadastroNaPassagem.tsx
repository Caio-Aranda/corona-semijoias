import { ErroDeCampo } from '@corona/ui';
import { useRef, useState } from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { lerBytes } from '../../nucleo/arquivos';
import { chamar, chamarTodasAsPaginas } from '../../nucleo/chamadas';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import { conferirArquivoEscolhido } from '../vendedores/AbaDocumentos';
import { CAMPOS_DO_CADASTRO } from '../vendedores/campos';
import {
  lerAcessoNovo,
  lerPaginaDeVendedores,
  lerVendedor,
  type AcessoNovo,
  type Registro,
  type Vendedor,
} from '../vendedores/dados';
import { FormularioDeCampos } from '../vendedores/FormularioDeCampos';
import { acharRepetido, chaveDoNome, type Repetido } from './repetido';

const P = TEXTOS_DE_MALETAS.passar;

/** Os campos do cadastro que o formulário curto mostra; rótulos, regras e limite são os da ficha. */
const CAMPOS_CURTOS = [
  'nome',
  'dataNascimento',
  'sexo',
  'rgIe',
  'naturalidade',
  'whatsapp',
  'limiteConsignacao',
  'semLimite',
];
const REGISTRO_NOVO: Registro = { version: 0 };

export interface FotoDaCedula {
  nome: string;
  bytes: Uint8Array;
}

export interface Cadastrada {
  vendedor: Vendedor;
  acesso: AcessoNovo | null;
  foto: FotoDaCedula | null;
}

export interface CadastroNaPassagemProps {
  ponte: PonteDoCorona;
  /** Nome que a pessoa já confirmou ser de outra: não avisa de novo (a cédula sempre avisa). */
  nomeLiberado: string;
  aoSalvando: (salvando: boolean) => void;
  aoRepetido: (repetido: Repetido) => void;
  aoCadastrar: (cadastrada: Cadastrada) => void;
}

/** O formulário curto de representante nova, dentro da janela de passar a maleta. Não tem botão próprio. */
export function CadastroNaPassagem({
  ponte,
  nomeLiberado,
  aoSalvando,
  aoRepetido,
  aoCadastrar,
}: CadastroNaPassagemProps) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [erroDaFoto, setErroDaFoto] = useState<string | null>(null);
  const foto = useRef<FotoDaCedula | null>(null);
  const trava = useRef(false);
  const campos = CAMPOS_DO_CADASTRO.filter((c) => CAMPOS_CURTOS.includes(c.nome)).map((c) => {
    const rotulo = { nome: P.nomeCompleto, rgIe: P.cedula, whatsapp: P.celular }[c.nome];
    return rotulo ? { ...c, rotulo } : c;
  });
  /** Nada foi gravado e não há nada a mostrar no formulário: quem avisa é a janela. */
  const naoGravou = {
    ok: false as const,
    erro: { tipo: 'campos' as const, mensagem: '', campos: {} },
  };

  async function gravar(corpo: Record<string, unknown>) {
    foto.current = null;
    if (arquivo) {
      const problema = conferirArquivoEscolhido(arquivo);
      if (problema) {
        setErroDaFoto(problema);
        return naoGravou;
      }
      try {
        foto.current = { nome: arquivo.name, bytes: await lerBytes(arquivo) };
      } catch {
        setErroDaFoto(TEXTOS_DE_MALETAS.naoAbriu);
        return naoGravou;
      }
    }
    // Conferido a cada tentativa: se a resposta anterior se perdeu, o cadastro já gravado aparece aqui.
    const lista = await chamarTodasAsPaginas(ponte, 'vendedores.listar', { situacao: 'TODOS' });
    if (!lista.ok) return lista;
    const repetido = acharRepetido(lerPaginaDeVendedores(lista.dados).itens, corpo);
    if (
      repetido &&
      !(
        repetido.motivo === 'nome' &&
        typeof corpo.nome === 'string' &&
        nomeLiberado === chaveDoNome(corpo.nome)
      )
    ) {
      aoRepetido(repetido);
      return naoGravou;
    }
    return chamar(ponte, 'vendedores.criar', corpo);
  }

  return (
    <>
      <FormularioDeCampos
        idBase="passar-cad"
        campos={campos}
        registro={REGISTRO_NOVO}
        semRodape
        salvar={async (corpo) => {
          if (trava.current) return naoGravou;
          trava.current = true;
          aoSalvando(true);
          const r = await gravar(corpo);
          trava.current = false;
          aoSalvando(false);
          return r;
        }}
        aoSalvo={(resposta) => {
          const vendedor = lerVendedor(resposta);
          if (vendedor) {
            aoCadastrar({ vendedor, acesso: lerAcessoNovo(resposta), foto: foto.current });
          }
        }}
        aoAtualizar={() => undefined}
        aoMudarSujo={() => undefined}
      />
      <div className={`cs-campo${erroDaFoto ? ' cs-campo--erro' : ''}`}>
        <label htmlFor="passar-foto">{P.foto}</label>
        <input
          id="passar-foto"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
          onChange={(e) => {
            setArquivo(e.target.files?.[0] ?? null);
            setErroDaFoto(null);
          }}
        />
        {erroDaFoto ? <ErroDeCampo>{erroDaFoto}</ErroDeCampo> : null}
      </div>
    </>
  );
}
