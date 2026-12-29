import { useState, type FormEvent } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import type { MusicSearchResult } from '../../types/zine';
import {
  searchItunes,
  searchMusicBrainz,
  type ItunesCountry,
  type SearchEntity,
  type SearchSource,
} from '../../services/musicApi';
import { fetchCorsImageToIdb } from '../../utils/imageStore';

interface MusicSearchModalProps {
  open: boolean;
  mode: 'add' | 'replace-cover';
  initialQuery?: string;
  onClose: () => void;
  onSelect: (result: MusicSearchResult, cachedCoverSrc: string) => void;
}

const COUNTRIES: Array<{ code: ItunesCountry; label: string }> = [
  { code: 'jp', label: 'JP' },
  { code: 'cn', label: 'CN' },
  { code: 'tw', label: 'TW' },
  { code: 'us', label: 'US' },
  { code: 'gb', label: 'GB' },
];

export function MusicSearchModal({
  open,
  mode,
  initialQuery = '',
  onClose,
  onSelect,
}: MusicSearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [source, setSource] = useState<SearchSource>('itunes');
  const [country, setCountry] = useState<ItunesCountry>('jp');
  const [entity, setEntity] = useState<SearchEntity>('album');
  const [results, setResults] = useState<MusicSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  if (!open) return null;

  const runSearch = async (e?: FormEvent) => {
    e?.preventDefault();
    const term = query.trim();
    if (!term) return;
    setLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const items =
        source === 'itunes'
          ? await searchItunes(term, country, entity)
          : await searchMusicBrainz(term);
      setResults(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : '搜索失败，请稍后重试');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePick = async (item: MusicSearchResult) => {
    setImportingId(item.id);
    setError(null);
    try {
      const cachedSrc = await fetchCorsImageToIdb(item.hdCoverUrl, item.previewCoverUrl);
      onSelect(item, cachedSrc);
      onClose();
    } catch {
      setError('封面缓存失败，你可以改用本地图片上传或直接粘贴');
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="搜索专辑封面与元数据"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h3 className="modal-title">
            {mode === 'replace-cover' ? '搜索封面并同步艺人' : '搜索外部专辑 / 单曲封面'}
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭搜索窗口">
            <X size={15} />
          </button>
        </div>

        <div className="modal-body">
          <form className="search-controls" onSubmit={runSearch}>
            <div className="search-input-row">
              <input
                id="music-search-input"
                type="text"
                className="field-input"
                placeholder="输入专辑名、艺人或曲名（例如：Radiohead / 羊文学 / 草东没有派对）"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
                style={{ fontSize: '13px', padding: '8px 10px' }}
              />
              <button
                id="music-search-submit"
                type="submit"
                className="btn-primary"
                disabled={loading || !query.trim()}
                style={{ height: 36, minWidth: 84 }}
              >
                {loading ? <Loader2 size={14} className="spin" /> : <Search size={14} />}
                搜索
              </button>
            </div>

            <div className="search-meta-row">
              <div className="chip-row">
                <button
                  type="button"
                  className={`toggle-chip${source === 'itunes' ? ' is-active' : ''}`}
                  onClick={() => setSource('itunes')}
                >
                  Apple iTunes（高清）
                </button>
                <button
                  type="button"
                  className={`toggle-chip${source === 'musicbrainz' ? ' is-active' : ''}`}
                  onClick={() => setSource('musicbrainz')}
                >
                  MusicBrainz（独立/冷门）
                </button>
              </div>

              {source === 'itunes' && (
                <div className="chip-row">
                  <button
                    type="button"
                    className={`mini-pill${entity === 'album' ? ' is-active' : ''}`}
                    onClick={() => setEntity('album')}
                  >
                    专辑
                  </button>
                  <button
                    type="button"
                    className={`mini-pill${entity === 'song' ? ' is-active' : ''}`}
                    onClick={() => setEntity('song')}
                  >
                    单曲
                  </button>
                  <span style={{ width: 6 }} />
                  {COUNTRIES.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      className={`mini-pill${country === c.code ? ' is-active' : ''}`}
                      onClick={() => setCountry(c.code)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </form>

          {error && (
            <div
              style={{
                padding: '9px 12px',
                marginBottom: 12,
                borderRadius: 6,
                background: 'rgba(198,83,72,0.14)',
                border: '1px solid rgba(198,83,72,0.4)',
                color: '#f1b2ab',
                fontSize: 12,
              }}
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="search-empty">正在从 {source === 'itunes' ? 'iTunes' : 'MusicBrainz'} 检索封面…</div>
          ) : results.length > 0 ? (
            <div className="search-results-grid">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="search-result-card"
                  disabled={importingId !== null}
                  onClick={() => void handlePick(item)}
                >
                  <div style={{ position: 'relative', width: '100%' }}>
                    <img
                      src={item.previewCoverUrl}
                      alt={item.title}
                      className="search-result-cover"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.opacity = '0.2';
                      }}
                    />
                    {importingId === item.id && (
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'rgba(20,20,19,0.72)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 11,
                          color: '#fff',
                        }}
                      >
                        缓存高清封面…
                      </div>
                    )}
                  </div>
                  <div className="search-result-info">
                    <div className="search-result-title">{item.title}</div>
                    <div className="search-result-artist">{item.artist || '暂无艺人信息'}</div>
                    <div className="search-result-meta">
                      {[item.year, item.genre, item.subtitle].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : hasSearched ? (
            <div className="search-empty">未找到匹配结果，试试更换关键词、地区（JP/CN/US）或切换数据源。</div>
          ) : (
            <div className="search-empty">
              {mode === 'replace-cover'
                ? '选中后自动更新封面和艺人。结果缺少艺人时，保留原来的名字。'
                : '选中后自动添加封面、标题、艺人、年份和流派。'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
