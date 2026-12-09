import { afterEach, describe, expect, it, vi } from 'vitest';
import { cropAvatarToCircle } from '../../../packages/shared/src/avatar';

class FakeFileReader {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  result: string | ArrayBuffer | null = null;

  readAsDataURL(): void {
    this.result = `data:image/png;base64,${Buffer.from('source').toString('base64')}`;
    queueMicrotask(() => this.onload?.());
  }
}

class FakeImage {
  naturalWidth = 400;
  naturalHeight = 200;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;

  set src(_value: string) {
    queueMicrotask(() => this.onload?.());
  }
}

describe('cropAvatarToCircle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('居中取正方形、按圆形裁剪并导出透明 PNG', async () => {
    const clearRect = vi.fn();
    const beginPath = vi.fn();
    const arc = vi.fn();
    const closePath = vi.fn();
    const clip = vi.fn();
    const drawImage = vi.fn();
    const toDataURL = vi.fn(() => `data:image/png;base64,${Buffer.from('cropped').toString('base64')}`);
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({ clearRect, beginPath, arc, closePath, clip, drawImage, imageSmoothingQuality: 'low' })),
      toDataURL
    };

    vi.stubGlobal('FileReader', FakeFileReader);
    vi.stubGlobal('Image', FakeImage);
    vi.stubGlobal('document', { createElement: vi.fn(() => canvas) });

    const cropped = await cropAvatarToCircle(new File(['source'], 'photo.jpg', { type: 'image/jpeg' }), 128);

    expect(cropped.name).toBe('photo-circle.png');
    expect(cropped.type).toBe('image/png');
    expect(await cropped.text()).toBe('cropped');
    expect(canvas.width).toBe(128);
    expect(canvas.height).toBe(128);
    expect(clearRect).toHaveBeenCalledWith(0, 0, 128, 128);
    expect(arc).toHaveBeenCalledWith(64, 64, 64, 0, Math.PI * 2);
    expect(clip).toHaveBeenCalledOnce();
    expect(clip.mock.invocationCallOrder[0]).toBeLessThan(drawImage.mock.invocationCallOrder[0]);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 100, 0, 200, 200, 0, 0, 128, 128);
    expect(toDataURL).toHaveBeenCalledWith('image/png');
  });
});
