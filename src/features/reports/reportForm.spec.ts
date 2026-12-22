import type { InspectionResult } from '../../api/enums';
import {
  CONCLUSION_SIZE,
  EMPTY_REPORT_VALUES,
  firstReportError,
  NOTE_REQUIRED,
  NOTE_TOO_LONG,
  RESULT_REQUIRED,
  toReportBody,
  validateReport,
  type ReportFormValues,
} from './reportForm';

const CONCLUSION = 'Carro em bom estado geral, sem pendências.';

/** Um formulário válido; `change` troca o que o teste quer. */
function valid(change: (values: ReportFormValues) => void = () => {}) {
  const values: ReportFormValues = {
    items: {
      ENGINE: { result: 'OK', note: '' },
      BODYWORK_PAINT: { result: 'OK', note: '' },
      SUSPENSION_BRAKES: { result: 'OK', note: '' },
      DOCUMENTS: { result: 'OK', note: '' },
    },
    conclusion: CONCLUSION,
  };
  change(values);
  return values;
}

function engine(result: InspectionResult | null, note: string) {
  return valid((values) => {
    values.items.ENGINE = { result, note };
  });
}

describe('validateReport', () => {
  it('pede o resultado de um item sem escolha', () => {
    const errors = validateReport(EMPTY_REPORT_VALUES);

    expect(errors.items.ENGINE?.result).toBe(RESULT_REQUIRED);
  });

  it.each(['', '   '])(
    'pede a observação de um item em Atenção com %j',
    (note) => {
      expect(validateReport(engine('ATTENTION', note)).items.ENGINE?.note).toBe(
        NOTE_REQUIRED,
      );
    },
  );

  it('pede a observação de um item em Problema sem texto', () => {
    expect(validateReport(engine('PROBLEM', '')).items.ENGINE?.note).toBe(
      NOTE_REQUIRED,
    );
  });

  it('aceita um item em OK sem observação', () => {
    expect(validateReport(engine('OK', ''))).toEqual({ items: {} });
  });

  it('aceita um item em OK com só espaços na observação', () => {
    expect(validateReport(engine('OK', '   '))).toEqual({ items: {} });
  });

  it('aceita uma observação de 500 caracteres', () => {
    expect(validateReport(engine('ATTENTION', 'a'.repeat(500)))).toEqual({
      items: {},
    });
  });

  it('recusa uma observação de 501 caracteres', () => {
    expect(
      validateReport(engine('ATTENTION', 'a'.repeat(501))).items.ENGINE?.note,
    ).toBe(NOTE_TOO_LONG);
  });

  it('recusa uma observação de 501 caracteres também em OK', () => {
    expect(
      validateReport(engine('OK', 'a'.repeat(501))).items.ENGINE?.note,
    ).toBe(NOTE_TOO_LONG);
  });

  it('conta emoji como 1: 500 emojis passam', () => {
    expect(validateReport(engine('ATTENTION', '😀'.repeat(500)))).toEqual({
      items: {},
    });
  });

  it('conta o seletor de variação: 499 letras e um coração com seletor são 501', () => {
    const note = `${'a'.repeat(499)}\u2764\uFE0F`;

    expect(validateReport(engine('ATTENTION', note)).items.ENGINE?.note).toBe(
      NOTE_TOO_LONG,
    );
  });

  it('conta depois do trim: 500 letras com espaços nas pontas passam', () => {
    expect(
      validateReport(engine('ATTENTION', `  ${'a'.repeat(500)}  `)),
    ).toEqual({ items: {} });
  });

  it.each([
    [19, true],
    [20, false],
    [2000, false],
    [2001, true],
  ])('o parecer de %i caracteres tem erro: %s', (size, hasError) => {
    const values = valid((v) => {
      v.conclusion = 'a'.repeat(size);
    });

    expect(validateReport(values).conclusion).toBe(
      hasError ? CONCLUSION_SIZE : undefined,
    );
  });

  it('recusa um parecer só de espaços', () => {
    const values = valid((v) => {
      v.conclusion = ' '.repeat(30);
    });

    expect(validateReport(values).conclusion).toBe(CONCLUSION_SIZE);
  });

  it('aceita um parecer de 20 caracteres com espaços nas pontas', () => {
    const values = valid((v) => {
      v.conclusion = `  ${'a'.repeat(20)}  `;
    });

    expect(validateReport(values).conclusion).toBeUndefined();
  });
});

describe('firstReportError', () => {
  it('começa pelo resultado do primeiro item', () => {
    const errors = validateReport(EMPTY_REPORT_VALUES);

    expect(firstReportError(errors)).toEqual({
      field: 'result',
      item: 'ENGINE',
    });
  });

  it('põe a observação de um item antes do resultado do item seguinte', () => {
    const values = valid((v) => {
      v.items.ENGINE = { result: 'PROBLEM', note: '' };
      v.items.BODYWORK_PAINT = { result: null, note: '' };
    });

    expect(firstReportError(validateReport(values))).toEqual({
      field: 'note',
      item: 'ENGINE',
    });
  });

  it('deixa o parecer por último', () => {
    const values = valid((v) => {
      v.conclusion = '';
    });

    expect(firstReportError(validateReport(values))).toEqual({
      field: 'conclusion',
    });
  });
});

describe('toReportBody', () => {
  it('manda os itens na ordem do contrato, com os textos sem as pontas', () => {
    const values = valid((v) => {
      v.items.DOCUMENTS = { result: 'PROBLEM', note: '  CRLV vencido  ' };
      v.items.ENGINE = { result: 'ATTENTION', note: ' Ruído ' };
    });

    expect(toReportBody(values).items.map(({ item }) => item)).toEqual([
      'ENGINE',
      'BODYWORK_PAINT',
      'SUSPENSION_BRAKES',
      'DOCUMENTS',
    ]);
  });

  it('omite a observação vazia e nunca manda null', () => {
    const body = toReportBody(
      valid((v) => {
        v.items.ENGINE = { result: 'OK', note: '   ' };
      }),
    );

    expect(body.items[0]).toEqual({ item: 'ENGINE', result: 'OK' });
    expect(JSON.stringify(body)).not.toContain('null');
  });

  it('manda a observação sem as pontas', () => {
    const body = toReportBody(engine('ATTENTION', '  Ruído na partida  '));

    expect(body.items[0]).toEqual({
      item: 'ENGINE',
      result: 'ATTENTION',
      note: 'Ruído na partida',
    });
  });

  it('manda o parecer sem as pontas', () => {
    const body = toReportBody(
      valid((v) => {
        v.conclusion = `  ${CONCLUSION}  `;
      }),
    );

    expect(body.conclusion).toBe(CONCLUSION);
  });
});
