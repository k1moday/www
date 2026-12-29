import type { ZineDocument } from '../../types/zine';
import sampler from '../../assets/sampler.png';
import { ArtTitle } from './ArtTitle';

export function PlaybookCover({ doc }: { doc: ZineDocument }) {
  const { settings, meta } = doc;
  const { pictureSide = 'left', pictureSize = 100, paperBits = true } = settings;

  return (
    <header className="edition-header playbook" data-picture={pictureSide} data-bits={paperBits}>
      <div className="playbook-imprint">
        <span className="playbook-name">echoes<span>✳</span></span>
        <span>{meta.issueNumber}</span>
      </div>
      <div className="playbook-spread">
        {pictureSide !== 'hidden' && (
          <div className="playbook-portrait">
            <img src={sampler} alt="" style={{ width: `${pictureSize}%` }} />
          </div>
        )}
        <div className="playbook-lettering">
          <div className="playbook-year">{meta.year}</div>
          <h2><ArtTitle text={meta.title} settings={settings} /></h2>
          {paperBits && (
            <svg className="playbook-pencil" viewBox="0 0 214 20" aria-hidden="true">
              <path d="M3 14Q58 3 154 6T175 9Q73 6 35 16Q121 8 207 13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          )}
          {meta.subtitle && <div className="playbook-sub">{meta.subtitle}</div>}
          {meta.author && <div className="playbook-author">{meta.author}</div>}
        </div>
      </div>
    </header>
  );
}
