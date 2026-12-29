import type { ProfileMeta } from '../types/zine';

export function formatCatalogVersion(issueNumber: string): string {
  const trimmed = issueNumber.trim();
  if (/^\d+\.\d+$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/\d+/);
  if (match) return `${parseInt(match[0], 10)}.0`;
  return '1.0';
}

export function formatShortDateCode(meta: ProfileMeta): string {
  const cleanIssue = meta.issueNumber.replace(/\s+/g, '');
  return cleanIssue ? `${meta.year} / ${cleanIssue}` : meta.year;
}

export function extractEvidenceCode(meta: ProfileMeta): string {
  const match = meta.issueNumber.match(/\d+/);
  if (match) return match[0].padStart(2, '0');
  return meta.year.slice(-2) || '01';
}
