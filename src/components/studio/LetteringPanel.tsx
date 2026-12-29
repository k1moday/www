import { coverPicture, defaultTitleSpacing, letteringDefaults } from '../../data/editions';
import { useRef } from 'react';
import { RotateCcw, Shuffle } from 'lucide-react';
import type { PosterSettings } from '../../types/zine';

interface LetteringProps {
  live: boolean;
  settings: PosterSettings;
  title: string;
  onTitle: (value: string) => void;
  onUpdate: (patch: Partial<PosterSettings>, recordHistory?: boolean) => void;
  inlineTitle: boolean;
}

function Choices<T extends string>({ name, options, value, set }: {
  name: string;
  options: Array<[T, string]>;
  value: T;
  set: (value: T) => void;
}) {
  return (
    <div className="art-options" role="group" aria-label={name}>
      {options.map(([id, label]) => (
        <button key={id} type="button" data-choice={id} aria-pressed={value === id}
          onClick={() => set(id)}>{label}</button>
      ))}
    </div>
  );
}

function Dial({ name, value, min, max, unit, set }: {
  name: string; value: number; min: number; max: number; unit: string; set: (value: number, recordHistory: boolean) => void;
}) {
  // A continuous mouse/touch drag is one undo step. Keyboard changes remain separate.
  const dragging = useRef(false);
  const changed = useRef(false);
  return (
    <label className="art-dial">
      <span>{name}</span>
      <input type="range" min={min} max={max} value={value} aria-label={name}
        onPointerDown={() => { dragging.current = true; changed.current = false; }}
        onPointerUp={() => { dragging.current = false; }}
        onPointerCancel={() => { dragging.current = false; }}
        onBlur={() => { dragging.current = false; }}
        onChange={(event) => {
          set(Number(event.target.value), !dragging.current || !changed.current);
          changed.current = true;
        }} />
      <output>{value}{unit}</output>
    </label>
  );
}

export function LetteringPanel({ live, settings, title, onTitle, onUpdate, inlineTitle }: LetteringProps) {
  const pictureBook = settings.theme === 'playbook';
  const signal = settings.theme === 'signal';
  const defaults = letteringDefaults(settings.theme);
  const {
    titleFace = defaults.titleFace, titleScale = 100, titleAngle = 0, titleSpacing = defaultTitleSpacing(titleFace),
    titleEffect = defaults.titleEffect, sliceDepth = defaults.sliceDepth,
    dissolvePattern = defaults.dissolvePattern, dissolveSeed = defaults.dissolveSeed,
    pictureSize = 100, paperBits = true,
  } = settings;
  const pictureSide = coverPicture(settings, live);
  const showCover = () => onUpdate({ headerVariant: 'masthead', compactInlineTitle: false });
  return (
    <div className="sidebar-scroll lettering-tools">
      <section className="inspector-section">
        <h3 className="inspector-title">主标题
          <button type="button" className="art-reset" onClick={() => onUpdate(defaults)}><RotateCcw size={12} /> 恢复字样</button>
        </h3>
        {settings.headerVariant === 'none' && !inlineTitle &&
          <button type="button" className="btn-secondary" onClick={showCover}>显示刊头与标题</button>}
        <textarea className="field-input" rows={2} value={title} aria-label="主标题文字" placeholder="输入主标题，按回车换行"
          onChange={event => onTitle(event.target.value)} />
        <Choices name="艺术字" value={titleFace}
          options={[['cutout', '剪纸'], ['ink', '手写'], ['xiaowei', '小薇'], ['matataki', '明朝'], ['fine', '细字'], ['original', '原字']]}
          set={titleFace => onUpdate({ titleFace })} />
        <Choices name="文字效果" value={titleEffect}
          options={[['plain', '原色'], ['dissolve', '溶解'], ['glitch', '切片'], ['echo', '叠印'], ['outline', '描边']]}
          set={titleEffect => onUpdate({ titleEffect })} />
        {titleEffect === 'dissolve' && (
          <div className="dissolve-options">
            <div className="dissolve-tools">
              <span>碎片分布</span>
              <button type="button" className="art-reset" onClick={() => onUpdate({ dissolveSeed: dissolveSeed + 1 })}>
                <Shuffle size={12} /> 换一组落点
              </button>
            </div>
            <Choices name="碎片分布" value={dissolvePattern}
              options={[['notch', 'A 缺口'], ['dust', 'B 散点'], ['offset', 'C 错印'], ['space', 'D 留白']]}
              set={dissolvePattern => onUpdate({ dissolvePattern })} />
          </div>
        )}
        {(titleEffect === 'dissolve' || titleEffect === 'glitch') && (
          <Dial name={titleEffect === 'dissolve' ? '溶解强度' : '切片强度'} value={sliceDepth} unit="%" min={0} max={100}
            set={(sliceDepth, record) => onUpdate({ sliceDepth }, record)} />
        )}
        <Dial name="字号" value={titleScale} unit="%" min={65} max={145} set={(titleScale, record) => onUpdate({ titleScale }, record)} />
        <Dial name="字距" value={titleSpacing} unit="%" min={-5} max={35} set={(titleSpacing, record) => onUpdate({ titleSpacing }, record)} />
        <Dial name="旋转" value={titleAngle} unit="°" min={-8} max={8} set={(titleAngle, record) => onUpdate({ titleAngle }, record)} />
      </section>
      {(pictureBook || signal) && (
        <section className="inspector-section">
          <h3 className="inspector-title">{signal ? '插画构图' : '小小采样员'}</h3>
          {settings.headerVariant !== 'masthead' || inlineTitle ? (
            <button type="button" className="btn-secondary" onClick={showCover}>恢复插画刊头</button>
          ) : (
            <>
              <Choices name="插画位置" value={pictureSide}
                options={live && signal
                  ? [['disc', '光碟'], ['left', '居左'], ['center', '居中'], ['right', '居右'], ['hidden', '隐藏']]
                  : [['left', '居左'], ['center', '居中'], ['right', '居右'], ['hidden', '隐藏']]}
                set={pictureSide => onUpdate({ pictureSide: pictureSide === 'disc' ? undefined : pictureSide })} />
              {pictureSide !== 'hidden' && pictureSide !== 'disc' &&
                <Dial name="插画大小" value={pictureSize} unit="%" min={45} max={115} set={(pictureSize, record) => onUpdate({ pictureSize }, record)} />}
              <label className="art-bits">
                <input type="checkbox" checked={paperBits} onChange={e => onUpdate({ paperBits: e.target.checked })} />
                {signal ? '通道色条与顶部加号' : '格纹胶带与铅笔线'}
              </label>
            </>
          )}
        </section>
      )}
    </div>
  );
}
