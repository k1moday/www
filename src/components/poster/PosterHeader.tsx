import type { ReactNode } from 'react';
import type { HeaderVariant, ProfileMeta } from '../../types/zine';
import {
  extractEvidenceCode,
  formatCatalogVersion,
  formatShortDateCode,
} from '../../utils/posterFormat';

interface PosterHeaderProps {
  title: ReactNode;
  variant: HeaderVariant;
  meta: ProfileMeta;
}

export function PosterHeader({ variant, meta, title }: PosterHeaderProps) {
  if (variant === 'none') return null;

  if (variant === 'objects-clinical') {
    return (
      <header className="phead-obj-clinical">
        <div className="phead-obj-clinical-left" aria-hidden="true">
          <span className="obj-micro-glyph">o</span>
        </div>
        <div className="phead-obj-clinical-center">
          <h2 className="phead-obj-clinical-title">{title}</h2>
          <div className="phead-obj-clinical-date">
            {formatShortDateCode(meta)}
            {meta.author ? ` · ${meta.author.toUpperCase()}` : ''}
          </div>
        </div>
        <div className="phead-obj-clinical-ver">{formatCatalogVersion(meta.issueNumber)}</div>
      </header>
    );
  }

  if (variant === 'objects-cmyk') {
    return (
      <header className="phead-obj-cmyk">
        <div className="phead-obj-cmyk-bar" aria-hidden="true">
          <span className="is-y" />
          <span className="is-m" />
          <span className="is-c" />
        </div>
        <div className="phead-obj-cmyk-body">
          <div className="phead-obj-cmyk-top">
            <h2 className="phead-obj-cmyk-title">{title}</h2>
            <span className="phead-obj-cmyk-ver">{formatCatalogVersion(meta.issueNumber)}</span>
          </div>
          <div className="phead-obj-cmyk-meta">
            <div className="phead-obj-cmyk-meta-left">
              <span className="obj-play-dot" aria-hidden="true">
                ▶
              </span>
              <span>
                {formatShortDateCode(meta)}
                {meta.author ? ` · ${meta.author.toUpperCase()}` : ''}
              </span>
            </div>
            <span className="obj-micro-glyph" aria-hidden="true">
              u
            </span>
          </div>
        </div>
      </header>
    );
  }

  if (variant === 'objects-evidence') {
    return (
      <header className="phead-obj-evidence">
        <div className="phead-obj-ev-badge" aria-hidden="true">
          {extractEvidenceCode(meta)}
        </div>
        <div className="phead-obj-ev-main">
          <span className="phead-obj-ev-pill">OBJECT ARCHIVE · {meta.year}</span>
          <h2 className="phead-obj-ev-title">{title}</h2>
        </div>
        <div className="phead-obj-ev-tag">
          <span>v{formatCatalogVersion(meta.issueNumber)}</span>
          <span className="obj-mini-barcode" aria-hidden="true" />
          {meta.author && <span>{meta.author.toUpperCase()}</span>}
        </div>
      </header>
    );
  }

  if (variant === 'minimal') {
    return (
      <header className="phead-minimal">
        <div>
          <div className="phead-minimal-kicker">
            ECHOES · {meta.year} · {meta.issueNumber}
          </div>
          <h2 className="phead-minimal-title">{title}</h2>
        </div>
        <div className="phead-minimal-right">
          <div>{meta.subtitle}</div>
          <div>{meta.statsText}</div>
        </div>
      </header>
    );
  }

  if (variant === 'ticket-banner') {
    return (
      <header className="phead-ticket">
        <div className="phead-ticket-main">
          <div className="phead-ticket-eyebrow">
            ADMIT ONE · ANNUAL EDITION · {meta.issueNumber}
          </div>
          <h2 className="phead-ticket-title">{title}</h2>
          <div className="phead-ticket-sub">{meta.subtitle}</div>
        </div>
        <div className="phead-ticket-stub">
          <div className="phead-ticket-year">{meta.year}</div>
          <div className="phead-ticket-author">BY {meta.author}</div>
          <div className="css-barcode" aria-hidden="true" />
        </div>
      </header>
    );
  }

  if (variant === 'bold-index') {
    return (
      <header className="phead-bold">
        <div className="phead-bold-row">
          <div className="phead-bold-num">{meta.year}</div>
          <div className="phead-bold-meta">
            <div>{meta.issueNumber} · ECHOES ZINE</div>
            <div>{meta.subtitle}</div>
            <div>{meta.statsText}</div>
          </div>
        </div>
        <h2 className="phead-bold-title">{title}</h2>
      </header>
    );
  }

  return (
    <header className="phead-masthead">
      <div className="phead-masthead-top">
        <span>ECHOES ANNUAL ARCHIVE</span>
        <span>{meta.issueNumber}</span>
        <span>CURATED BY {meta.author.toUpperCase()}</span>
      </div>
      <div className="phead-masthead-grid">
        <h2 className="phead-masthead-title">{title}</h2>
        <div className="phead-masthead-year">{meta.year}</div>
      </div>
      <div className="phead-masthead-sub">
        <span>{meta.subtitle}</span>
        <span>{meta.statsText}</span>
      </div>
    </header>
  );
}
