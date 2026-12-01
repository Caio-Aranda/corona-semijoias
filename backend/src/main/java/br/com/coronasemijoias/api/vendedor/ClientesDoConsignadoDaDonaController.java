package br.com.coronasemijoias.api.vendedor;

import br.com.coronasemijoias.api.consignado.FotosDosClientes;
import br.com.coronasemijoias.api.consignado.FotosDosClientes.TipoDeFoto;
import br.com.coronasemijoias.api.seguranca.ExigePerfil;
import br.com.coronasemijoias.api.seguranca.UsuarioAutenticado;
import io.swagger.v3.oas.annotations.Operation;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * A dona registra e corrige a cliente do consignado de um representante (§23.5, 30/11/2026). Só ADMIN; as regras são as do
 * cadastro do representante ({@link ClientesDoConsignado}). A cliente chega ao Corona Vendas dele pelo pull.
 */
@RestController
@RequestMapping("/api/dona/consignado")
@ExigePerfil("ADMIN")
public class ClientesDoConsignadoDaDonaController {

    /** O formulário de cadastro. As fotos são os arquivos (JPG, PNG ou WebP) em base64. */
    public record NovaClienteDaDona(UUID id, UUID vendedorId, String nome, String documento, String documentoTipo, String telefone,
            String whatsapp, String enderecoLogradouro, String enderecoNumero, String enderecoComplemento, String enderecoBairro,
            String enderecoCidade, String enderecoUf, String enderecoCep, UUID indicadoPorClienteId, String indicadoPorNome,
            String comoConheceu, BigDecimal comissaoPercentual, String observacoes, byte[] foto, byte[] fotoDocumentoFrente,
            byte[] fotoDocumentoVerso) {

        ClientesDoConsignado.Novo cadastro() {
            return new ClientesDoConsignado.Novo(id, nome, documento, documentoTipo, null, telefone, whatsapp, enderecoLogradouro,
                    enderecoNumero, enderecoComplemento, enderecoBairro, enderecoCidade, enderecoUf, enderecoCep,
                    indicadoPorClienteId, indicadoPorNome, comoConheceu, comissaoPercentual, observacoes, null, null, null);
        }
    }

    /** A correção do cadastro, com a {@code version} que a tela leu. Sem representante e sem fotos. */
    public record CorrecaoDaCliente(Integer version, String nome, String documento, String documentoTipo, String telefone,
            String whatsapp, String enderecoLogradouro, String enderecoNumero, String enderecoComplemento, String enderecoBairro,
            String enderecoCidade, String enderecoUf, String enderecoCep, UUID indicadoPorClienteId, String indicadoPorNome,
            String comoConheceu, BigDecimal comissaoPercentual, String observacoes) {

        ClientesDoConsignado.Novo cadastro(UUID id) {
            return new ClientesDoConsignado.Novo(id, nome, documento, documentoTipo, null, telefone, whatsapp, enderecoLogradouro,
                    enderecoNumero, enderecoComplemento, enderecoBairro, enderecoCidade, enderecoUf, enderecoCep,
                    indicadoPorClienteId, indicadoPorNome, comoConheceu, comissaoPercentual, observacoes, null, null, null);
        }
    }

    public record ClienteRegistrada(UUID id, int version) {
    }

    private final ClientesDoConsignado clientes;
    private final FotosDosClientes fotos;
    private final JdbcTemplate jdbc;

    ClientesDoConsignadoDaDonaController(ClientesDoConsignado clientes, FotosDosClientes fotos, JdbcTemplate jdbc) {
        this.clientes = clientes;
        this.fotos = fotos;
        this.jdbc = jdbc;
    }

    @Operation(operationId = "listarClientesDoRepresentante", summary = "Clientes ativos de um representante",
            description = "Nome e documento, para escolher quem indicou e avisar documento repetido.")
    @GetMapping("/representantes/{vendedorId}/clientes")
    public List<ClientesDoConsignado.DoRepresentante> doRepresentante(@PathVariable UUID vendedorId) {
        return clientes.doRepresentante(vendedorId);
    }

    @Operation(operationId = "registrarClienteDoConsignado", summary = "Registrar a cliente de um representante",
            description = "Obrigatórios: representante ativo, nome, telefone ou WhatsApp, rua, número, bairro, cidade, estado e as três "
                    + "fotos. Comissão de 0 a 40. Documento repetido é aceito com alerta. O id vem do aplicativo: repetir o mesmo "
                    + "pedido é inofensivo (200).")
    @PostMapping("/clientes")
    public ResponseEntity<ClienteRegistrada> registrar(@RequestBody NovaClienteDaDona pedido,
            @AuthenticationPrincipal UsuarioAutenticado quem) {
        boolean ja = clientes.criarPelaDona(quem.id(), pedido.vendedorId(), pedido.cadastro(), pedido.foto(),
                pedido.fotoDocumentoFrente(), pedido.fotoDocumentoVerso());
        return ResponseEntity.status(ja ? HttpStatus.OK : HttpStatus.CREATED).body(registrada(pedido.id()));
    }

    @Operation(operationId = "corrigirClienteDoConsignado", summary = "Corrigir o cadastro da cliente de um representante",
            description = "Mande a version que a tela leu; se o cadastro mudou depois, volta 409. O representante não muda.")
    @PutMapping("/clientes/{id}")
    public ClienteRegistrada corrigir(@PathVariable UUID id, @RequestBody CorrecaoDaCliente pedido,
            @AuthenticationPrincipal UsuarioAutenticado quem) {
        clientes.alterarPelaDona(quem.id(), id, pedido.version(), pedido.cadastro(id));
        return registrada(id);
    }

    @Operation(operationId = "trocarFotoDaClienteDoConsignado", summary = "Trocar uma foto da cliente",
            description = "O corpo é a imagem (JPG, PNG ou WebP). tipo: cliente, documento-frente ou documento-verso.")
    @PutMapping("/clientes/{id}/fotos/{tipo}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void trocarFoto(@PathVariable UUID id, @PathVariable String tipo, @RequestBody byte[] conteudo,
            @AuthenticationPrincipal UsuarioAutenticado quem) {
        fotos.trocarPelaDona(quem.id(), id, TipoDeFoto.daRota(tipo), conteudo);
    }

    private ClienteRegistrada registrada(UUID id) {
        return new ClienteRegistrada(id, jdbc.queryForObject("SELECT version FROM corona.clientes WHERE id = ?", Integer.class, id));
    }
}
