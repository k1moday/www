import type { ProfileMeta } from '../../types/zine';

interface MetaEditorPanelProps {
  meta: ProfileMeta;
  mode: 'albums' | 'lives';
  compact: boolean;
  lineup: boolean;
  illustrated: boolean;
  onChange: (patch: Partial<ProfileMeta>) => void;
}

export function MetaEditorPanel({ meta, onChange, mode, compact, lineup, illustrated }: MetaEditorPanelProps) {
  const key = mode === 'albums' ? 'albumSectionTitle' : 'liveSectionTitle';
  if (compact) return (
    <div className="field-group">
      <label className="field-label">年份</label>
      <input className="field-input" value={meta.year} onChange={e => onChange({ year: e.target.value })} />
      {illustrated && <>
        <label className="field-label">刊号</label>
        <input className="field-input" value={meta.issueNumber} onChange={e => onChange({ issueNumber: e.target.value })} />
        <label className="field-label">特刊主标题</label>
        <textarea rows={2} aria-label="特刊主标题" className="field-textarea" value={meta.title}
          onChange={e => onChange({ title: e.target.value })} />
        {lineup && <>
          <label className="field-label">副标题</label>
          <input className="field-input" value={meta.subtitle} onChange={e => onChange({ subtitle: e.target.value })} />
        </>}
      </>}
      {(!lineup || illustrated) && <>
        <label className="field-label">页面标题</label>
        <input className="field-input" value={meta[key]} onChange={e => onChange({ [key]: e.target.value })} />
      </>}
      <label className="field-label">署名 / 昵称</label>
      <input className="field-input" value={meta.author} onChange={e => onChange({ author: e.target.value })} />
    </div>
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">年份</label>
          <input
            type="text"
            className="field-input"
            value={meta.year}
            onChange={(e) => onChange({ year: e.target.value })}
          />
        </div>
        <div className="field-group">
          <label className="field-label">刊号</label>
          <input
            type="text"
            className="field-input"
            value={meta.issueNumber}
            onChange={(e) => onChange({ issueNumber: e.target.value })}
          />
        </div>
      </div>

      <div className="field-group">
        <label className="field-label">特刊主标题</label>
        <textarea
          rows={2}
          aria-label="特刊主标题"
          className="field-textarea"
          value={meta.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </div>

      <div className="field-group">
        <label className="field-label">副标题（英文/编号）</label>
        <input
          type="text"
          className="field-input"
          value={meta.subtitle}
          onChange={(e) => onChange({ subtitle: e.target.value })}
        />
      </div>

      <div className="field-row">
        <div className="field-group">
          <label className="field-label">署名 / 昵称</label>
          <input
            type="text"
            className="field-input"
            value={meta.author}
            onChange={(e) => onChange({ author: e.target.value })}
          />
        </div>
        <div className="field-group">
          <label className="field-label">数据角标</label>
          <input
            type="text"
            className="field-input"
            value={meta.statsText}
            onChange={(e) => onChange({ statsText: e.target.value })}
          />
        </div>
      </div>

      <div className="field-group">
        <label className="field-label">{mode === 'albums' ? '专辑栏标题' : '现场栏标题'}</label>
        <input className="field-input" value={meta[key]} onChange={e => onChange({ [key]: e.target.value })} />
      </div>

      <div className="field-group">
        <label className="field-label">页脚签名行</label>
        <input
          type="text"
          className="field-input"
          value={meta.signatureLine}
          onChange={(e) => onChange({ signatureLine: e.target.value })}
        />
      </div>
    </div>
  );
}
