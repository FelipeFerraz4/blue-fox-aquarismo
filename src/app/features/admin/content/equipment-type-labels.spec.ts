import { readFileSync } from 'fs';
import { join } from 'path';

import { EQUIPMENT_TYPES } from './admin-content';

/** O rótulo do tipo vem de uma chave montada em tempo de execução, que o teste de chaves não enxerga. */
describe('equipment type labels', () => {
  it.each(['pt-BR', 'en', 'es'])('has a label for every equipment type in %s', (lang) => {
    const json = JSON.parse(readFileSync(join(process.cwd(), 'src/assets/i18n', `${lang}.json`), 'utf8')) as { EQUIPMENT_TYPE: Record<string, string> };
    for (const type of EQUIPMENT_TYPES) expect(json.EQUIPMENT_TYPE[type]).toBeTruthy();
  });
});
