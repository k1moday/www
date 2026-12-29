import encore from '../../assets/signal-encore.png';
import type { ProfileMeta } from '../../types/zine';
import { twoDigits } from '../../utils/pageLayout';
import '../../styles/live-signal.css';

export function SignalCable() {
  const lead = 'M20 49 C171 49 245 53 318 41 C414 25 432 3 411 6 C381 11 363 71 419 71 C506 71 494 36 563 36';
  return (
    <svg className="signal-cable" viewBox="0 0 680 78" fill="none" aria-hidden="true">
      <path d={lead} stroke="#abaada" strokeWidth="3" />
      <path d={lead} stroke="#8de5ff" strokeWidth="3" strokeDasharray="42 132 9 35" />
      <path d={lead} stroke="#ff7694" strokeWidth="3" strokeDasharray="5 56 12 101" />
      <path d={lead} stroke="white" strokeOpacity=".6" transform="translate(0 -0.6)" />
      <path d="M0 47h45m23 5h104m91-6h31" stroke="#505ddb" />
      <path d="M111 44h15m111 8h5m201-35h7" stroke="#ffdd39" strokeWidth="2" />
      <path d="M259 52h31m48-17h26m55 35h25" stroke="#a7a2fd" strokeWidth="2" />
      <g transform="translate(562 36)">
        <path d="M0 -3h14v6H0z" fill="#7570bb" />
        <path d="M4 -3v6m4-6v6" stroke="#e4e1ff" />
        <path d="M13 -6h36v12H13z" fill="#c0bff0" />
        <path d="M13 4h36" stroke="#7a7ec4" strokeWidth="3" />
        <path d="M13 -3h36" stroke="#e1f6ff" strokeWidth="3" />
        <path d="M15 -6v12m3-12v12m3-12v12m24-12v12" stroke="#6569bd" />
        <path d="M49 -2.5h34l4 1 5-1 4 2.5-4 2.5-5-1-4 1H49z" fill="#f2b954" />
        <path d="M49 -1h35" stroke="#fff1a5" />
        <path d="M64 -2.5v5m7-5v5m9-5v5" stroke="#333243" strokeWidth="1.8" />
      </g>
      <path d="M662 16l1.4 18L678 36l-14.6 1.2L662 54l-1.5-16.8L646 36l14.5-2Z" fill="#ffdf28" />
    </svg>
  );
}

export function LiveCoda({ meta, portrait, sheet }: {
  meta: ProfileMeta;
  portrait: boolean;
  sheet?: { page: number; count: number; total: number };
}) {
  return (
    <footer className="live-coda">
      {portrait ? <div className="coda-art"><img src={encore} alt="" /></div> : <SignalCable />}
      <div className="coda-credits">
        <span>{sheet ? twoDigits(sheet.total) + (sheet.total === 1 ? ' SHOW' : ' SHOWS') : meta.year}</span>
        <span>{meta.author}</span>
        <span>{sheet ? 'PAGE ' + twoDigits(sheet.page + 1) + ' / ' + twoDigits(sheet.count) : 'END.'}</span>
      </div>
    </footer>
  );
}
