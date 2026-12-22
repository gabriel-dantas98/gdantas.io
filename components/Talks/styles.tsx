import React from 'react';

import { OP } from '~/components/Operator';

// CSS das páginas de talk (/talks e /talks/[slug]). Classes com prefixo
// `tk-`. Só transform/opacity animam; reduced-motion desliga o resto.

export function TalksStyles() {
	return (
		<style jsx global>{`
			/* o coverflow sangra até a borda da janela; clip (não hidden) mantém o sticky */
			html,
			body {
				overflow-x: clip;
			}
			.tk-h1 {
				font-family: ${OP.font};
				font-stretch: 75%;
				font-weight: 600;
				font-size: ${OP.h1};
				line-height: 0.96;
				letter-spacing: -0.03em;
				color: ${OP.fg};
				margin: 18px 0 0;
				max-width: 14ch;
			}
			.tk-h2 {
				font-family: ${OP.font};
				font-stretch: 87.5%;
				font-weight: 600;
				font-size: ${OP.h2};
				line-height: 1.02;
				letter-spacing: -0.02em;
				color: ${OP.fg};
				margin: 12px 0 0;
			}
			.tk-lede {
				font-family: ${OP.sans};
				font-size: 17px;
				line-height: 1.6;
				color: ${OP.dim};
				max-width: 62ch;
				margin: 20px 0 0;
			}
			.tk-hero {
				display: grid;
				grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
				gap: 40px;
				align-items: end;
			}
			.tk-stats {
				display: grid;
				grid-template-columns: repeat(2, minmax(0, 1fr));
				border-top: 1px solid ${OP.rule2};
			}
			.tk-stats > div {
				padding: 16px 0 14px;
				border-bottom: 1px solid ${OP.rule};
			}
			.tk-stats b {
				display: block;
				font-family: ${OP.font};
				font-stretch: 75%;
				font-size: 44px;
				font-weight: 600;
				line-height: 1;
				color: ${OP.fg};
			}
			.tk-stats span {
				font-family: ${OP.font};
				font-size: 11px;
				letter-spacing: 0.12em;
				color: ${OP.dim2};
			}
			.tk-live-dot {
				display: inline-block;
				width: 7px;
				height: 7px;
				border-radius: 99px;
				background: currentColor;
				animation: tk-pulse 1.6s ease-in-out infinite;
			}
			@keyframes tk-pulse {
				50% {
					opacity: 0.25;
				}
			}

			/* botões e chips */
			.tk-btn {
				display: inline-flex;
				align-items: center;
				font-family: ${OP.font};
				font-size: 12px;
				letter-spacing: 0.06em;
				color: ${OP.fg};
				background: transparent;
				border: 1px solid ${OP.rule2};
				padding: 9px 14px;
				text-decoration: none;
				cursor: pointer;
				transition: border-color 120ms ease, color 120ms ease;
			}
			.tk-btn:hover {
				border-color: ${OP.amber};
				color: ${OP.amber};
			}
			.tk-btn-primary {
				color: ${OP.bg};
				background: ${OP.amber};
				border-color: ${OP.amber};
				font-weight: 500;
			}
			.tk-btn-primary:hover {
				color: ${OP.bg};
				background: ${OP.amberHi};
			}
			.tk-btn:focus-visible,
			.tk-chip:focus-visible,
			.tk-arrow:focus-visible,
			.tk-city:focus-visible,
			.tk-years button:focus-visible,
			.tk-city-talks a:focus-visible,
			.tk-link:focus-visible {
				outline: 2px solid ${OP.amber};
				outline-offset: 2px;
			}
			.tk-link {
				background: none;
				border: 0;
				padding: 0;
				font-family: ${OP.font};
				font-size: 12px;
				color: ${OP.amber};
				cursor: pointer;
				text-decoration: underline;
				text-underline-offset: 3px;
			}
			.tk-moments {
				margin-top: 32px;
			}
			.tk-moments .tk-link {
				display: grid;
				grid-template-columns: 8ch 1fr auto;
				gap: 12px;
				align-items: center;
				min-height: 48px;
				padding: 12px 0;
				border-bottom: 1px solid ${OP.rule2};
				color: ${OP.fg};
				font: 16px/1.45 ${OP.sans};
				text-decoration: none;
			}
			.tk-moments .tk-link span {
				color: ${OP.amber};
				font: 12px ${OP.font};
			}
			.tk-moments .tk-link:hover {
				color: ${OP.amber};
			}
			.tk-chip {
				font-family: ${OP.font};
				font-size: 11px;
				letter-spacing: 0.06em;
				color: ${OP.dim};
				background: transparent;
				border: 1px solid ${OP.rule2};
				padding: 5px 10px;
				cursor: pointer;
				white-space: nowrap;
			}
			.tk-chip:hover {
				color: ${OP.fg};
				border-color: ${OP.dim2};
			}
			.tk-chip[aria-pressed='true'] {
				color: ${OP.fg};
				border-color: ${OP.fg};
			}
			.tk-chip-x {
				margin-left: 10px;
				color: ${OP.fg};
				border-color: ${OP.amber};
			}
			.tk-theme {
				font-family: ${OP.font};
				font-size: 11px;
				color: ${OP.dim2};
			}
			.tk-caption {
				font-family: ${OP.font};
				font-size: 11px;
				letter-spacing: 0.08em;
				color: ${OP.dim2};
				margin-top: 8px;
			}
			.tk-onair {
				display: inline-flex;
				align-items: center;
				gap: 8px;
				font-family: ${OP.font};
				font-size: 11px;
				letter-spacing: 0.14em;
				text-transform: uppercase;
				color: ${OP.bg};
				background: ${OP.amber};
				padding: 3px 9px;
			}

			/* bento do destaque */
			.tk-bento {
				margin-top: 64px;
				display: grid;
				grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) minmax(0, 0.9fr);
				grid-template-areas:
					'main main side'
					'label label side'
					'a a b';
				gap: 20px 28px;
			}
			.tk-bento-main {
				grid-area: main;
				min-width: 0;
			}
			.tk-bento-main .op-pp {
				margin-top: 0 !important;
			}
			.tk-bento-hint {
				font-family: ${OP.font};
				font-size: 11px;
				letter-spacing: 0.1em;
				color: ${OP.codeDim};
				margin-top: 10px;
			}
			.tk-bento-side {
				grid-area: side;
				min-width: 0;
			}
			.tk-bento-event {
				font-family: ${OP.font};
				font-stretch: 87.5%;
				font-size: 28px;
				font-weight: 600;
				line-height: 1.1;
				color: ${OP.fg};
				margin-top: 16px;
			}
			.tk-bento-desc {
				font-family: ${OP.sans};
				font-size: 15px;
				line-height: 1.6;
				color: ${OP.dim};
				margin: 14px 0 0;
			}
			.tk-bento-label {
				font-family: ${OP.font};
				font-size: 12px;
				letter-spacing: 0.14em;
				color: ${OP.dim2};
				display: flex;
				align-items: center;
				gap: 14px;
				margin-top: 12px;
			}
			.tk-bento-label::after {
				content: '';
				flex: 1;
				height: 1px;
				background: ${OP.rule2};
			}
			.tk-tile {
				display: block;
				text-decoration: none;
				color: ${OP.fg};
				min-width: 0;
				align-self: start;
			}
			.tk-tile-a {
				grid-area: a;
			}
			.tk-tile-b {
				grid-area: b;
			}
			.tk-tile:focus-visible {
				outline: 2px solid ${OP.amber};
				outline-offset: 3px;
			}
			.tk-tile-event {
				font-family: ${OP.font};
				font-stretch: 87.5%;
				font-size: 20px;
				font-weight: 600;
				margin-top: 14px;
			}
			.tk-tile-title {
				font-family: ${OP.font};
				font-size: 13px;
				line-height: 1.4;
				color: ${OP.codeFg};
				margin-top: 6px;
				display: -webkit-box;
				-webkit-line-clamp: 2;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}
			.tk-tile-meta {
				font-family: ${OP.font};
				font-size: 11px;
				color: ${OP.dim2};
				margin-top: 6px;
			}

			/* coverflow */
			.tk-rail-head {
				display: flex;
				justify-content: space-between;
				align-items: flex-end;
				gap: 20px;
				flex-wrap: wrap;
			}
			.tk-rail-hint {
				font-family: ${OP.font};
				font-size: 11px;
				color: ${OP.dim2};
				margin-right: 8px;
			}
			.tk-arrow {
				width: 42px;
				height: 42px;
				font-family: ${OP.font};
				font-size: 16px;
				color: ${OP.fg};
				background: transparent;
				border: 1px solid ${OP.rule2};
				cursor: pointer;
			}
			.tk-arrow:hover:not(:disabled) {
				border-color: ${OP.amber};
				color: ${OP.amber};
			}
			.tk-arrow:disabled {
				opacity: 0.3;
				cursor: default;
			}
			.tk-rail {
				margin: 36px calc(50% - 50vw) 0;
				padding: 36px calc(50vw - clamp(240px, 30vw, 400px) / 2) 40px;
				display: flex;
				gap: 4px;
				overflow-x: auto;
				scroll-snap-type: x mandatory;
				scrollbar-width: none;
				cursor: grab;
				user-select: none;
			}
			.tk-rail::-webkit-scrollbar {
				display: none;
			}
			.tk-rail.is-dragging {
				cursor: grabbing;
				scroll-snap-type: none;
			}
			.tk-rail-item {
				flex: 0 0 clamp(240px, 30vw, 400px);
				scroll-snap-align: center;
				position: relative;
			}
			.tk-rail-card {
				transform-origin: center center;
				transition: opacity 200ms ease;
				will-change: transform;
			}
			.tk-rail-card a {
				display: block;
				box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
			}
			.tk-rail-item[data-center] .tk-rail-card a {
				outline: 1px solid ${OP.amberLine};
			}
			.tk-rail-card a:focus-visible {
				outline: 2px solid ${OP.amber};
				outline-offset: 3px;
			}
			.tk-rail-caption {
				display: flex;
				flex-wrap: wrap;
				gap: 8px 18px;
				align-items: baseline;
				justify-content: center;
				text-align: center;
				font-family: ${OP.font};
				font-size: 12px;
				max-width: 820px;
				margin: 0 auto;
				min-height: 48px;
			}
			.tk-rail-caption-event {
				color: ${OP.fg};
				font-weight: 600;
			}
			.tk-rail-caption-title {
				color: ${OP.dim};
			}

			/* catálogo */
			.tk-toolbar {
				margin-top: 28px;
				display: grid;
				gap: 12px;
			}
			.tk-search {
				display: flex;
				align-items: center;
				gap: 12px;
				border: 1px solid ${OP.rule2};
				background: ${OP.bg2};
				padding: 0 16px;
				font-family: ${OP.font};
				font-size: 14px;
			}
			.tk-search:focus-within {
				border-color: ${OP.amber};
			}
			.tk-search input {
				flex: 1;
				min-width: 0;
				background: transparent;
				border: 0;
				outline: none;
				color: ${OP.fg};
				font: inherit;
				padding: 16px 0;
			}
			.tk-search input::placeholder {
				color: ${OP.codeDim};
			}
			.tk-search kbd {
				font-family: ${OP.font};
				font-size: 11px;
				color: ${OP.dim2};
				border: 1px solid ${OP.rule2};
				padding: 1px 7px;
			}
			.tk-filter-row {
				display: flex;
				align-items: center;
				gap: 6px;
				overflow-x: auto;
				scrollbar-width: none;
			}
			.tk-filter-label {
				font-family: ${OP.font};
				font-size: 11px;
				letter-spacing: 0.12em;
				color: ${OP.codeDim};
				width: 64px;
				flex-shrink: 0;
			}
			.tk-status {
				display: flex;
				align-items: center;
				gap: 16px;
				flex-wrap: wrap;
				font-family: ${OP.font};
				font-size: 12px;
				margin-top: 6px;
			}
			.tk-keys {
				margin-left: auto;
				color: ${OP.codeDim};
				font-size: 11px;
			}
			.tk-catalog {
				margin-top: 24px;
				display: grid;
				grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
				gap: 40px;
				align-items: start;
			}
			.tk-panel-col {
				position: sticky;
				top: 92px;
			}
			.tk-group + .tk-group {
				margin-top: 28px;
			}
			.tk-group-head {
				display: flex;
				align-items: center;
				gap: 14px;
				font-family: ${OP.font};
				font-stretch: 75%;
				font-size: 28px;
				font-weight: 600;
				color: ${OP.amber};
				margin-bottom: 4px;
			}
			.tk-group-head > span:last-child {
				font-size: 12px;
				font-stretch: 100%;
			}
			.tk-group-rule {
				flex: 1;
				height: 1px;
				background: ${OP.rule2};
			}
			.tk-row-wrap {
				position: relative;
				border-bottom: 1px solid ${OP.rule};
			}
			.tk-row {
				display: grid;
				grid-template-columns: 132px minmax(0, 1fr) auto;
				gap: 18px;
				align-items: center;
				padding: 14px 8px;
				color: ${OP.fg};
				text-decoration: none;
				outline: none;
				transition: background 120ms ease;
			}
			.tk-row-wrap[data-focus] .tk-row {
				background: ${OP.bg2};
			}
			.tk-row:focus-visible {
				box-shadow: inset 2px 0 0 ${OP.amber};
			}
			.tk-row-cover {
				width: 132px;
			}
			.tk-row-cover img {
				transition: transform 300ms ease;
			}
			.tk-row-wrap[data-focus] .tk-row-cover img {
				transform: scale(1.05);
			}
			.tk-row-main {
				display: grid;
				gap: 4px;
				min-width: 0;
			}
			.tk-row-event {
				font-family: ${OP.font};
				font-size: 15px;
				font-weight: 600;
				color: ${OP.fg};
			}
			.tk-row-city {
				font-weight: 400;
				font-size: 11px;
				color: ${OP.dim2};
			}
			.tk-row-title {
				font-family: ${OP.sans};
				font-size: 14px;
				line-height: 1.45;
				color: ${OP.dim};
				display: -webkit-box;
				-webkit-line-clamp: 2;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}
			.tk-row-themes {
				display: flex;
				flex-wrap: wrap;
				gap: 10px;
				font-family: ${OP.font};
				font-size: 10px;
				color: ${OP.codeDim};
			}
			.tk-row-peek {
				position: absolute;
				right: 8px;
				bottom: 12px;
				font-family: ${OP.font};
				font-size: 11px;
				color: ${OP.amber};
				background: ${OP.bg};
				border: 1px solid ${OP.amberLine};
				padding: 3px 8px;
				cursor: pointer;
				opacity: 0;
				transition: opacity 120ms ease;
			}
			.tk-row-wrap:hover .tk-row-peek,
			.tk-row-wrap[data-focus] .tk-row-peek {
				opacity: 1;
			}
			.tk-empty {
				border: 1px dashed ${OP.rule2};
				padding: 40px 28px;
				font-family: ${OP.sans};
				font-size: 15px;
				color: ${OP.dim};
				background-image: radial-gradient(${OP.dotGrid} 1px, transparent 1px);
				background-size: 16px 16px;
			}
			.tk-panel-cover {
				box-shadow: 0 30px 70px rgba(0, 0, 0, 0.5);
			}
			.tk-panel-play {
				position: absolute;
				right: 14px;
				bottom: 14px;
				width: 52px;
				height: 52px;
				border-radius: 99px;
				border: 0;
				background: ${OP.amber};
				color: ${OP.bg};
				font-size: 16px;
				cursor: pointer;
				z-index: 2;
				transition: transform 160ms ease;
			}
			.tk-panel-play:hover {
				transform: scale(1.08);
			}
			.tk-panel-event {
				font-family: ${OP.font};
				font-stretch: 87.5%;
				font-size: 22px;
				font-weight: 600;
				color: ${OP.fg};
				margin-top: 14px;
			}
			.tk-panel-desc {
				font-family: ${OP.sans};
				font-size: 14px;
				line-height: 1.6;
				color: ${OP.dim};
				margin: 10px 0 0;
				display: -webkit-box;
				-webkit-line-clamp: 4;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}

			/* Palestras por cidade */
			.tk-places {
				margin-top: 112px;
				scroll-margin-top: 80px;
			}
			.tk-years {
				display: flex;
				align-items: center;
				flex-wrap: wrap;
				gap: 4px 20px;
				margin: 24px 0 32px;
				border-bottom: 1px solid ${OP.rule2};
			}
			.tk-years button, .tk-city {
				cursor: pointer;
				background: transparent;
				font: 13px ${OP.font};
				color: ${OP.dim};
				border: 0;
				min-height: 44px;
				padding: 8px 0;
			}
			.tk-years button {
				border-bottom: 2px solid transparent;
			}
			.tk-years .tk-play {
				margin-left: auto;
				color: ${OP.amber};
			}
			.tk-years button:hover, .tk-city:hover {
				color: ${OP.fg};
			}
			.tk-years button[aria-pressed='true'] {
				color: ${OP.amber};
				border-color: currentColor;
			}
			.tk-locations {
				display: grid;
				grid-template-columns: minmax(190px, 1fr) minmax(0, 2.2fr);
				gap: 6%;
				align-items: start;
			}
			.tk-city {
				display: flex;
				align-items: center;
				justify-content: space-between;
				width: 100%;
				min-height: 52px;
				font-size: 15px;
				border-bottom: 1px solid ${OP.rule};
			}
			.tk-city[aria-pressed='true'] {
				color: ${OP.amber};
				font-weight: 600;
			}
			.tk-city-talks h3 {
				font: 600 22px ${OP.font};
				margin: 8px 0;
				color: ${OP.fg};
			}
			.tk-city-talks h3 span {
				color: ${OP.dim2};
				font-weight: 400;
			}
			.tk-city-talks ul {
				list-style: none;
				margin: 0 0 16px;
				padding: 0;
			}
			.tk-city-talks a {
				display: grid;
				grid-template-columns: minmax(0, 1fr) auto;
				align-items: center;
				gap: 6px 20px;
				padding: 18px 0;
				border-bottom: 1px solid ${OP.rule};
				color: ${OP.fg};
				font: 600 19px/1.35 ${OP.sans};
				text-decoration: none;
				overflow-wrap: anywhere;
			}
			.tk-city-talks a:hover {
				color: ${OP.amberHi};
			}
			.tk-city-talks small {
				grid-column: 1 / -1;
				font: 12px/1.5 ${OP.font};
				color: ${OP.dim};
			}
			@media (max-width: 760px) {
				.tk-years {
					gap: 0 14px;
					margin: 16px 0;
				}
				.tk-years .tk-play {
					margin-left: 0;
				}
				.tk-locations {
					grid-template-columns: minmax(0, 1fr);
					gap: 20px;
				}
				.tk-cities {
					display: flex;
					flex-wrap: wrap;
					gap: 0 16px;
				}
				.tk-city {
					width: auto;
					gap: 8px;
					font-size: 13px;
					min-height: 44px;
				}
				.tk-city-talks a {
					grid-template-columns: minmax(0, 1fr);
					justify-items: start;
					font-size: 18px;
				}
			}

			/* página da talk */
			.tk-stage {
				display: grid;
				grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr);
				gap: 36px;
				margin-top: 28px;
				align-items: start;
			}
			.tk-stage .op-pp {
				margin-top: 0 !important;
			}
			.tk-specs {
				border-top: 1px solid ${OP.rule2};
				font-family: ${OP.font};
				font-size: 13px;
			}
			.tk-specs > div {
				display: grid;
				grid-template-columns: 84px minmax(0, 1fr);
				gap: 12px;
				padding: 10px 0;
				border-bottom: 1px solid ${OP.rule};
			}
			.tk-specs dt {
				color: ${OP.codeDim};
			}
			.tk-specs dd {
				margin: 0;
				color: ${OP.fg};
			}
			.tk-neighbors {
				margin-top: 64px;
				display: grid;
				grid-template-columns: 1fr 1fr;
				gap: 20px;
			}
			.tk-neighbor {
				display: grid;
				grid-template-columns: 160px minmax(0, 1fr);
				gap: 16px;
				align-items: center;
				text-decoration: none;
				color: ${OP.fg};
				border-top: 1px solid ${OP.rule2};
				padding-top: 16px;
			}
			.tk-neighbor-next {
				grid-template-columns: minmax(0, 1fr) 160px;
				text-align: right;
			}
			.tk-neighbor small {
				display: block;
				font-family: ${OP.font};
				font-size: 11px;
				letter-spacing: 0.12em;
				color: ${OP.amber};
			}
			.tk-neighbor b {
				display: block;
				font-family: ${OP.font};
				font-size: 16px;
				margin-top: 6px;
			}
			.tk-neighbor span {
				display: block;
				font-family: ${OP.sans};
				font-size: 13px;
				color: ${OP.dim};
				margin-top: 4px;
				display: -webkit-box;
				-webkit-line-clamp: 2;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}
			.tk-neighbor:focus-visible {
				outline: 2px solid ${OP.amber};
				outline-offset: 4px;
			}
			.tk-related {
				margin-top: 24px;
				display: grid;
				grid-template-columns: 1.4fr 1fr 1fr;
				gap: 20px;
				align-items: start;
			}

			@media (max-width: 1080px) {
				.tk-bento {
					grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
					grid-template-areas:
						'main main'
						'side side'
						'label label'
						'a b';
				}
				.tk-bento-side {
					display: grid;
					grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
					gap: 0 24px;
				}
				.tk-bento-side > figure {
					grid-row: span 6;
				}
			}
			@media (max-width: 980px) {
				.tk-hero,
				.tk-catalog,
				.tk-stage {
					grid-template-columns: minmax(0, 1fr);
				}
				.tk-panel-col {
					display: none;
				}
				.tk-keys {
					display: none;
				}
			}
			@media (max-width: 760px) {
				.tk-bento {
					grid-template-columns: minmax(0, 1fr);
					grid-template-areas: 'main' 'side' 'label' 'a' 'b';
				}
				.tk-bento-side {
					display: block;
				}
				.tk-row {
					grid-template-columns: 96px minmax(0, 1fr);
					gap: 14px;
				}
				.tk-row-cover {
					width: 96px;
				}
				.tk-row-format {
					display: none;
				}
				.tk-row-peek {
					display: none;
				}
				.tk-neighbors,
				.tk-related {
					grid-template-columns: minmax(0, 1fr);
				}
				.tk-neighbor,
				.tk-neighbor-next {
					grid-template-columns: 112px minmax(0, 1fr);
					text-align: left;
				}
				.tk-neighbor-next > :first-child {
					order: 2;
				}
				.tk-rail-hint,
				.tk-search kbd {
					display: none;
				}
			}
			@media (prefers-reduced-motion: reduce) {
				.tk-live-dot {
					animation: none;
				}
				.tk-row-cover img,
				.tk-panel-play {
					transition: none;
				}
			}
		`}</style>
	);
}
