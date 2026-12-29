import { DissolveTitle } from './DissolveTitle';
import { defaultTitleSpacing, letteringDefaults } from '../../data/editions';
import type { CSSProperties, ReactNode } from 'react';
import type { PosterSettings } from '../../types/zine';

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function SliceText({ children, depth }: { children: ReactNode; depth: number }) {
  if (!depth) return children;
  return (
    <span className="slice-text" style={{ '--slice': `${depth / 450}em` } as CSSProperties}>
      <span className="slice-base">{children}</span>
      <span className="slice-a" aria-hidden="true">{children}</span>
      <span className="slice-b" aria-hidden="true">{children}</span>
    </span>
  );
}

export function ArtTitle({ text, settings }: { text: string; settings: PosterSettings }) {
  const defaults = letteringDefaults(settings.theme);
  const {
    titleFace = defaults.titleFace,
    titleScale = 100, titleSpacing = defaultTitleSpacing(titleFace), titleAngle = 0,
    titleEffect = defaults.titleEffect, sliceDepth = defaults.sliceDepth,
    dissolvePattern = defaults.dissolvePattern, dissolveSeed = defaults.dissolveSeed,
  } = settings;
  if (!text.includes('\n') && titleFace === 'original' && titleScale === 100 && !titleSpacing && !titleAngle && titleEffect === 'plain') {
    return text;
  }
  const style = {
    fontSize: `${titleScale}%`,
    '--title-tracking': `${titleSpacing / 100}em`,
    letterSpacing: titleSpacing ? `${titleSpacing / 100}em` : undefined,
    transform: `rotate(${titleAngle}deg)`,
  };
  const dissolve = titleEffect === 'dissolve' && sliceDepth > 0;
  const glyphs = titleFace === 'cutout'
    ? Array.from(segmenter.segment(text), ({ segment, index }) =>
        /\s/.test(segment) ? segment : <i key={index}>{segment}</i>)
    : text;
  return (
    <span className="art-title" lang={/[\u3040-\u30ff]/.test(text) ? 'ja' : undefined} data-face={titleFace} data-effect={titleEffect} style={style}>
      {dissolve ? (
        <DissolveTitle key={`${settings.theme}-${titleFace}-${titleSpacing}`}
          strength={sliceDepth} pattern={dissolvePattern} seed={dissolveSeed}>
          {glyphs}
        </DissolveTitle>
      ) : titleEffect === 'glitch' ? <SliceText depth={sliceDepth}>{glyphs}</SliceText> : glyphs}
    </span>
  );
}
