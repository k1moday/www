import { Check } from 'lucide-react';
import { editions, editionSettings, isEdition, signalIndexMode } from '../../data/editions';
import { ArtStrip } from '../poster/EditionHeader';
import type {
  AlbumFieldToggles,
  AlbumLayout,
  CanvasRatio,
  FooterVariant,
  HeaderVariant,
  LiveFieldToggles,
  LiveLayout,
  PhotoFilterVariant,
  PhotoFrameVariant,
  PosterSettings,
  PosterTheme,
} from '../../types/zine';

interface StyleInspectorProps {
  live: boolean;
  settings: PosterSettings;
  extractedAccent: string;
  onEdition: (patch: Partial<PosterSettings>) => void;
  onUpdate: (patch: Partial<PosterSettings>) => void;
  onToggleAlbumField: (key: keyof AlbumFieldToggles, value: boolean) => void;
  onToggleLiveField: (key: keyof LiveFieldToggles, value: boolean) => void;
}

const THEMES: Array<{
  id: PosterTheme;
  name: string;
  sub: string;
  colors: string[];
}> = [
  { id: 'acid-print', name: '东京高反差印刷', sub: '新闻纸 · 纯黑框 · 信号橙', colors: ['#F3F3EE', '#0B0B0B', '#FF4218'] },
  { id: 'system-objects', name: '物体系图录', sub: '纯白 · CMYK · 细体', colors: ['#FFFFFF', '#1A38D8', '#FFE14D', '#EA1D76'] },
  { id: 'club-noir', name: '暗房金属黑', sub: '曜石黑 · 铬白字', colors: ['#08090B', '#181B21', '#F1F3F5'] },
  { id: 'cd-obi', name: '实体 CD 腰封', sub: '冷灰 · 朱红侧腰封', colors: ['#E4E5E0', '#101113', '#D9381E'] },
  { id: 'editorial', name: '独立杂志特刊', sub: '粉笔白 · 衬线斜体', colors: ['#F6F4EE', '#121212', '#66635B'] },
  { id: 'ticket', name: '丝网演出票根', sub: '米白 · 群青孔版印', colors: ['#F3F0E6', '#1638A8', '#E03A2D'] },
];

const CUSTOM_SWATCHES = ['#FF4218', '#1A38D8', '#EA1D76', '#0B0B0B', '#177A4A', '#D9381E'];

const HEADER_VARIANTS: Array<{ id: HeaderVariant; label: string }> = [
  { id: 'masthead', label: '杂志刊头' },
  { id: 'objects-clinical', label: '物体系 · 临床居中' },
  { id: 'objects-cmyk', label: '物体系 · CMYK 色标' },
  { id: 'objects-evidence', label: '物体系 · 证物立牌' },
  { id: 'minimal', label: '极简瑞士' },
  { id: 'ticket-banner', label: '演出票幅' },
  { id: 'bold-index', label: '巨幅年份' },
  { id: 'none', label: '无刊头满出血' },
];

const ALBUM_LAYOUTS: Array<{ id: AlbumLayout; label: string }> = [
  { id: 'compact-index', label: '紧凑索引壁' },
  { id: 'object-catalog', label: '物体系标签卡' },
  { id: 'hero-grid', label: '焦点 + 网格' },
  { id: 'editorial-list', label: '杂志编辑部' },
  { id: 'record-wall', label: '唱片矩阵墙' },
  { id: 'vinyl-shelf', label: '黑胶抽拉架' },
];

const LIVE_LAYOUTS: Array<{ id: LiveLayout; label: string }> = [
  { id: 'photobook', label: '电影画册流' },
  { id: 'cinema-strips', label: '满出血横幅分格' },
  { id: 'ticket-wall', label: '锯齿票根墙' },
  { id: 'bento-collage', label: '错落画报' },
  { id: 'contact-sheet', label: '35mm 样片' },
];

const PHOTO_FRAMES: Array<{ id: PhotoFrameVariant; label: string }> = [
  { id: 'clean', label: '无边出血' },
  { id: 'polaroid', label: '拍立得白边' },
  { id: 'film', label: '胶片齿孔' },
  { id: 'tape', label: '胶带手账' },
];

