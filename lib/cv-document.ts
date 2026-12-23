import { CV_PROFILES, type CvTextSegment } from '~/lib/cv';
import type { Locale } from '~/lib/i18n';

// Versão do CV pra ATS: coluna única, títulos de seção convencionais e cada
// cargo ou curso colado na própria data. O `yarn cv:pdf` imprime este HTML em
// public/. A página /cv tem visual próprio e não usa este arquivo.

export const CV_NAME = 'Gabriel Dantas Gomes';

export const CV_DOCUMENT_SECTIONS = {
	pt: {
		summary: 'Resumo',
		experience: 'Experiência profissional',
		education: 'Formação acadêmica',
		skills: 'Habilidades',
		certifications: 'Certificações',
		languages: 'Idiomas',
		talks: 'Palestras',
	},
	en: {
		summary: 'Summary',
		experience: 'Work Experience',
		education: 'Education',
		skills: 'Skills',
		certifications: 'Certifications',
		languages: 'Languages',
		talks: 'Talks',
	},
} as const;

// Arial e Liberation Sans têm as mesmas métricas: a quebra de linha não muda
// entre macOS e Linux, e as duas entram no PDF como TrueType, não Type 3.
const STYLE = `
	@page { size: A4; margin: 10mm 15mm; }
	* { box-sizing: border-box; margin: 0; padding: 0; }
	body { font: 9pt/1.25 Arial, 'Liberation Sans', sans-serif; color: #111; }
	a { color: inherit; text-decoration: none; }
	h1 { font-size: 18pt; line-height: 1.15; }
	h2 {
		font-size: 10.5pt; margin: 6pt 0 2.5pt; padding-bottom: 1.5pt;
		border-bottom: 0.75pt solid #999; break-after: avoid;
	}
	h3 { font-size: 9pt; break-after: avoid; }
	.headline { font-weight: bold; margin: 1pt 0 2pt; }
	.entry { break-inside: avoid; margin-bottom: 3pt; }
	ul { padding-left: 11pt; }
`;

function escapeHtml(value: string) {
	return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function segments(value: CvTextSegment[]) {
	return value
		.map(({ text, strong }) =>
			strong ? `<strong>${escapeHtml(text)}</strong>` : escapeHtml(text),
		)
		.join('');
}

/** Campos na mesma linha, na ordem dada. Ignora os vazios. */
function row(...fields: Array<string | undefined>) {
	return `<p>${fields.filter(Boolean).map(escapeHtml).join(' | ')}</p>`;
}

function list(items: string[]) {
	return `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
}

export function renderCvDocument(locale: Locale) {
	const profile = CV_PROFILES[locale];
	const labels = CV_DOCUMENT_SECTIONS[locale];

	// O endereço aparece por extenso: quem lê só o texto não vê o link.
	const contacts = profile.contacts.map(({ href }) => {
		const label = href.replace(/^mailto:|^https:\/\/(www\.)?/, '');
		return `<a href="${href}">${escapeHtml(label)}</a>`;
	});

	const experience = profile.experience.flatMap((company) =>
		company.roles.map(
			(role) => `<div class="entry">
				<h3>${escapeHtml(role.title)}</h3>
				${row(company.name, role.period, role.location)}
				${list(role.items ? role.items.map(segments) : [escapeHtml(role.line)])}
			</div>`,
		),
	);

	const education = profile.education.map(
		(edu) => `<div class="entry">
			<h3>${escapeHtml(edu.degree)}</h3>
			${row(edu.school, edu.badge ? `${edu.period} (${edu.badge})` : edu.period, edu.note)}
		</div>`,
	);

	const skills = profile.skills.map(
		({ label, values }) =>
			`<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(values.join(', '))}</p>`,
	);

	const talks = profile.talks.map(({ title, event, date }) => row(title, event, date));

	const section = (label: string, body: string[]) =>
		`<section><h2>${label}</h2>${body.join('\n')}</section>`;

	return `<!doctype html>
<html lang="${locale === 'pt' ? 'pt-BR' : 'en'}">
<head>
<meta charset="utf-8">
<title>${CV_NAME} - CV</title>
<style>${STYLE}</style>
</head>
<body>
<header>
<h1>${CV_NAME}</h1>
<p class="headline">${escapeHtml(profile.title)}</p>
<p>${[escapeHtml(profile.location), ...contacts].join(' | ')}</p>
</header>
${section(labels.summary, [`<p>${segments(profile.summary)}</p>`])}
${section(labels.experience, experience)}
${section(labels.education, education)}
${section(labels.skills, skills)}
${section(labels.certifications, [`<p>${escapeHtml(profile.credentials)}</p>`])}
${section(labels.languages, [`<p>${escapeHtml(profile.languages)}</p>`])}
${section(labels.talks, talks)}
</body>
</html>`;
}
