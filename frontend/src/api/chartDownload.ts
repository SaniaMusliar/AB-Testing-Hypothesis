import { toPng } from 'html-to-image';
import JSZip from 'jszip';

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForCharts(container: HTMLElement) {
  // Wait for Recharts animations + layout to settle
  await sleep(400);
  const wrappers = container.querySelectorAll('.recharts-wrapper svg');
  for (const svg of Array.from(wrappers)) {
    if (svg.getBoundingClientRect().width === 0) await sleep(300);
  }
}

export async function downloadAllChartsAsZip(containerId: string, zipName: string) {
  const container = document.getElementById(containerId);
  if (!container) return;

  await waitForCharts(container);

  const cards = Array.from(container.querySelectorAll('.glass')).filter((el) =>
    el.querySelector('.recharts-wrapper')
  ) as HTMLElement[];

  if (cards.length === 0) {
    alert('No charts found to export.');
    return;
  }

  const zip = new JSZip();
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const bg = isLight ? '#ffffff' : '#0f1629';
  const textColor = isLight ? '#0f172a' : '#e2e8f0';
  let successCount = 0;
  const failedTitles: string[] = [];

  // Sequential export — avoids concurrent-render race conditions
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const titleEl = card.querySelector('h2');
    const title = titleEl?.textContent?.trim() || `chart_${i + 1}`;
    const safeName = title.replace(/[^a-z0-9]+/gi, '_').toLowerCase();

    try {
      const dataUrl = await toPng(card, {
        backgroundColor: bg,
        pixelRatio: 3, // IEEE-quality resolution
        cacheBust: true,
        skipFonts: false,
      });

      const img = new Image();
      img.src = dataUrl;
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
      });

      // Composite with caption
      const captionHeight = 48;
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height + captionHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      ctx.fillStyle = textColor;
      ctx.font = `${28}px "Times New Roman", Times, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(title, canvas.width / 2, img.height + 32);

      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );

      if (blob && blob.size > 0) {
        zip.file(`${String(i + 1).padStart(2, '0')}_${safeName}.png`, blob);
        successCount++;
      } else {
        failedTitles.push(title);
      }
    } catch (err) {
      console.warn(`Chart export failed: ${title}`, err);
      failedTitles.push(title);
    }
    // Small delay between captures prevents layout thrashing on slower devices
    await sleep(120);
  }

  if (successCount === 0) {
    alert('Chart export failed. Please try again after the page fully loads.');
    return;
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${zipName}.zip`;
  a.click();
  URL.revokeObjectURL(url);

  if (failedTitles.length > 0) {
    alert(`Exported ${successCount} chart(s). ${failedTitles.length} failed: ${failedTitles.join(', ')}`);
  }
}