const PHOTO_FILTERS: Array<{ id: PhotoFilterVariant; label: string }> = [
  { id: 'none', label: '原图' },
  { id: 'film-warm', label: '胶片暖调' },
  { id: 'mono-stage', label: '高反差黑白' },
  { id: 'cool-night', label: '冷夜氛围' },
  { id: 'vignette-stage', label: '暗角聚光' },
];

const FOOTER_VARIANTS: Array<{ id: FooterVariant; label: string }> = [
  { id: 'wax-stamp', label: '档案圆戳' },
  { id: 'object-colophon', label: '物体系落款' },
  { id: 'barcode-archive', label: '编号条码' },
  { id: 'minimal-sign', label: '极简署名' },
  { id: 'hidden', label: '隐藏页脚' },
];

const RATIOS: Array<{ id: CanvasRatio; label: string }> = [
  { id: 'auto', label: '自适应长图' },
  { id: 'xhs', label: '3:4 小红书' },
  { id: 'story', label: '9:16 竖屏' },
  { id: 'wide', label: '16:9 横版' },
];

const ALBUM_FIELD_LABELS: Array<{ key: keyof AlbumFieldToggles; label: string }> = [
  { key: 'artist', label: '艺人' },
  { key: 'year', label: '年份' },
  { key: 'genre', label: '流派' },
  { key: 'rating', label: '评分' },
  { key: 'favoriteTrack', label: '高光曲' },
  { key: 'tags', label: '标签' },
  { key: 'review', label: '短评' },
];

const LIVE_FIELD_LABELS: Array<{ key: keyof LiveFieldToggles; label: string }> = [
  { key: 'artists', label: '参演阵容' },
  { key: 'date', label: '日期' },
  { key: 'cityVenue', label: '城市场地' },
  { key: 'seatOrSpot', label: '位置视角' },
  { key: 'highlightTrack', label: '高光瞬间' },
  { key: 'moodTags', label: '氛围印章' },
  { key: 'rating', label: '评分' },
  { key: 'review', label: '短评' },
  { key: 'photoCaptions', label: '照片图注' },
];

