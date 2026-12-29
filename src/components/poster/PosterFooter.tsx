import type { FooterVariant, ProfileMeta } from '../../types/zine';
import { formatCatalogVersion, formatShortDateCode } from '../../utils/posterFormat';

interface PosterFooterProps {
  variant: FooterVariant;
  meta: ProfileMeta;
  hideTitle?: boolean;
}

export function PosterFooter({ variant, meta, hideTitle }: PosterFooterProps) {
  if (variant === 'hidden') return null;

  if (variant === 'object-colophon') {
    return (
      <footer className="poster-footer is-objects-colophon">
        <div className="pfoot-objects">
          <div className="pfoot-objects-left" aria-hidden="true">
            <span className="obj-micro-glyph">o</span>
          </div>
          <div className="pfoot-objects-center">
            {!hideTitle && <div className="pfoot-objects-title">{meta.title}</div>}
            <div className="pfoot-objects-date">
              {formatShortDateCode(meta)}
              {meta.author ? ` · ${meta.author.toUpperCase()}` : ''}
            </div>
          </div>
          <div className="pfoot-objects-ver">{formatCatalogVersion(meta.issueNumber)}</div>
        </div>
      </footer>
    );
  }

  if (variant === 'barcode-archive') {
    return (
      <footer className="poster-footer">
        <div className="pfoot-barcode">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 600,
                lineHeight: 1.4,
                marginBottom: 3,
              }}
            >
              {meta.signatureLine}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '9.5px',
                lineHeight: 1.4,
                color: 'var(--p-muted)',
              }}
            >
              {meta.statsText} · ECHOES-{meta.year}-{meta.issueNumber.replace(/\s+/g, '')}
            </div>
          </div>
          <div className="pfoot-barcode-bars" aria-hidden="true" />
        </div>
      </footer>
    );
  }

  if (variant === 'wax-stamp') {
    return (
      <footer className="poster-footer">
        <div className="pfoot-wax">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '19px',
                fontStyle: 'italic',
                lineHeight: 1.38,
                marginBottom: 4,
              }}
            >
              {meta.signatureLine}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                lineHeight: 1.4,
                color: 'var(--p-muted)',
                letterSpacing: '0.1em',
              }}
            >
              {meta.statsText}
            </div>
          </div>
          <svg
            className="wax-stamp-svg"
            viewBox="0 0 80 80"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="40" cy="40" r="36" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 2" />
            <circle cx="40" cy="40" r="28" stroke="currentColor" strokeWidth="1.2" />
            <text
              x="40"
              y="34"
              textAnchor="middle"
              fill="currentColor"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.8"
            >
              ECHOES
            </text>
            <text
              x="40"
              y="47"
              textAnchor="middle"
              fill="currentColor"
              fontSize="12"
              fontFamily="Syne, sans-serif"
              fontWeight="800"
            >
              {meta.year}
            </text>
            <text
              x="40"
              y="58"
              textAnchor="middle"
              fill="currentColor"
              fontSize="6.5"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.2"
            >
              ARCHIVE
            </text>
          </svg>
        </div>
      </footer>
    );
  }

  return (
    <footer className="poster-footer">
      <div className="pfoot-minimal">
        <span>{meta.signatureLine}</span>
        <span>{meta.statsText}</span>
      </div>
    </footer>
  );
}
