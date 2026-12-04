import { EscolhaEmBotoes } from '@corona/ui';
import { temAlteracoesNaoSalvas } from '../nucleo/guarda-de-saida';
import { TEXTOS_DE_IDIOMA } from '../textos-idioma';
import { definirIdioma, IDIOMAS, type Idioma } from './idioma';
import { useIdioma } from './useIdioma';

/** O nome de cada idioma, sempre na língua dele (assim a pessoa acha o seu mesmo estando no outro). */
export const NOME_COMPLETO: Record<Idioma, string> = { es: 'Español', pt: 'Português' };

/**
 * Troca o idioma do aplicativo: se houver algo por salvar, pergunta antes; depois recarrega os textos da tela (a tela
 * reabre no mesmo lugar). Usada pelo seletor da entrada e pelo menu da conta. Devolve se trocou.
 */
export function trocarIdioma(novo: Idioma, atual: Idioma, aoTrocar?: () => void): boolean {
  if (novo === atual) return false;
  if (temAlteracoesNaoSalvas() && !window.confirm(TEXTOS_DE_IDIOMA.alteracoesNaoSalvas))
    return false;
  definirIdioma(novo);
  (aoTrocar ?? recarregarATela)();
  return true;
}

/**
 * Troca o idioma: dois botões pequenos, "ES" e "PT", o atual marcado. Quem lê a tela por voz ouve o nome completo.
 * Os textos de toda a tela são recarregados no ato (a tela reabre no mesmo lugar); se houver algo por salvar,
 * pergunta antes.
 */
export function SeletorDeIdioma({ aoTrocar }: { aoTrocar?: () => void }) {
  const atual = useIdioma();

  function escolher(novo: Idioma) {
    trocarIdioma(novo, atual, aoTrocar);
  }

  return (
    <EscolhaEmBotoes<Idioma>
      className="gestao-idioma"
      tamanho="pequeno"
      rotulo={TEXTOS_DE_IDIOMA.rotulo}
      rotuloEscondido
      valor={atual}
      opcoes={IDIOMAS.map((i) => ({
        valor: i,
        texto: i.toUpperCase(),
        nomeCompleto: NOME_COMPLETO[i],
      }))}
      aoMudar={escolher}
    />
  );
}

/** Reabre a tela no mesmo endereço: todo texto, relatório e data passa a sair no idioma novo. */
function recarregarATela() {
  window.location.reload();
}
