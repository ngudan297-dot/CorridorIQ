import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLanguageEnglishName,
  getMessages,
  SUPPORTED_LANGUAGES,
  translateMode,
  translateStatus,
} from './i18n';

test('all 8 supported languages provide complete non-empty UI translations', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 8);
  for (const lang of SUPPORTED_LANGUAGES) {
    const m = getMessages(lang.code);
    assert.ok(m.topBar.exportGeoJSON.length > 0);
    assert.ok(m.rail.submitButton.length > 0);
    assert.ok(m.drawer.tabSummary.length > 0);
    assert.ok(m.chat.suggested1('Sintra', 2028).includes('2028'));
    assert.ok(translateStatus('operational', lang.code).length > 0);
    assert.ok(translateMode('rail', lang.code).length > 0);
    assert.ok(getLanguageEnglishName(lang.code).length > 0);
  }
});
