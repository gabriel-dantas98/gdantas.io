import assert from 'node:assert/strict';
import test from 'node:test';

import { initialLocaleRedirect, isLocaleNeutralPath, withLocale } from '../lib/i18n';

const en = { storedLang: null, browserLanguage: 'en-US' };
const pt = { storedLang: null, browserLanguage: 'pt-BR' };

test('withLocale leaves shortener and error routes unprefixed', () => {
	assert.equal(withLocale('/go', 'en'), '/go');
	assert.equal(withLocale('/go/', 'en'), '/go/');
	assert.equal(withLocale('/go/gh', 'en'), '/go/gh');
	assert.equal(withLocale('/go/talks?utm=1#row', 'en'), '/go/talks?utm=1#row');
	assert.equal(withLocale('/en/go', 'en'), '/go');
	assert.equal(withLocale('/en/go/gh', 'pt'), '/go/gh');
	assert.equal(withLocale('/error', 'en'), '/error');
	assert.equal(withLocale('/en/error?status=500', 'en'), '/error?status=500');
	assert.equal(isLocaleNeutralPath('/gopher'), false);
	assert.equal(isLocaleNeutralPath('/errors'), false);
	assert.equal(isLocaleNeutralPath('/go'), true);
	assert.equal(isLocaleNeutralPath('/en/go/'), true);
});

test('withLocale still mirrors real bilingual routes', () => {
	assert.equal(withLocale('/', 'en'), '/en');
	assert.equal(withLocale('/about', 'en'), '/en/about');
	assert.equal(withLocale('/cv', 'en'), '/en/cv');
	assert.equal(withLocale('/talks', 'en'), '/en/talks');
	assert.equal(withLocale('/talks/engenharia-navegavel', 'en'), '/en/talks/engenharia-navegavel');
	assert.equal(withLocale('/en/cv', 'pt'), '/cv');
	assert.equal(withLocale('/lab?x=1', 'en'), '/en/lab?x=1');
});

test('english first visit does not send /go or /error to a missing /en mirror', () => {
	assert.equal(initialLocaleRedirect('/go', en), null);
	assert.equal(initialLocaleRedirect('/go/gh', en), null);
	assert.equal(initialLocaleRedirect('/go/talks', en), null);
	assert.equal(initialLocaleRedirect('/error', en), null);
	assert.equal(initialLocaleRedirect('/error?status=502', en), null);
	assert.equal(initialLocaleRedirect('/en/go', en), '/go');
	assert.equal(initialLocaleRedirect('/en/go/gh', en), '/go/gh');
	assert.equal(initialLocaleRedirect('/en/error?status=500', en), '/error?status=500');
});

test('english first visit still mirrors pages that exist in both locales', () => {
	assert.equal(initialLocaleRedirect('/about', en), '/en/about');
	assert.equal(initialLocaleRedirect('/cv', en), '/en/cv');
	assert.equal(initialLocaleRedirect('/talks', en), '/en/talks');
	assert.equal(initialLocaleRedirect('/', en), '/en');
	assert.equal(initialLocaleRedirect('/en/talks', en), null);
	assert.equal(initialLocaleRedirect('/about', pt), null);
	assert.equal(
		initialLocaleRedirect('/about', { storedLang: 'pt', browserLanguage: 'en-US' }),
		null,
	);
	assert.equal(
		initialLocaleRedirect('/about', {
			storedLang: null,
			browserLanguage: 'en-US',
			storageAvailable: false,
		}),
		null,
	);
	assert.equal(
		initialLocaleRedirect('/en/go', {
			storedLang: null,
			browserLanguage: 'en-US',
			storageAvailable: false,
		}),
		'/go',
	);
});

test('home mantém a busca e a âncora ao trocar de idioma', () => {
	assert.equal(withLocale('/?ref=site#palco', 'en'), '/en?ref=site#palco');
	assert.equal(withLocale('/en?ref=site#palco', 'pt'), '/?ref=site#palco');
	assert.equal(withLocale('/en#oficina', 'en'), '/en#oficina');
	assert.equal(withLocale('/en/#oficina', 'pt'), '/#oficina');
	assert.equal(initialLocaleRedirect('/en#palco', en), null);
});