function HeaderWire({ id }: { id: HeaderVariant }) {
  if (id === 'objects-clinical') {
    return (
      <div className="mini-wire" style={{ justifyContent: 'center', gap: 3 }}>
        <div className="mw-row" style={{ flex: 0, alignItems: 'center', gap: 4 }}>
          <div style={{ flex: 1 }} />
          <div className="mw-line" style={{ width: '48%', height: 2, background: 'rgba(242,239,233,0.72)' }} />
          <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
            <div className="mw-line" style={{ width: 8, height: 2, background: 'rgba(242,239,233,0.55)' }} />
          </div>
        </div>
        <div className="mw-line" style={{ width: '28%', height: 1.5, alignSelf: 'center', opacity: 0.6 }} />
      </div>
    );
  }
  if (id === 'objects-cmyk') {
    return (
      <div className="mini-wire" style={{ flexDirection: 'row', alignItems: 'stretch', gap: 4 }}>
        <div
          style={{
            width: 8,
            flexShrink: 0,
            background: 'linear-gradient(90deg, #ffe135 0 33%, #ea1d76 33% 66%, #1d63d5 66% 100%)',
          }}
        />
        <div className="mw-col" style={{ justifyContent: 'center', gap: 4 }}>
          <div className="mw-row" style={{ flex: 0, alignItems: 'center', justifyContent: 'space-between' }}>
            <div className="mw-line" style={{ width: '64%', height: 2.5, background: 'rgba(242,239,233,0.78)' }} />
            <div className="mw-line" style={{ width: 9, height: 2 }} />
          </div>
          <div className="mw-row" style={{ flex: 0, alignItems: 'center', gap: 3 }}>
            <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#f04e54' }} />
            <div className="mw-line" style={{ width: '40%', height: 1.5 }} />
          </div>
        </div>
      </div>
    );
  }
  if (id === 'objects-evidence') {
    return (
      <div className="mini-wire" style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <div
          style={{
            width: 14,
            height: 16,
            background: '#ffe14d',
            transform: 'rotate(-5deg)',
            boxShadow: '2px 2px 0 #a8d4ff',
            flexShrink: 0,
          }}
        />
        <div className="mw-col" style={{ justifyContent: 'center', gap: 3 }}>
          <div className="mw-line" style={{ width: '46%', height: 3, background: '#f04538' }} />
          <div className="mw-line" style={{ width: '88%', height: 3, background: 'rgba(242,239,233,0.78)' }} />
        </div>
        <div className="mw-box" style={{ width: 10, height: 14, flexShrink: 0 }} />
      </div>
    );
  }
  if (id === 'none') {
    return (
      <div className="mini-wire" style={{ gap: 2 }}>
        <div className="mw-box is-accent" style={{ flex: 1 }} />
        <div className="mw-box" style={{ flex: 1 }} />
        <div className="mw-line" style={{ width: '44%', alignSelf: 'center', marginTop: 2 }} />
      </div>
    );
  }
  if (id === 'minimal') {
    return (
      <div className="mini-wire">
        <div className="mw-row" style={{ alignItems: 'flex-end' }}>
          <div className="mw-col" style={{ flex: 1.4 }}>
            <div className="mw-line is-accent" style={{ width: '40%' }} />
            <div className="mw-line is-thick" style={{ width: '90%' }} />
          </div>
          <div className="mw-col" style={{ flex: 0.7 }}>
            <div className="mw-line" />
            <div className="mw-line" style={{ width: '70%' }} />
          </div>
        </div>
      </div>
    );
  }
  if (id === 'ticket-banner') {
    return (
      <div className="mini-wire" style={{ padding: 4 }}>
        <div className="mw-row" style={{ border: '1px solid rgba(242,239,233,0.22)', padding: 3 }}>
          <div className="mw-col" style={{ justifyContent: 'center', flex: 1.8 }}>
            <div className="mw-line is-accent" style={{ width: '50%' }} />
            <div className="mw-line is-thick" />
          </div>
          <div
            className="mw-box is-accent"
            style={{ width: 20, borderLeft: '1px dashed rgba(242,239,233,0.3)' }}
          />
        </div>
      </div>
    );
  }
  if (id === 'bold-index') {
    return (
      <div className="mini-wire">
        <div className="mw-row" style={{ alignItems: 'flex-end' }}>
          <div className="mw-box" style={{ width: '48%', height: 18 }} />
          <div className="mw-col">
            <div className="mw-line" />
            <div className="mw-line" />
          </div>
        </div>
        <div className="mw-line is-accent" style={{ width: '100%', height: 4 }} />
      </div>
    );
  }
  return (
    <div className="mini-wire">
      <div className="mw-line" style={{ width: '100%', height: 2 }} />
      <div className="mw-row" style={{ alignItems: 'flex-end' }}>
        <div className="mw-line is-thick" style={{ flex: 1.4 }} />
        <div className="mw-box is-accent" style={{ width: 22, height: 14 }} />
      </div>
    </div>
  );
}

