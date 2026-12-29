import type { CollagePreset } from '../types/zine';

export interface CollageOption {
  id: CollagePreset;
  label: string;
  desc: string;
}

export function getCollageOptionsForCount(count: number): CollageOption[] {
  if (count <= 1) {
    return [{ id: 'auto', label: '单幅宽银幕', desc: '全宽主视觉' }];
  }
  if (count === 2) {
    return [
      { id: 'split-even', label: '对开双拼', desc: '左右 1:1 平衡' },
      { id: 'hero-inset', label: '主图画中画', desc: '大图 + 右下贴图' },
      { id: 'stack', label: '上下胶片', desc: '纵向电影双格' },
    ];
  }
  if (count === 3) {
    return [
      { id: 'hero-left', label: '左大右二', desc: '黄金杂志比例' },
      { id: 'hero-top', label: '上大下二', desc: '海报主次分层' },
      { id: 'triptych', label: '三联平铺', desc: '等宽三格并列' },
    ];
  }
  if (count === 4) {
    return [
      { id: 'grid-2x2', label: '田字四格', desc: '经典方正画册' },
      { id: 'hero-strip', label: '上大下三', desc: '主图 + 三联条' },
      { id: 'editorial-1-3', label: '左大右三', desc: '主舞台 + 细节柱' },
    ];
  }
  return [
    { id: 'hero-quad', label: '1+4 焦点', desc: '主图 + 2×2 矩阵' },
    { id: 'mosaic-2-3', label: '2+3 杂志', desc: '上双下三错落' },
    { id: 'filmstrip-1-4', label: '1+4 底片条', desc: '宽幅 + 四联胶片' },
    { id: 'scrapbook-5', label: '错落画报', desc: '非对称 5 图拼贴' },
  ];
}

export function resolveCollagePreset(count: number, preset: CollagePreset): CollagePreset {
  const options = getCollageOptionsForCount(count);
  if (preset !== 'auto' && options.some((opt) => opt.id === preset)) {
    return preset;
  }
  return options[0].id;
}
