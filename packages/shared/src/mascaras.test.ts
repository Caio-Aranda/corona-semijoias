import { lerReaisDigitados, lerValorNaMoeda } from './moedas';
import { describe, expect, it } from 'vitest';
import {
  chaveDoDocumento,
  digitosDaBusca,
  mascarar,
  mascaraDoDocumento,
  paraTela,
  posicaoDoCursor,
  formatarDinheiro,
} from './mascaras';

describe('celular e telefone na tela', () => {
  it.each([
    ['0981123456', '0981 123 456'],
    ['+595981123456', '+595 981 123 456'],
    ['595981123456', '+595 981 123 456'],
    ['67999990000', '(67) 99999-0000'],
    ['6733334444', '(67) 3333-4444'],
    ['+5567999990000', '+55 (67) 99999-0000'],
    ['5567999990000', '+55 (67) 99999-0000'],
    ['556733334444', '+55 (67) 3333-4444'],
    ['0981 123 456', '0981 123 456'],
  ])('%s aparece como %s', (gravado, tela) => {
    expect(paraTela('telefone', gravado)).toBe(tela);
  });

  it.each([
    '',
    '981123456',
    '0336123456',
    '021 123 456',
    '+1 202 555 0100',
    '+59521123456',
    '12345',
    '67899990000',
    '0981123456 (recado)',
    '09811234567',
  ])('o que não é reconhecido fica como está: "%s"', (valor) => {
    expect(paraTela('telefone', valor)).toBe(valor);
  });

  it('vazio, nulo e indefinido viram texto vazio', () => {
    expect(paraTela('telefone', null)).toBe('');
    expect(paraTela('telefone', undefined)).toBe('');
  });
});

describe('documentos na tela', () => {
  it.each([
    ['cedula', '1234567', '1.234.567'],
    ['cedula', '12345678', '12.345.678'],
    ['cpf', '52998224725', '529.982.247-25'],
    ['cnpj', '11222333000181', '11.222.333/0001-81'],
    ['cnpj', '12ABC34501DE35', '12.ABC.345/01DE-35'],
    ['cpfCnpj', '52998224725', '529.982.247-25'],
    ['cpfCnpj', '11222333000181', '11.222.333/0001-81'],
    ['cep', '79002000', '79002-000'],
  ] as const)('%s %s aparece como %s', (tipo, gravado, tela) => {
    expect(paraTela(tipo, gravado)).toBe(tela);
  });

  it.each([
    ['cedula', '1234567-8'],
    ['cedula', '123456789'],
    ['cedula', 'A-123456'],
    ['cpf', '1234567'],
    ['cnpj', 'ISENTO'],
    ['cpfCnpj', '1234567'],
    ['cep', '1209'],
    ['cep', '001209'],
  ] as const)('%s não reconhecido fica como está: %s', (tipo, valor) => {
    expect(paraTela(tipo, valor)).toBe(valor);
  });

  it('o tipo do documento escolhe a máscara; RG e Outro não têm', () => {
    expect(mascaraDoDocumento('CPF')).toBe('cpf');
    expect(mascaraDoDocumento('CI')).toBe('cedula');
    expect(mascaraDoDocumento('RG')).toBeNull();
    expect(mascaraDoDocumento('OUTRO')).toBeNull();
    expect(mascaraDoDocumento(null)).toBeNull();
    expect(paraTela(null, '1234567')).toBe('1234567');
  });
});

describe('enquanto a pessoa digita', () => {
  const digitar = (tipo: Parameters<typeof mascarar>[0], tudo: string) => {
    let estado = { texto: '', valor: '', formatado: false };
    for (const c of tudo) estado = mascarar(tipo, estado.texto + c, estado.formatado);
    return estado;
  };

  it.each([
    ['telefone', '0981123456', '0981 123 456', '0981123456'],
    ['telefone', '0981 123 456', '0981 123 456', '0981123456'],
    ['telefone', '+595981123456', '+595 981 123 456', '+595981123456'],
    ['telefone', '595981123456', '+595 981 123 456', '595981123456'],
    ['telefone', '67999990000', '(67) 99999-0000', '67999990000'],
    ['telefone', '021 123 456', '021 123 456', '021 123 456'],
    ['telefone', '+1 202 555', '+1 202 555', '+1 202 555'],
    ['cedula', '1234567', '1.234.567', '1234567'],
    ['cedula', '1.234.567', '1.234.567', '1234567'],
    ['cpf', '52998224725', '529.982.247-25', '52998224725'],
    ['cpfCnpj', '11222333000181', '11.222.333/0001-81', '11222333000181'],
    ['cnpj', '12ABC34501DE35', '12.ABC.345/01DE-35', '12ABC34501DE35'],
    ['cep', '79002000', '79002-000', '79002000'],
    ['cep', '001209', '001209', '001209'],
  ] as const)('%s: "%s" mostra "%s" e grava "%s"', (tipo, digitado, tela, gravado) => {
    expect(digitar(tipo, digitado)).toMatchObject({ texto: tela, valor: gravado });
  });

  it('não formata celular enquanto ainda pode ser de qualquer país', () => {
    expect(digitar('telefone', '6799999000').texto).toBe('6799999000');
  });

  it('colar um número com traços grava só os dígitos', () => {
    expect(mascarar('telefone', '0981-123-456', false)).toMatchObject({
      texto: '0981 123 456',
      valor: '0981123456',
    });
  });

  it('colar o que não é reconhecido grava exatamente o colado', () => {
    expect(mascarar('telefone', '021 - 123456', false)).toMatchObject({
      texto: '021 - 123456',
      valor: '021 - 123456',
    });
  });

  it('apagar um dígito de um número formatado não deixa sobras da máscara', () => {
    expect(mascarar('telefone', '(67) 99999-000', true)).toMatchObject({
      texto: '6799999000',
      valor: '6799999000',
    });
  });

  it('apagar tudo deixa vazio', () => {
    expect(mascarar('telefone', '', true)).toMatchObject({ texto: '', valor: '' });
  });

  it('ao sair do campo, decide o que era ambíguo', () => {
    expect(mascarar('telefone', '6733334444', false, true)).toMatchObject({
      texto: '(67) 3333-4444',
      valor: '6733334444',
    });
  });
});