function AlbumWire({ id, featured }: { id: AlbumLayout; featured: boolean }) {
  if (id === 'object-catalog') {
    return (
      <div className="mini-wire" style={{ gap: 3 }}>
        <div className="mw-line" style={{ width: '100%', height: 2 }} />
        <div className="mw-row" style={{ gap: 4 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="mw-col" style={{ gap: 2 }}>
              <div
                className={`mw-box${i === 0 ? ' is-accent' : ''}`}
                style={{ flex: 1, boxShadow: '2px 2px 0 rgba(26,56,216,0.55)' }}
              />
              <div className="mw-line" style={{ height: 2 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (id === 'compact-index') {
    if (featured) {
      return (
        <div className="mini-wire" style={{ gap: 2 }}>
          <div className="mw-row" style={{ alignItems: 'center' }}>
            <div className="mw-box is-accent" style={{ width: 12, height: 12 }} />
            <div className="mw-col" style={{ gap: 2 }}>
              <div className="mw-line" />
              <div className="mw-line" style={{ width: '65%' }} />
            </div>
          </div>
          <div className="mw-row" style={{ flex: '0 0 5px' }}>
            <div className="mw-box" style={{ flex: 1 }} />
            <div className="mw-box" style={{ flex: 1 }} />
          </div>
          <div className="mw-line" />
        </div>
      );
    }
    return (
      <div className="mini-wire">
        <div className="mw-row" style={{ gap: 5, alignItems: 'stretch' }}>
          <div style={{ width: '44%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <div className="mw-box is-accent" />
            <div className="mw-box" />
            <div className="mw-box" />
            <div className="mw-box" />
          </div>
          <div className="mw-col" style={{ justifyContent: 'center', gap: 3 }}>
            <div className="mw-line is-thick" style={{ width: '92%' }} />
            <div className="mw-row" style={{ flex: 0, gap: 4 }}>
              <div className="mw-col" style={{ gap: 2 }}>
                <div className="mw-line" />
                <div className="mw-line" />
              </div>
              <div className="mw-col" style={{ gap: 2 }}>
                <div className="mw-line" />
                <div className="mw-line" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (id === 'editorial-list') {
    return (
      <div className="mini-wire">
        {[0, 1].map((i) => (
          <div key={i} className="mw-row" style={{ alignItems: 'center' }}>
            <div className="mw-box" style={{ width: 12, height: 12 }} />
            <div className="mw-col">
              <div className="mw-line" />
              <div className="mw-line" style={{ width: '65%' }} />
            </div>
            <div className="mw-box is-accent" style={{ width: 10, height: 8 }} />
          </div>
        ))}
      </div>
    );
  }
  if (id === 'record-wall') {
    return (
      <div className="mini-wire">
        <div className="mw-row">
          <div className="mw-box" style={{ flex: 1 }} />
          <div className="mw-box" style={{ flex: 1 }} />
          <div className="mw-box" style={{ flex: 1 }} />
        </div>
        <div className="mw-row">
          <div className="mw-box" style={{ flex: 1 }} />
          <div className="mw-box" style={{ flex: 1 }} />
          <div className="mw-box is-accent" style={{ flex: 1 }} />
        </div>
      </div>
    );
  }
  if (id === 'vinyl-shelf') {
    return (
      <div className="mini-wire">
        <div className="mw-row" style={{ alignItems: 'center', justifyContent: 'space-around' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div className="mw-box" style={{ width: 18, height: 18, zIndex: 2 }} />
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: 'rgba(255,69,26,0.75)',
                marginLeft: -8,
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div className="mw-box" style={{ width: 18, height: 18, zIndex: 2 }} />
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: 'rgba(242,239,233,0.3)',
                marginLeft: -8,
              }}
            />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mini-wire">
      <div className="mw-row" style={{ flex: 1.4 }}>
        <div className="mw-box is-accent" style={{ width: 20 }} />
        <div className="mw-col" style={{ justifyContent: 'center' }}>
          <div className="mw-line is-thick" />
          <div className="mw-line" style={{ width: '75%' }} />
        </div>
      </div>
      <div className="mw-row" style={{ flex: 0.7 }}>
        <div className="mw-box" style={{ flex: 1 }} />
        <div className="mw-box" style={{ flex: 1 }} />
      </div>
    </div>
  );
}

function LiveWire({ id }: { id: LiveLayout }) {
  if (id === 'cinema-strips') {
    return (
      <div className="mini-wire" style={{ padding: 2, gap: 3 }}>
        <div className="mw-box" style={{ flex: 1 }} />
        <div className="mw-row" style={{ gap: 2 }}>
          <div style={{ width: 6, background: 'linear-gradient(90deg, #ffe135 0 33%, #ea1d76 33% 66%, #1d63d5 66% 100%)' }} />
          <div className="mw-box is-accent" style={{ flex: 1 }} />
        </div>
        <div className="mw-box" style={{ flex: 1 }} />
      </div>
    );
  }
  if (id === 'ticket-wall') {
    return (
      <div className="mini-wire" style={{ padding: 4 }}>
        <div className="mw-row" style={{ border: '1px solid rgba(242,239,233,0.22)', padding: 3 }}>
          <div className="mw-box is-accent" style={{ width: 18 }} />
          <div
            className="mw-col"
            style={{ borderLeft: '1px dashed rgba(242,239,233,0.3)', paddingLeft: 4 }}
          >
            <div className="mw-box" style={{ flex: 1 }} />
            <div className="mw-line" style={{ width: '70%' }} />
          </div>
        </div>
      </div>
    );
  }
  if (id === 'bento-collage') {
    return (
      <div className="mini-wire">
        <div className="mw-box is-accent" style={{ height: 12 }} />
        <div className="mw-row">
          <div className="mw-box" style={{ flex: 1 }} />
          <div className="mw-box" style={{ flex: 1 }} />
        </div>
      </div>
    );
  }
  if (id === 'contact-sheet') {
    return (
      <div className="mini-wire">
        <div className="mw-line is-accent" style={{ height: 2 }} />
        <div className="mw-row">
          <div className="mw-box" style={{ flex: 1 }} />
          <div className="mw-box" style={{ flex: 1 }} />
          <div className="mw-box" style={{ flex: 1 }} />
        </div>
        <div className="mw-line" style={{ height: 2 }} />
      </div>
    );
  }
  return (
    <div className="mini-wire">
      <div className="mw-line" style={{ width: '60%' }} />
      <div className="mw-row" style={{ flex: 1 }}>
        <div className="mw-box is-accent" style={{ flex: 1.5 }} />
        <div className="mw-col">
          <div className="mw-box" style={{ flex: 1 }} />
          <div className="mw-box" style={{ flex: 1 }} />
        </div>
      </div>
    </div>
  );
}

export function StyleInspector({
  live,
  settings,
  extractedAccent,
  onUpdate,
  onEdition,
  onToggleAlbumField,
  onToggleLiveField,
}: StyleInspectorProps) {
  const indexMode = signalIndexMode(settings);
  return (
    <>
      <section className="inspector-section">
        <h3 className="inspector-title">插画特刊 <span>01 — {String(editions.length).padStart(2, '0')}</span></h3>
        <div className="edition-picker">
          {editions.map((edition, index) => (
            <button
              key={edition.theme}
              type="button"
              id={`theme-btn-${edition.theme}`}
              aria-pressed={settings.theme === edition.theme}
              onClick={() => onEdition(editionSettings(edition))}
            >
              <ArtStrip scene={edition.theme} />
              <span className="edition-choice">
                <small>0{index + 1} / {edition.label}</small>
                <b>{edition.name}</b>
              </span>
              {settings.theme === edition.theme && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </section>
      {/* 1. Theme */}
      <section className="inspector-section">
        <h3 className="inspector-title">经典皮肤（6 版）</h3>
        <div className="theme-grid">
          {THEMES.map((t) => (
            <button
              key={t.id}
              id={`theme-btn-${t.id}`}
              type="button"
              className={`theme-card${settings.theme === t.id ? ' is-active' : ''}`}
              onClick={() => onUpdate({
                theme: t.id,
                ...(isEdition(settings.theme) && { customAccent: t.colors[2] ?? '#FF4218' }),
              })}
            >
              <div className="theme-swatch-bar">
                {t.colors.map((c) => (
                  <span key={c} style={{ background: c }} />
                ))}
              </div>
              <span className="theme-card-name">{t.name}</span>
              <span className="theme-card-sub">{t.sub}</span>
            </button>
          ))}
        </div>
        <button
          id="preset-system-objects"
          type="button"
          className="preset-banner-btn"
          onClick={() =>
            onUpdate({
              theme: 'system-objects',
              headerVariant: 'none',
              albumLayout: 'object-catalog',
              liveLayout: 'cinema-strips',
              photoFrame: 'clean',
              photoFilter: 'none',
              footerVariant: 'object-colophon',
              canvasRatio: 'xhs',
              accentMode: 'custom',
              customAccent: '#1A38D8',
              grainIntensity: 0,
              showAmbientGlow: false,
              showGraphicMarks: true,
            })
          }
        >
          ✦ 一键套用「物体系 1.0」满出血实验排版
        </button>
      </section>

      {/* 2. Canvas ratio */}
      <section className="inspector-section">
        <h3 className="inspector-title">画布比例</h3>
        <div className="chip-row">
          {RATIOS.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`toggle-chip${settings.canvasRatio === r.id ? ' is-active' : ''}`}
              onClick={() => onUpdate({ canvasRatio: r.id })}
            >
              {r.label}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Header variants */}
      <section className="inspector-section">
        <h3 className="inspector-title">刊头与标题样式（8 版）</h3>
        <div className="variant-grid">
          {HEADER_VARIANTS.map((v) => (
            <button
              key={v.id}
              id={`header-btn-${v.id}`}
              type="button"
              className={`variant-card${settings.headerVariant === v.id ? ' is-active' : ''}`}
              onClick={() => onUpdate({ headerVariant: v.id })}
            >
              <HeaderWire id={v.id} />
              <span className="variant-label">{v.id === 'masthead' && isEdition(settings.theme) ? '特刊插画' : v.label}</span>
            </button>
          ))}
        </div>
      </section>

      {!live && <>
      <section className="inspector-section">
        <h3 className="inspector-title">专辑榜版式（6 版）</h3>
        <div className="variant-grid">
          {ALBUM_LAYOUTS.map((v) => (
            <button
              key={v.id}
              id={`album-layout-${v.id}`}
              type="button"
              className={`variant-card${settings.albumLayout === v.id ? ' is-active' : ''}`}
              onClick={() => onUpdate({ albumLayout: v.id })}
            >
              <AlbumWire id={v.id} featured={signalIndexMode({ ...settings, albumLayout: v.id }) === 'featured'} />
              <span className="variant-label">
                {v.id === 'compact-index' && settings.theme === 'signal' ? '专辑索引' : v.label}
              </span>
            </button>
          ))}
        </div>

        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="field-label">
            <span>起始编号（如 51）</span>
            <input
              id="album-start-rank-input"
              type="number"
              min={1}
              max={999}
              className="field-input"
              style={{ width: 72, padding: '3px 6px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}
              value={settings.albumStartRank}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                onUpdate({ albumStartRank: Number.isFinite(parsed) && parsed >= 1 ? parsed : 1 });
              }}
            />
          </div>

          {settings.albumLayout === 'compact-index' && (
            <>
              {settings.theme === 'signal' && (
                <div className="chip-row signal-mode-picker" role="group" aria-label="索引编排">
                  {([
                    ['paired', '双封面对照'],
                    ['adjacent', '图文并排'],
                    ['featured', '主打与清单'],
                    ['grid', '封面矩阵'],
                  ] as const).map(([id, label]) => (
                    <button key={id} type="button"
                      className={`mini-pill${(indexMode ?? 'grid') === id ? ' is-active' : ''}`}
                      aria-pressed={(indexMode ?? 'grid') === id}
                      onClick={() => onUpdate({ signalIndex: id, compactInlineTitle: id === 'grid' && settings.compactInlineTitle })}
                    >{label}</button>
                  ))}
                </div>
              )}
              {!indexMode && <div className="field-label">
                <span>封面列数</span>
                <div className="chip-row">
                  {([3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`mini-pill${settings.recordWallCols === n ? ' is-active' : ''}`}
                      onClick={() => onUpdate({ recordWallCols: n })}
                    >
                      {n} 列
                    </button>
                  ))}
                </div>
              </div>}

              {(!indexMode || indexMode === 'featured') && <div className="field-label">
                <span>清单分栏</span>
                <div className="chip-row">
                  {(
                    [
                      { id: 'auto', label: '自动' },
                      { id: 1, label: '单列' },
                      { id: 2, label: '双列' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={String(opt.id)}
                      type="button"
                      className={`mini-pill${settings.compactListCols === opt.id ? ' is-active' : ''}`}
                      onClick={() => onUpdate({ compactListCols: opt.id })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>}

              <div className="chip-row">
                {!indexMode && <button
                  type="button"
                  className={`toggle-chip${settings.compactInlineTitle ? ' is-active' : ''}`}
                  onClick={() => onUpdate({ compactInlineTitle: !settings.compactInlineTitle })}
                >
                  {settings.compactInlineTitle ? '✓ ' : ''}标题并入右侧清单（单榜）
                </button>}
                <button
                  type="button"
                  className={`toggle-chip${settings.compactShowExtras ? ' is-active' : ''}`}
                  onClick={() => onUpdate({ compactShowExtras: !settings.compactShowExtras })}
                >
                  {settings.compactShowExtras ? '✓ ' : ''}{indexMode ? '全部专辑显示详细资料' : '附带年份 / 评分 / 短评'}
                </button>
              </div>
            </>
          )}

          {settings.albumLayout === 'object-catalog' && (
            <div className="field-label">
              <span>图录列数</span>
              <div className="chip-row">
                {([3, 4, 5] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`mini-pill${settings.recordWallCols === n ? ' is-active' : ''}`}
                    onClick={() => onUpdate({ recordWallCols: n })}
                  >
                    {n} 列
                  </button>
                ))}
              </div>
            </div>
          )}

          {settings.albumLayout === 'record-wall' && (
            <>
              <div className="field-label">
                <span>矩阵列数</span>
                <div className="chip-row">
                  {([3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`mini-pill${settings.recordWallCols === n ? ' is-active' : ''}`}
                      onClick={() => onUpdate({ recordWallCols: n })}
                    >
                      {n} 列
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className={`toggle-chip${settings.showTracklistSide ? ' is-active' : ''}`}
                onClick={() => onUpdate({ showTracklistSide: !settings.showTracklistSide })}
              >
                {settings.showTracklistSide ? '✓ ' : ''}侧边对齐曲目索引
              </button>
            </>
          )}
        </div>
      </section>

      </>}
      {live && <>
      <section className="inspector-section">
        <h3 className="inspector-title">
          <span>现场榜版式（5 版）</span>
        </h3>
        <div className="variant-grid">
          {LIVE_LAYOUTS.map((v) => (
            <button
              key={v.id}
              id={`live-layout-${v.id}`}
              type="button"
              className={`variant-card${settings.liveLayout === v.id ? ' is-active' : ''}`}
              onClick={() => onUpdate({ liveLayout: v.id })}
            >
              <LiveWire id={v.id} />
              <span className="variant-label">{v.label}</span>
            </button>
          ))}
        </div>
        <div className="chip-row" style={{ marginTop: 10 }}>
          <button
            type="button"
            className={`toggle-chip${settings.liveRankMode === 'ranked' ? ' is-active' : ''}`}
            onClick={() => onUpdate({ liveRankMode: 'ranked' })}
          >
            严格名次排行
          </button>
          <button
            type="button"
            className={`toggle-chip${settings.liveRankMode === 'chronological' ? ' is-active' : ''}`}
            onClick={() => onUpdate({ liveRankMode: 'chronological' })}
          >
            按日期巡礼档案
          </button>
        </div>
      </section>

      {/* 6. Photo Frames & Filters */}
      <section className="inspector-section">
        <h3 className="inspector-title">现场相框样式（4 版）</h3>
        <div className="chip-row">
          {PHOTO_FRAMES.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`toggle-chip${settings.photoFrame === f.id ? ' is-active' : ''}`}
              onClick={() => onUpdate({ photoFrame: f.id })}
            >
              {f.label}
            </button>
          ))}
        </div>

        <h3 className="inspector-title" style={{ marginTop: 14 }}>
          胶片调色滤镜（5 版）
        </h3>
        <div className="chip-row">
          {PHOTO_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`toggle-chip${settings.photoFilter === f.id ? ' is-active' : ''}`}
              onClick={() => onUpdate({ photoFilter: f.id })}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      </>}
      {/* 7. Footer Variants */}
      <section className="inspector-section">
        <h3 className="inspector-title">页脚组件（5 版）</h3>
        <div className="chip-row">
          {FOOTER_VARIANTS.map((f) => (
            <button
              key={f.id}
              id={`footer-btn-${f.id}`}
              type="button"
              className={`toggle-chip${settings.footerVariant === f.id ? ' is-active' : ''}`}
              onClick={() => onUpdate({ footerVariant: f.id })}
            >
              {!live && indexMode && f.id === 'minimal-sign' ? '仅横线' : f.label}
            </button>
          ))}
        </div>
      </section>

      {/* 8. Accent & Texture */}
      <section className="inspector-section">
        <h3 className="inspector-title">强调色与纸感颗粒</h3>
        <div className="chip-row">
          <button
            type="button"
            className={`toggle-chip${settings.accentMode === 'auto' ? ' is-active' : ''}`}
            onClick={() => onUpdate({ accentMode: 'auto' })}
          >
            自动提取 #1 主色
          </button>
          <button
            type="button"
            className={`toggle-chip${settings.accentMode === 'custom' ? ' is-active' : ''}`}
            onClick={() => onUpdate({ accentMode: 'custom' })}
          >
            自定义强调色
          </button>
          <button
            type="button"
            className={`toggle-chip${settings.showAmbientGlow ? ' is-active' : ''}`}
            onClick={() => onUpdate({ showAmbientGlow: !settings.showAmbientGlow })}
          >
            {settings.showAmbientGlow ? '✓ ' : ''}顶部氛围光
          </button>
          <button
            id="toggle-graphic-marks"
            type="button"
            className={`toggle-chip${settings.showGraphicMarks ? ' is-active' : ''}`}
            onClick={() => onUpdate({ showGraphicMarks: !settings.showGraphicMarks })}
          >
            {settings.showGraphicMarks ? '✓ ' : ''}印刷角标与边栏铭文
          </button>
        </div>

        <div className="accent-swatch-row">
          <span
            className="color-dot"
            title={`自动提取色：${extractedAccent}`}
            style={{
              background: extractedAccent,
              borderColor: settings.accentMode === 'auto' ? 'var(--studio-ink)' : 'transparent',
            }}
            onClick={() => onUpdate({ accentMode: 'auto' })}
          />
          {CUSTOM_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`选择强调色 ${hex}`}
              className={`color-dot${
                settings.accentMode === 'custom' && settings.customAccent.toLowerCase() === hex.toLowerCase()
                  ? ' is-active'
                  : ''
              }`}
              style={{ background: hex }}
              onClick={() => onUpdate({ accentMode: 'custom', customAccent: hex })}
            />
          ))}
          <input
            type="color"
            className="color-picker-input"
            aria-label="自定义强调色"
            value={settings.accentMode === 'custom' ? settings.customAccent : extractedAccent}
            onChange={(e) => onUpdate({ accentMode: 'custom', customAccent: e.target.value })}
          />
        </div>

        <div className="field-group" style={{ marginTop: 12 }}>
          <label className="field-label">
            <span>胶片 / 纸张颗粒强度</span>
          </label>
          <div className="range-row">
            <input
              type="range"
              min={0}
              max={100}
              value={settings.grainIntensity}
              onChange={(e) => onUpdate({ grainIntensity: Number(e.target.value) })}
            />
            <span className="range-val">{settings.grainIntensity}%</span>
          </div>
        </div>
      </section>

      {/* 9. Granular Field Toggles */}
      <section className="inspector-section">
        {!live ? <>
        <h3 className="inspector-title">专辑显示字段</h3>
        <div className="chip-row">
          {ALBUM_FIELD_LABELS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`toggle-chip${settings.albumFields[item.key] ? ' is-active' : ''}`}
              onClick={() => onToggleAlbumField(item.key, !settings.albumFields[item.key])}
            >
              {item.label}
            </button>
          ))}
        </div>

        </> : <>
        <h3 className="inspector-title">
          现场显示字段
        </h3>
        <div className="chip-row">
          {LIVE_FIELD_LABELS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`toggle-chip${settings.liveFields[item.key] ? ' is-active' : ''}`}
              onClick={() => onToggleLiveField(item.key, !settings.liveFields[item.key])}
            >
              {item.label}
            </button>
          ))}
        </div>
        </>}
      </section>
    </>
  );
}
