import React, { useEffect, useState } from 'react';

import { OP, OperatorPage, useReveal } from '~/components/Operator';
import { LabCardinality } from '~/components/Lab/Cardinality';
import { LabErrorBudget } from '~/components/Lab/ErrorBudget';
import { LabLatency } from '~/components/Lab/Latency';
import { eyebrow } from '~/components/Lab/ui';
import { I18nProvider, useT } from '~/lib/i18n';

export function LabPage({ locale = 'pt' }: { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<LabPageInner />
		</I18nProvider>
	);
}

const ANCHORS = ['slo', 'latencia', 'cardinalidade'];
const PERMS = ['-rw-r--r--', '-rwxr-xr-x', '-rw-r--r--'];

function LabPageInner() {
	const t = useT();
	const heroRef = useReveal({ stagger: 0.09, y: 22 });
	const [reduced, setReduced] = useState(false);
	useEffect(() => {
		if (typeof window.matchMedia !== 'function') return;
		setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	}, []);

	return (
		<OperatorPage title={t('lab.seo.title')} description={t('lab.seo.description')} active="/lab">
			<header className="lab-hero">
				<div ref={heroRef}>
					<h1
						style={{
							fontFamily: OP.font,
							fontStretch: '75%',
							fontWeight: 600,
							fontSize: OP.h1,
							lineHeight: 0.95,
							letterSpacing: '-0.04em',
							color: OP.fg,
							margin: 0,
							overflowWrap: 'anywhere',
						}}>
						{t('lab.hero.titleLead')} <span style={{ color: OP.amber }}>{t('lab.hero.titleEm')}</span>
						<br />
						<span style={{ color: OP.dim }}>{t('lab.hero.titleTail')}</span>
					</h1>
					<p
						style={{
							fontFamily: OP.sans,
							fontSize: 18,
							lineHeight: 1.6,
							color: OP.dim,
							maxWidth: 600,
							margin: '28px 0 0',
						}}>
						{t('lab.hero.lede')}
					</p>
					{reduced && (
						<div style={{ ...eyebrow, fontSize: 12, marginTop: 18, letterSpacing: '.04em' }}>
							# {t('lab.common.reduced')}
						</div>
					)}
				</div>
				<nav aria-label="lab" className="lab-ls">
					<div style={{ color: OP.ok }}>
						gd@platform<span style={{ color: OP.dim }}>:</span>
						<span style={{ color: OP.amber }}>~</span>
						<span style={{ color: OP.dim }}>$</span>{' '}
						<span style={{ color: OP.fg }}>{t('lab.hero.eyebrow').replace(/^\$ /, '')}</span>
					</div>
					{ANCHORS.map((id, i) => {
						const name = t(`lab.hero.index[${i}]`);
						const dir = name.endsWith('/');
						return (
							<a key={id} href={`#${id}`} className="lab-ls-row">
								<span style={{ color: OP.dim2 }}>{PERMS[i]}</span>
								<span style={{ color: OP.dim2 }}>gd</span>
								<span className="lab-ls-name" style={{ color: dir ? OP.amber : OP.fg }}>
									{name}
								</span>
							</a>
						);
					})}
				</nav>
			</header>

			<LabErrorBudget />
			<LabLatency />
			<LabCardinality />

			<style jsx>{`
				.lab-hero {
					display: grid;
					grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
					gap: 56px;
					align-items: end;
					padding: 64px 0 88px;
				}
				.lab-ls {
					font-family: ${OP.font};
					font-size: 13px;
					line-height: 1.9;
					padding: 20px 22px;
					border-left: 2px solid ${OP.amber};
					background: ${OP.bg2};
				}
				.lab-ls-row {
					display: grid;
					grid-template-columns: auto auto 1fr;
					gap: 14px;
					text-decoration: none;
				}
				.lab-ls-row:hover .lab-ls-name,
				.lab-ls-row:focus-visible .lab-ls-name {
					text-decoration: underline;
					text-underline-offset: 4px;
				}
				@media (max-width: 860px) {
					.lab-hero {
						grid-template-columns: minmax(0, 1fr);
						gap: 36px;
						padding: 24px 0 56px;
					}
				}
			`}</style>
		</OperatorPage>
	);
}
