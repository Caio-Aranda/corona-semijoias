/** As siglas dos estados do Brasil. */
export const ESTADOS_DO_BRASIL = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const;

/** Os departamentos do Paraguai e a capital. */
const DEPARTAMENTOS_DO_PARAGUAI = [
  'Alto Paraguay',
  'Alto Paraná',
  'Amambay',
  'Asunción',
  'Boquerón',
  'Caaguazú',
  'Caazapá',
  'Canindeyú',
  'Central',
  'Concepción',
  'Cordillera',
  'Guairá',
  'Itapúa',
  'Misiones',
  'Ñeembucú',
  'Paraguarí',
  'Presidente Hayes',
  'San Pedro',
] as const;

/**
 * O que o campo Estado/Departamento de um endereço sugere (revisão 3, seção 3.1 I). São só sugestões:
 * o campo continua aceitando o que a pessoa escrever e grava o texto como está.
 */
export const DEPARTAMENTOS_E_ESTADOS: readonly string[] = [
  ...DEPARTAMENTOS_DO_PARAGUAI,
  ...ESTADOS_DO_BRASIL,
];
