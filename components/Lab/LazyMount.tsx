import React, { useEffect, useRef, useState } from 'react';

// Só monta os filhos quando o bloco chega perto da tela. Com next/dynamic
// dentro, o chunk (three + .glb) só é baixado nesse momento.
export function LazyMount({
	children,
	placeholder,
	rootMargin = '240px',
	style,
	className,
}: {
	children: React.ReactNode;
	placeholder?: React.ReactNode;
	rootMargin?: string;
	style?: React.CSSProperties;
	className?: string;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const [inView, setInView] = useState(false);
	useEffect(() => {
		const el = ref.current;
		if (!el || inView) return;
		if (typeof IntersectionObserver === 'undefined') {
			setInView(true);
			return;
		}
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					setInView(true);
					io.disconnect();
				}
			},
			{ rootMargin },
		);
		io.observe(el);
		return () => io.disconnect();
	}, [inView, rootMargin]);
	return (
		<div ref={ref} style={style} className={className}>
			{inView ? children : placeholder}
		</div>
	);
}
