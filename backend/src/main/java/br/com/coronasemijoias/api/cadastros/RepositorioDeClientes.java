package br.com.coronasemijoias.api.cadastros;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface RepositorioDeClientes extends RepositorioDeCadastro<Cliente> {

    @Query("""
            select c from Cliente c
            where c.deletedAt is null and c.ativo in :situacoes
              and (lower(c.nome) like :texto or c.cpf like :documento
                   or lower(coalesce(c.telefone, '')) like :texto or lower(coalesce(c.whatsapp, '')) like :texto
                   or cast(function('regexp_replace', coalesce(c.telefone, ''), '[^0-9]', '', 'g') as string) like :digitos
                   or cast(function('regexp_replace', coalesce(c.whatsapp, ''), '[^0-9]', '', 'g') as string) like :digitos
                   or cast(function('regexp_replace', coalesce(c.documento, ''), '[^0-9]', '', 'g') as string) like :digitos)
            order by c.createdAt desc, c.id desc""")
    Page<Cliente> buscar(@Param("texto") String texto, @Param("documento") String documento, @Param("digitos") String digitos,
            @Param("situacoes") List<Boolean> situacoes, Pageable pagina);
}
