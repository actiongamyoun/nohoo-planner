// ─────────────────────────────────────────────
// Share / Export helpers
// ─────────────────────────────────────────────

import { toPng } from 'html-to-image';

export async function exportAsImage(element, filename = 'nohoo.png') {
  if (!element) throw new Error('대상 요소 없음');
  const dataUrl = await toPng(element, {
    backgroundColor: '#F5EFE6',
    pixelRatio: 2,
    cacheBust: true,
  });
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// 데이터 export/import (JSON)
export function exportPlanAsJson(plan) {
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    plan,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `nohoo-plan-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function importPlanFromJson(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  if (!data.plan) throw new Error('잘못된 파일 형식');
  return data.plan;
}
