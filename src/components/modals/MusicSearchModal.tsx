import { useEffect, useRef, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import type { MusicSearchResult } from '../../types/zine';
import {
  searchItunes,
  searchMusicBrainz,
  type ItunesCountry,
  type MusicSearchPage,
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
  const [filters, setFilters] = useState<{
    query: string;
    source: SearchSource;
    country: ItunesCountry;
    entity: SearchEntity;
  }>({ query: initialQuery, source: 'itunes', country: 'jp', entity: 'album' });
  const { query, source, country, entity } = filters;
  const [page, setPage] = useState<MusicSearchPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moreFailed, setMoreFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const results = page?.items ?? [];
  const next = page?.next;

  useEffect(() => () => request.current?.abort(), []);

  if (!open) return null;

  const updateFilter = <K extends keyof typeof filters>(key: K, value: (typeof filters)[K]) => {
    if (filters[key] === value) return;
    request.current?.abort();
    request.current = null;
    setFilters({ ...filters, [key]: value });
    setPage(null);
    setLoading(false);
    setError(null);
    setMoreFailed(false);
  };

  const runSearch = async (cursor?: number) => {
    const term = query.trim();
    if (!term || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    if (cursor === undefined) {
      setPage(null);
      listRef.current?.scrollTo(0, 0);
      listRef.current?.focus({ preventScroll: true });
    }
    setLoading(true);
    setError(null);
    setMoreFailed(false);
    try {
      const batch =
        source === 'itunes'
          ? await searchItunes(term, country, entity, cursor, controller.signal)
          : await searchMusicBrainz(term, cursor, controller.signal);
      if (controller.signal.aborted) return;
      const merged = new Map<string, MusicSearchResult>();
      if (cursor !== undefined) {
        for (const item of results) merged.set(item.id, item);
      }
      for (const item of batch.items) merged.set(item.id, item);
      setPage({ items: [...merged.values()], next: batch.next });
    } catch (err) {
      if (controller.signal.aborted) return;
      if (cursor !== undefined) setMoreFailed(true);
      else setError(err instanceof Error ? err.message : '搜索失败，请稍后重试');
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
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
      <div className="modal-card music-search-modal">
        <div className="modal-header">
          <h3 className="modal-title">
            {mode === 'replace-cover' ? '搜索封面并同步艺人' : '搜索外部专辑 / 单曲封面'}
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭搜索窗口">
            <X size={15} />
          </button>
        </div>

        <div className="search-toolbar">
          <form
            className="search-controls"
            onSubmit={(event) => {
              event.preventDefault();
              void runSearch();
            }}
          >
            <div className="search-input-row">
              <input
                id="music-search-input"
                type="text"
                className="field-input"
                placeholder="输入专辑名、艺人或曲名（例如：Radiohead / 羊文学 / 草东没有派对）"
                value={query}
                onChange={(e) => updateFilter('query', e.target.value)}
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
                {loading && !page ? <Loader2 size={14} className="spin" /> : <Search size={14} />}
                搜索
              </button>
            </div>

            <div className="search-meta-row">
              <div className="chip-row">
                <button
                  type="button"
                  className={`toggle-chip${source === 'itunes' ? ' is-active' : ''}`}
                  onClick={() => updateFilter('source', 'itunes')}
                >
                  Apple iTunes（高清）
                </button>
                <button
                  type="button"
                  className={`toggle-chip${source === 'musicbrainz' ? ' is-active' : ''}`}
                  onClick={() => updateFilter('source', 'musicbrainz')}
                >
                  MusicBrainz（独立/冷门）
                </button>
              </div>

              {source === 'itunes' && (
                <div className="chip-row">
                  <button
                    type="button"
                    className={`mini-pill${entity === 'album' ? ' is-active' : ''}`}
                    onClick={() => updateFilter('entity', 'album')}
                  >
                    专辑
                  </button>
                  <button
                    type="button"
                    className={`mini-pill${entity === 'song' ? ' is-active' : ''}`}
                    onClick={() => updateFilter('entity', 'song')}
                  >
                    单曲
                  </button>
                  <span style={{ width: 6 }} />
                  {COUNTRIES.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      className={`mini-pill${country === c.code ? ' is-active' : ''}`}
                      onClick={() => updateFilter('country', c.code)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </form>

          {error && (
            <div className="search-error" role="alert">{error}</div>
          )}
        </div>

        <div
          ref={listRef}
          className="modal-body search-results-scroll"
          role="region"
          aria-label="搜索结果"
          tabIndex={0}
          onScroll={({ currentTarget: list }) => {
            if (next == null || loading || moreFailed) return;
            if (list.scrollHeight - list.scrollTop - list.clientHeight < 150) {
              void runSearch(next);
            }
          }}
        >
          {loading && !page ? (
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
          ) : next === null ? (
            <div className="search-empty">未找到匹配结果，试试更换关键词、地区（JP/CN/US）或切换数据源。</div>
          ) : !page && !error ? (
            <div className="search-empty">
              {mode === 'replace-cover'
                ? '选中后自动更新封面和艺人。结果缺少艺人时，保留原来的名字。'
                : '选中后自动添加封面、标题、艺人、年份和流派。'}
            </div>
          ) : null}
          {(results.length > 0 || next != null) && (
            <div className="search-status" role="status">
              {results.length > 0 && <span>已显示 {results.length} 条</span>}
              {next != null && (
                <button
                  type="button"
                  className="search-more"
                  disabled={loading}
                  onClick={() => void runSearch(next)}
                >
                  {loading ? '正在加载…' : moreFailed ? '加载失败，点击重试' : '加载更多'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
