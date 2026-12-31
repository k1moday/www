import { ImagePlus } from 'lucide-react';
import { archiveOptions } from './archiveOptions';
import { showArtwork } from '../../utils/showArtwork';
import type { PosterSettings, ZineDocument } from '../../types/zine';
import { bookLayout, gridSizes } from '../../utils/pageLayout';

interface ControlsProps {
  doc: ZineDocument;
  onUpdate: (patch: Partial<PosterSettings>) => void;
  onSwitch: (patch: Partial<PosterSettings>) => void;
  onPickPosters: () => void;
}

function Choice<T extends string | number>({ title, value, options, set }: {
  title: string; value: T; options: ReadonlyArray<readonly [T, string]>; set: (value: T) => void;
}) {
  return (
    <div className="page-choice">
      <h3 className="inspector-title">{title}</h3>
      <div role="group" aria-label={title}>
        {options.map(([key, label]) => <button type="button" key={key} aria-pressed={value === key}
          onClick={() => set(key)}>{label}</button>)}
      </div>
    </div>
  );
}

export function PageControls({ doc, onUpdate, onSwitch, onPickPosters }: ControlsProps) {
  const { settings: s } = doc;
  const { layout, count, order, recap } = bookLayout(doc);
  const live = doc.viewMode === 'lives';
  return (
    <section className="inspector-section archive-controls">
      <h3 className="inspector-title">{live ? '现场版式' : '专辑版式'}<span>{count > 1 ? count + ' 页' : ''}</span></h3>
      <div className="page-modes">
        {archiveOptions[doc.viewMode].map(([key, label, Icon]) => (
          <button key={key} type="button" aria-pressed={layout === key}
            onClick={() => onSwitch(key === 'grid' || (key === 'classic' && !live)
              ? { albumPage: key } : { livePage: key })}>
            <Icon size={17} strokeWidth={1.6} /> {label}
          </button>
        ))}
      </div>
      {(layout === 'squares' || layout === 'lineup') && (
        <Choice title="现场风格" options={[['signal', '虹彩光碟'], ['portrait', '人物插画'], ['original', '原版']]}
          value={s.livePaper ?? 'signal'} set={livePaper => onUpdate({ livePaper })} />
      )}
      {layout === 'squares' && <>
        <p>每页三场，每场 1–5 张方图。点击照片可调整取景，翻页时编号连续。</p>
        <Choice title="照片展示" options={[[0, '全部方图'], [1, '只看主图']]} value={Number(s.mainPhotoOnly ?? false)}
          set={v => onUpdate({ mainPhotoOnly: Boolean(v) })} />
        <Choice title="主行文字" options={[['artist', '艺人'], ['title', '演出名称']]} value={s.squareCaption ?? 'artist'}
          set={squareCaption => onUpdate({ squareCaption })} />
      </>}
      {layout === 'lineup' && <>
        <Choice title="多日音乐节" options={[[1, '合并展示'], [0, '按天分开']]}
          value={Number(s.lineupGroupFestivals !== false)}
          set={v => onUpdate({ lineupGroupFestivals: Boolean(v) })} />
        {recap && s.lineupGroupFestivals !== false && (
          <p>同名、同地点且日期连续的音乐节共用一个编号，阵容按天保留。{doc.liveShows.length} 条记录，共 {recap.entries.length} 场。</p>
        )}
        <Choice title="回顾列数" options={[[2, '2 列'], [3, '3 列'], [4, '4 列'], [5, '5 列']]}
          value={s.lineupColumns ?? 2} set={lineupColumns => onUpdate({ lineupColumns })} />
        {doc.liveShows.length > 3 && <Choice title="场次对齐" options={[['rows', '逐行对齐'], ['columns', '错落分栏']]}
          value={s.lineupFlow ?? ((s.lineupColumns ?? 2) > 2 ? 'rows' : 'columns')}
          set={lineupFlow => onUpdate({ lineupFlow })} />}
        <p>加列会同步加宽画布。相机标记表示该场有拍摄记录。</p>
        <Choice title="回顾内容" options={[[0, '纯文字'], [1, '图文同页']]} value={Number(s.lineupWithArt ?? false)}
          set={v => onUpdate({ lineupWithArt: Boolean(v) })} />
        {s.lineupWithArt && <>
          <button className="btn-secondary" type="button" onClick={onPickPosters}>
            <ImagePlus size={14} /> 批量导入海报
          </button>
          <p>已配图 {showArtwork(doc).size} / {doc.liveShows.length} 条。
            {recap && recap.entries.length < doc.liveShows.length
              ? '合并时使用最早有海报的那一天，切回按天展示可查看各天原图。'
              : '导入时按当前顺序补齐缺图，点场次可单独换图。'}</p>
        </>}
        <label className="field-label">艺人总数
          <input type="number" min={0} aria-label="艺人总数" className="field-input" placeholder="自动"
            value={s.lineupArtistCount ?? ''} onChange={e => onUpdate({
              lineupArtistCount: e.target.value === '' ? undefined : Math.max(0, Math.floor(Number(e.target.value))),
            })} />
        </label>
        <p>留空按艺人名自动去重，也可以填入原始统计。</p>
      </>}
      {layout === 'lineup' && (
        <Choice title="场次顺序" options={doc.flyers?.some(f => f.showIds?.length)
          ? [['manual', '手动排序'], ['date', '日期顺序'], ['flyers', '海报顺序']]
          : [['manual', '手动排序'], ['date', '日期从早到晚']]}
          value={order} set={lineupOrder => onUpdate({ lineupOrder })} />
      )}
      {layout === 'squares' && (
        <Choice title="场次顺序" options={[['manual', '手动排序'], ['date', '日期从早到晚']]}
          value={s.squareOrder ?? 'manual'} set={squareOrder => onUpdate({ squareOrder })} />
      )}
      {layout === 'grid' && <>
        <p>按顺序填满一页后自动续页，换页保留排名。可在导出设置里打包所有页面。</p>
        <Choice title="每页专辑数" options={gridSizes.map(n => [n, n + ' 张'] as const)} value={s.albumPageSize ?? 12}
          set={albumPageSize => onUpdate({ albumPageSize })} />
        <Choice title="封面说明" options={[[1, '标题和艺人'], [0, '仅标题']]} value={Number(s.albumFields.artist)}
          set={v => onUpdate({ albumFields: { ...s.albumFields, artist: Boolean(v) } })} />
        <label className="field-label">起始排名
          <input type="number" className="field-input" min={1} max={999} value={s.albumStartRank}
            onChange={e => onUpdate({ albumStartRank: Math.min(999, Math.max(1, Math.floor(Number(e.target.value)))) })} />
        </label>
      </>}
      {layout === 'flyers' && <>
        <p>3∶4 竖幅拼接。首张放在左上角，其余按顺序铺满画面。{!doc.flyers?.length && '当前展示示例，点击画布导入海报。'}</p>
        <Choice title="拼接方式" options={[['cascade', '大小递进'], ['even', '均匀排列']]} value={s.flyerLayout ?? 'cascade'}
          set={flyerLayout => onUpdate({ flyerLayout })} />
        <Choice title="图片适配" options={[['cover', '裁切铺满'], ['contain', '完整保留']]} value={s.flyerFit ?? 'cover'}
          set={flyerFit => onUpdate({ flyerFit })} />
      </>}
    </section>
  );
}
