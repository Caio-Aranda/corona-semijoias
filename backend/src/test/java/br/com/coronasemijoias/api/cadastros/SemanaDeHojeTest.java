package br.com.coronasemijoias.api.cadastros;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.coronasemijoias.api.acertos.ServicoDeAcertos;
import br.com.coronasemijoias.api.acertos.ServicoDeAcertos.PedidoDeInicio;
import br.com.coronasemijoias.api.acertos.ServicoDeAcertos.Quem;
import br.com.coronasemijoias.api.comum.erros.CodigoErro;
import br.com.coronasemijoias.api.comum.erros.ErroDaApi;
import br.com.coronasemijoias.api.relatorios.PainelSemanalController;
import br.com.coronasemijoias.api.testes.RelogioDeTeste;
import br.com.coronasemijoias.api.testes.SemanasDeTeste;
import br.com.coronasemijoias.api.testes.TesteDeIntegracao;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * A semana de hoje criada pelo servidor (issue #405; §7.4), com o PostgreSQL de verdade. O banco é de todos os testes, então a
 * garantia fica desligada na base de testes e cada teste aqui a liga, para o relógio num ano distante (a partir de 6000, um ano
 * por teste, longe das semanas dos outros testes) e confere os números relativos ao maior número que já havia.
 *
 * <p>As rotas são chamadas pelos controladores (sem passar pela rede): com o relógio no ano 6000 o token de teste estaria vencido.
 */
class SemanaDeHojeTest extends TesteDeIntegracao {

    private static final ZoneId BRASILIA = ZoneId.of("America/Sao_Paulo");

    @Autowired
    SemanaDeHoje semanaDeHoje;

    @Autowired
    RelogioDeTeste relogio;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    ServicoDeSemanas semanas;

    @Autowired
    SemanasDaDonaController rotaDasSemanas;

    @Autowired
    PainelSemanalController rotaDoPainel;

    @Autowired
    ServicoDeAcertos acertos;

    @Autowired
    UsuariosDeTeste usuarios;

    @BeforeEach
    void ligar() {
        semanaDeHoje.definirLigada(true);
    }

    @AfterEach
    void desligar() {
        semanaDeHoje.definirLigada(false);
        relogio.reiniciar();
    }

    /** A segunda-feira da primeira semana inteira de janeiro do ano. */
    private static LocalDate segundaDe(int ano) {
        return LocalDate.of(ano, 1, 1).with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY)).plusWeeks(4);
    }

    private void hojeE(LocalDate dia) {
        relogio.fixar(dia.atTime(12, 0).atZone(BRASILIA).toInstant());
    }

    private int maiorNumero() {
        return jdbc.queryForObject("SELECT coalesce(max(numero), 0) FROM corona.semanas WHERE deleted_at IS NULL", Integer.class);
    }

    private UUID semanaNoBanco(int numero, LocalDate inicio, LocalDate fim) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO corona.semanas (id, numero, inicio, fim) VALUES (?, ?, ?, ?)", id, numero, inicio, fim);
        return id;
    }

    /** As semanas não excluídas que tocam o intervalo, em ordem de data: número, início, fim, situação. */
    private List<Map<String, Object>> semanasEntre(LocalDate de, LocalDate ate) {
        return jdbc.queryForList("""
                SELECT numero, inicio, fim, situacao FROM corona.semanas
                 WHERE deleted_at IS NULL AND inicio <= ? AND fim >= ? ORDER BY inicio""", ate, de);
    }

    private static Map<String, Object> linha(int numero, LocalDate inicio, LocalDate fim) {
        return Map.of("numero", numero, "inicio", java.sql.Date.valueOf(inicio), "fim", java.sql.Date.valueOf(fim), "situacao", "ABERTA");
    }

    private static CodigoErro codigo(Throwable t) {
        Throwable atual = t;
        while (atual != null && !(atual instanceof ErroDaApi)) {
            atual = atual.getCause();
        }
        return atual == null ? null : ((ErroDaApi) atual).codigo();
    }

    // --- cria quando falta, uma vez só ---

    @Test
    void criaASemanaDeHojeDeSegundaADomingoAbertaComOMaiorNumeroMaisUm() {
        LocalDate segunda = segundaDe(6000);
        hojeE(segunda.plusDays(2));
        int maior = maiorNumero();

        List<UUID> criadas = semanaDeHoje.garantir();

        assertThat(criadas).hasSize(1);
        assertThat(semanasEntre(segunda.minusWeeks(60), segunda.plusWeeks(60)))
                .containsExactly(linha(maior + 1, segunda, segunda.plusDays(6)));
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM corona.auditoria WHERE acao = 'SEMANA_CRIADA_SOZINHA' AND registro_id = ? AND origem = 'COMANDO'
                   AND ator_usuario_id IS NULL""", Integer.class, criadas.get(0))).isEqualTo(1);
    }

    @Test
    void chamarDeNovoNaoCriaOutra() {
        LocalDate segunda = segundaDe(6002);
        hojeE(segunda.plusDays(4));
        int maior = maiorNumero();
        assertThat(semanaDeHoje.garantir()).hasSize(1);
        assertThat(semanaDeHoje.garantir()).isEmpty();
        hojeE(segunda.plusDays(6));
        assertThat(semanaDeHoje.garantir()).isEmpty();
        assertThat(semanasEntre(segunda.minusWeeks(60), segunda.plusWeeks(60)))
                .containsExactly(linha(maior + 1, segunda, segunda.plusDays(6)));
    }

    @Test
    void pedidosAoMesmoTempoCriamUmaSemanaSoEADonaCadastrandoJuntoNaoAtrapalha() throws Exception {
        LocalDate segunda = segundaDe(6004);
        hojeE(segunda.plusDays(1));
        int maior = maiorNumero();
        int numeroDaDona = maior + 50;
        ExecutorService fila = Executors.newFixedThreadPool(9);
        CountDownLatch largada = new CountDownLatch(1);
        try {
            List<Future<?>> tarefas = new ArrayList<>();
            for (int i = 0; i < 8; i++) {
                tarefas.add(fila.submit(() -> {
                    largada.await();
                    return semanaDeHoje.garantir();
                }));
            }
            // A dona cadastra a semana seguinte ao mesmo tempo.
            tarefas.add(fila.submit(() -> {
                largada.await();
                return semanas.criar(null, numeroDaDona, segunda.plusDays(7), segunda.plusDays(13), null);
            }));
            largada.countDown();
            for (Future<?> t : tarefas) {
                t.get(60, TimeUnit.SECONDS);
            }
        } finally {
            fila.shutdownNow();
        }

        List<Map<String, Object>> achadas = semanasEntre(segunda.minusWeeks(60), segunda.plusWeeks(60));
        assertThat(achadas).hasSize(2);
        assertThat(achadas.get(0)).isEqualTo(linha((Integer) achadas.get(0).get("numero"), segunda, segunda.plusDays(6)));
        assertThat(achadas.get(1)).isEqualTo(linha(numeroDaDona, segunda.plusDays(7), segunda.plusDays(13)));
        assertThat((Integer) achadas.get(0).get("numero")).isIn(maior + 1, numeroDaDona + 1);
    }

    // --- buracos ---

    @Test
    void preencheAsSemanasQueFaltamDesdeAUltimaCadastrada() {
        LocalDate segunda = segundaDe(6006);
        int maior = maiorNumero();
        semanaNoBanco(maior + 1, segunda.minusWeeks(3), segunda.minusWeeks(3).plusDays(6));
        hojeE(segunda.plusDays(2));

        assertThat(semanaDeHoje.garantir()).hasSize(3);

        assertThat(semanasEntre(segunda.minusWeeks(60), segunda.plusWeeks(60))).containsExactly(
                linha(maior + 1, segunda.minusWeeks(3), segunda.minusWeeks(3).plusDays(6)),
                linha(maior + 2, segunda.minusWeeks(2), segunda.minusWeeks(2).plusDays(6)),
                linha(maior + 3, segunda.minusWeeks(1), segunda.minusWeeks(1).plusDays(6)),
                linha(maior + 4, segunda, segunda.plusDays(6)));
    }

    @Test
    void buracoAntesDaUltimaCadastradaNaoEPreenchido() {
        LocalDate segunda = segundaDe(6008);
        int maior = maiorNumero();
        semanaNoBanco(maior + 1, segunda.minusWeeks(10), segunda.minusWeeks(10).plusDays(6));
        semanaNoBanco(maior + 2, segunda.minusWeeks(2), segunda.minusWeeks(2).plusDays(6));
        hojeE(segunda.plusDays(2));

        semanaDeHoje.garantir();

        assertThat(semanasEntre(segunda.minusWeeks(9), segunda.minusWeeks(3).plusDays(6))).isEmpty();
        assertThat(semanasEntre(segunda.minusWeeks(1), segunda.plusDays(6))).containsExactly(
                linha(maior + 3, segunda.minusWeeks(1), segunda.minusWeeks(1).plusDays(6)),
                linha(maior + 4, segunda, segunda.plusDays(6)));
    }

    @Test
    void maisDe53SemanasDeBuracoCriaSoADeHoje() {
        LocalDate segunda = segundaDe(6010);
        int maior = maiorNumero();
        semanaNoBanco(maior + 1, segunda.minusWeeks(70), segunda.minusWeeks(70).plusDays(6));
        hojeE(segunda.plusDays(2));

        assertThat(semanaDeHoje.garantir()).hasSize(1);

        assertThat(semanasEntre(segunda.minusWeeks(69), segunda.plusDays(6)))
                .containsExactly(linha(maior + 2, segunda, segunda.plusDays(6)));
    }

    // --- semanas já cadastradas mandam ---

    @Test
    void semanaFechadaContinuaIgualEANovaNasceAoLado() {
        LocalDate segunda = segundaDe(6012);
        int maior = maiorNumero();
        UUID fechada = semanaNoBanco(maior + 1, segunda.minusWeeks(1), segunda.minusDays(1));
        SemanasDeTeste.fecharNoBanco(jdbc, fechada, usuarios.dona().id());
        Map<String, Object> antes = jdbc.queryForMap("SELECT numero, inicio, fim, situacao, version FROM corona.semanas WHERE id = ?", fechada);
        hojeE(segunda.plusDays(2));

        semanaDeHoje.garantir();

        assertThat(jdbc.queryForMap("SELECT numero, inicio, fim, situacao, version FROM corona.semanas WHERE id = ?", fechada)).isEqualTo(antes);
        assertThat(semanasEntre(segunda, segunda.plusDays(6))).containsExactly(linha(maior + 2, segunda, segunda.plusDays(6)));
    }

    @Test
    void semanaDaDonaQueContemHojeComOutrasDatasNaoGanhaOutra() {
        LocalDate segunda = segundaDe(6014);
        int maior = maiorNumero();
        // De quarta a terça.
        semanaNoBanco(maior + 1, segunda.plusDays(2), segunda.plusDays(8));
        hojeE(segunda.plusDays(3));

        assertThat(semanaDeHoje.garantir()).isEmpty();
        assertThat(maiorNumero()).isEqualTo(maior + 1);
    }

    @Test
    void semanaDaDonaQueTerminaNaQuartaFazAAutomaticaComecarNaQuinta() {
        LocalDate segunda = segundaDe(6016);
        int maior = maiorNumero();
        semanaNoBanco(maior + 1, segunda.minusDays(5), segunda.plusDays(2));
        hojeE(segunda.plusDays(4));

        semanaDeHoje.garantir();

        assertThat(semanasEntre(segunda.plusDays(3), segunda.plusDays(6)))
                .containsExactly(linha(maior + 2, segunda.plusDays(3), segunda.plusDays(6)));
    }

    @Test
    void aSemanaDoRepresentanteDoConsignadoNaoMuda() {
        LocalDate segunda = segundaDe(6018);
        hojeE(segunda.plusDays(2));
        String antes = jdbc.queryForObject(
                "SELECT count(*) || ':' || coalesce(md5(string_agg(s::text, ',' ORDER BY s.id)), '') FROM corona.semanas_vendedor s", String.class);

        assertThat(semanaDeHoje.garantir()).hasSize(1);

        assertThat(jdbc.queryForObject(
                "SELECT count(*) || ':' || coalesce(md5(string_agg(s::text, ',' ORDER BY s.id)), '') FROM corona.semanas_vendedor s", String.class))
                .isEqualTo(antes);
    }

    // --- onde a semana de hoje é usada ---

    @Test
    void painelSemSemanaEscolhidaRespondeComASemanaCriada() {
        LocalDate segunda = segundaDe(6020);
        hojeE(segunda.plusDays(2));
        int maior = maiorNumero();

        var painel = rotaDoPainel.painel(null, null, null, null);

        assertThat(painel.semana().numero()).isEqualTo(maior + 1);
        assertThat(painel.semana().inicio()).isEqualTo(segunda);
        assertThat(painel.semana().fim()).isEqualTo(segunda.plusDays(6));
    }

    @Test
    void painelSemASemanaDeHojeEComACriacaoDesligadaAvisaComOCodigo() {
        semanaDeHoje.definirLigada(false);
        LocalDate segunda = segundaDe(6022);
        hojeE(segunda.plusDays(2));

        assertThatThrownBy(() -> rotaDoPainel.painel(null, null, null, null))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo(CodigoErro.SEMANA_DE_HOJE_NAO_CADASTRADA));
    }

    @Test
    void listaDeSemanasJaTrazASemanaDeHoje() {
        LocalDate segunda = segundaDe(6024);
        hojeE(segunda.plusDays(2));
        int maior = maiorNumero();

        var pagina = rotaDasSemanas.listar(String.valueOf(maior + 1), 0, 100);

        assertThat(pagina.itens()).anySatisfy(s -> {
            assertThat(s.numero()).isEqualTo(maior + 1);
            assertThat(s.inicio()).isEqualTo(segunda);
        });
    }

    @Test
    void listaDeSemanasComACriacaoDesligadaRespondeComOQueExiste() {
        semanaDeHoje.definirLigada(false);
        LocalDate segunda = segundaDe(6026);
        hojeE(segunda.plusDays(2));

        var pagina = rotaDasSemanas.listar(null, 0, 5);

        assertThat(pagina.itens()).isNotNull();
        assertThat(semanasEntre(segunda, segunda.plusDays(6))).isEmpty();
    }

    @Test
    void acertoSemMaletaESemASemanaDeHojeComecaNaSemanaCriada() {
        LocalDate segunda = segundaDe(6028);
        hojeE(segunda.plusDays(2));
        var vendedor = usuarios.criarVendedor();

        var resultado = acertos.iniciar(new Quem(usuarios.dona().id(), null, null),
                new PedidoDeInicio(UUID.randomUUID(), vendedor.vendedorId(), null));

        UUID semanaDoAcerto = jdbc.queryForObject("SELECT semana_id FROM corona.acertos WHERE id = ?", UUID.class, resultado.id());
        assertThat(jdbc.queryForObject("SELECT inicio FROM corona.semanas WHERE id = ?", LocalDate.class, semanaDoAcerto)).isEqualTo(segunda);
        // O acerto fica desistido para não sobrar acerto em andamento para os outros testes.
        jdbc.update("""
                UPDATE corona.acertos SET status = 'DESISTIDO', desistencia_id = ?, desistido_em = now(), desistido_por = ?,
                       motivo_desistencia = 'teste' WHERE id = ?""", UUID.randomUUID(), usuarios.dona().id(), resultado.id());
    }
}