describe('posição do cursor', () => {
  it('continua depois do mesmo dígito quando a máscara põe um separador', () => {
    // digitou o 5º caractere no fim: "09811" → "0981 1"
    expect(posicaoDoCursor('09811', 5, '0981 1')).toBe(6);
  });

  it('apagar no meio mantém o cursor no lugar', () => {
    // "0981 |23 456": apagou o 1; sobram 4 dígitos antes do cursor
    expect(posicaoDoCursor('0981 23 456', 5, '0981 234 56')).toBe(4);
  });

  it('o "+" que só aparece na tela não desloca o cursor', () => {
    expect(posicaoDoCursor('595981123456', 12, '+595 981 123 456')).toBe(16);
    expect(posicaoDoCursor('595981123456', 3, '+595 981 123 456')).toBe(4);
  });

  it('o "+" digitado sozinho fica antes do cursor', () => {
    expect(posicaoDoCursor('+', 1, '+')).toBe(1);
  });

  it('apagar para a frente sobre o separador pula o separador', () => {
    expect(posicaoDoCursor('0981123 456', 4, '0981 123 456', true)).toBe(5);
  });
});

describe('comparações por dígitos', () => {
  it('cédula com e sem pontos é a mesma', () => {
    expect(chaveDoDocumento('1.234.567')).toBe(chaveDoDocumento('1234567'));
    expect(chaveDoDocumento(' a-123 ')).toBe('A123');
    expect(chaveDoDocumento('..-')).toBe('');
    expect(chaveDoDocumento(null)).toBe('');
  });

  it.each([
    ['0981 123 456', '0981123456'],
    ['(67) 99999-0000', '67999990000'],
    ['+595 981', '595981'],
    ['1.234.567', '1234567'],
    ['123456', '123456'],
  ])('busca "%s" compara os dígitos %s', (busca, digitos) => {
    expect(digitosDaBusca(busca)).toBe(digitos);
  });

  it.each(['', '   ', 'maria', 'maria 0981', 'A-123456', '.-()'])(
    'busca "%s" não compara por dígitos',
    (busca) => {
      expect(digitosDaBusca(busca)).toBe('');
    },
  );
});

describe('formatarDinheiro (só de tela)', () => {
  const casos: [string, string, string, string][] = [
    // digitado, Real, Dólar, Guarani
    ['1500', '1.500,00', '1.500,00', '1.500'],
    ['1500,5', '1.500,50', '1.500,50', '1500,5'],
    ['1.500', '1.500,00', '1.500,00', '1.500'],
    ['1.500,00', '1.500,00', '1.500,00', '1.500,00'],
    ['1500.00', '1.500,00', '1.500,00', '1500.00'],
    ['100.50', '100,50', '100,50', '100.50'],
    ['0', '0,00', '0,00', '0'],
    ['007', '7,00', '7,00', '7'],
    ['', '', '', ''],
    ['abc', 'abc', 'abc', 'abc'],
    ['-5', '-5', '-5', '-5'],
    ['1,234', '1,234', '1,234', '1,234'],
    ['999999999999', '999.999.999.999,00', '999.999.999.999,00', '999.999.999.999'],
    ['1000000000000', '1000000000000', '1000000000000', '1000000000000'],
  ];

  it.each(casos)('"%s" nas três moedas', (digitado, real, dolar, guarani) => {
    expect(formatarDinheiro(digitado, 'REAL')).toBe(real);
    expect(formatarDinheiro(digitado, 'DOLAR')).toBe(dolar);
    expect(formatarDinheiro(digitado, 'GUARANI')).toBe(guarani);
  });

  it.each(casos)('formatar e reler "%s" dá sempre o mesmo valor', (digitado) => {
    for (const moeda of ['REAL', 'DOLAR', 'GUARANI'] as const) {
      const um = formatarDinheiro(digitado, moeda);
      expect(formatarDinheiro(um, moeda)).toBe(um);
      // Mesmo número: "007" lido é "007.00" e a máscara mostra 7,00.
      const numero = (t: string) => lerReaisDigitados(t)?.replace(/^0+(?=\d)/, '');
      if (moeda !== 'GUARANI') expect(numero(um)).toBe(numero(digitado));
      const semZeros = (v: string | null) => v?.replace(/^0+(?=\d)/, '');
      expect(semZeros(lerValorNaMoeda(um, moeda))).toBe(semZeros(lerValorNaMoeda(digitado, moeda)));
    }
  });
});
