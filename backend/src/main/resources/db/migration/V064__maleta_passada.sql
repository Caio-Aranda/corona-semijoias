-- V064: passar a maleta para outro representante (ESPECIFICACAO §7.1; ADR-0010, adendo de 30/11/2026).
--
-- A maleta enviada continua imutável: passar = cancelar a original e enviar uma nova com as mesmas peças. A coluna abaixo só
-- liga a nova à original, para o Corona Gestão dizer "de qual veio" e "para quem foi". Não vai no pull do Corona Vendas.

ALTER TABLE corona.remessas
    ADD COLUMN passada_de_id uuid CONSTRAINT remessas_passada_de_fk REFERENCES corona.remessas (id);
COMMENT ON COLUMN corona.remessas.passada_de_id IS
    'A maleta cancelada de onde esta nasceu ao ser passada para outro representante. Só é gravada no rascunho e nunca muda.';
-- Cada maleta é passada no máximo uma vez.
CREATE UNIQUE INDEX remessas_passada_uma_vez ON corona.remessas (passada_de_id) WHERE passada_de_id IS NOT NULL;

CREATE FUNCTION corona.proteger_origem_da_maleta() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.passada_de_id IS DISTINCT FROM OLD.passada_de_id AND (OLD.passada_de_id IS NOT NULL OR OLD.status <> 'RASCUNHO') THEN
        RAISE EXCEPTION 'A origem da maleta % não pode ser alterada.', OLD.id USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER remessas_origem_nao_muda BEFORE UPDATE ON corona.remessas
    FOR EACH ROW EXECUTE FUNCTION corona.proteger_origem_da_maleta();
