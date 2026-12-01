-- Ordem das listas com código (pedido de 01/12/2026): o menor código primeiro, contando os algarismos como número
-- (2 antes de 10, "0003" é 3) e sem diferenciar maiúsculas. Só a ordem das telas usa esta colação; nada muda nos dados.
CREATE COLLATION corona.codigo_natural (provider = icu, locale = 'und-u-kn', deterministic = true);
