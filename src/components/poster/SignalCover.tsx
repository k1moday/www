import { coverPicture, letteringDefaults } from '../../data/editions';
import type { ZineDocument } from '../../types/zine';
import signal from '../../assets/signal.png';
import disc from '../../assets/signal-disc.png';
import { ArtTitle } from './ArtTitle';

export function SignalCover({ doc, format }: { doc: ZineDocument; format?: 'lineup' | 'squares' }) {
  const { settings, meta } = doc;
  const { pictureSize = 100, paperBits = true } = settings;
  // The fixed-width live sheets have their own composition. Do not carry over
  // the movable portrait and rotation from a different long-form cover.
  const side = format
    ? settings.livePaper === 'portrait' ? 'left' : 'disc'
    : coverPicture(settings, doc.viewMode === 'lives');
  const marks = Boolean(format) || paperBits;
  const lettering = format ? { ...settings, ...letteringDefaults('signal'), theme: 'signal' as const } : settings;
  const subtitle = format === 'squares' ? meta.liveSectionTitle : meta.subtitle;
  const label = format === 'squares' ? 'LIVE INDEX' : 'LIVE RECAP';
  return (
    <header className="edition-header signal-cover" data-picture={side} data-marks={marks}>
      {side === 'disc' && (
        <div className="signal-disc" aria-hidden="true">
          <img src={disc} alt="" />
          {marks && <i className="disc-flare" />}
        </div>
      )}
      <div className="signal-imprint">
        {(format || side === 'disc') && <span>{label}</span>}
        <span>{meta.issueNumber}</span>
      </div>
      <div className="signal-spread">
        {side !== 'hidden' && side !== 'disc' && (
          <div className="signal-portrait">
            <img src={signal} alt="" style={{ width: format ? '100%' : `${pictureSize}%` }} />
          </div>
        )}
        <div className="signal-type">
          <div className="signal-year">{meta.year}</div>
          <h2><ArtTitle text={meta.title} settings={lettering} /></h2>
          {marks && <div className="signal-trace" aria-hidden="true" />}
          {subtitle && <div className="signal-sub">{subtitle}</div>}
          {!format && meta.author && <div className="signal-by">{meta.author}</div>}
        </div>
      </div>
    </header>
  );
}
