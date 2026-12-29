import { GalleryHorizontal, Images, LayoutGrid, ListMusic, NotebookTabs, PanelsTopLeft } from 'lucide-react';

export const archiveOptions = {
  albums: [
    ['classic', '原版特刊', PanelsTopLeft, '插画刊头和专辑榜单'],
    ['grid', '分页封面墙', LayoutGrid, '每页 9–25 张，自动分页'],
  ],
  lives: [
    ['squares', '方图三场', GalleryHorizontal, '每场 1–5 张照片'],
    ['lineup', '演出回顾', ListMusic, 'RECAP · 纯文字或图文同页'],
    ['flyers', '海报拼接', Images, '多张宣传海报拼成一张'],
    ['classic', '原版长图', NotebookTabs, '现场照片与演出短评'],
  ],
} as const;
