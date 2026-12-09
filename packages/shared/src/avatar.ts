const DEFAULT_AVATAR_CROP_SIZE = 256;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolvePromise, rejectPromise) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolvePromise(reader.result);
      else rejectPromise(new Error('读取头像失败'));
    };
    reader.onerror = () => rejectPromise(new Error('读取头像失败'));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolvePromise, rejectPromise) => {
    const image = new Image();
    image.onload = () => resolvePromise(image);
    image.onerror = () => rejectPromise(new Error('头像图片解析失败'));
    image.src = dataUrl;
  });
}

function pngDataUrlToBlob(dataUrl: string): Blob {
  const prefix = 'data:image/png;base64,';
  if (!dataUrl.startsWith(prefix)) throw new Error('头像裁剪失败');
  const encoded = dataUrl.slice(prefix.length);
  if (!encoded) throw new Error('头像裁剪失败');

  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: 'image/png' });
}

/**
 * 在浏览器中把头像居中取正方形并裁剪成圆形，导出透明背景的 PNG。
 */
export async function cropAvatarToCircle(file: File, size = DEFAULT_AVATAR_CROP_SIZE): Promise<File> {
  const sourceDataUrl = await readAsDataUrl(file);
  const image = await loadImage(sourceDataUrl);
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  if (!side) throw new Error('头像图片无效');

  const outputSize = Math.max(1, Math.min(Math.floor(size), Math.floor(side)));
  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('当前浏览器不支持头像裁剪');

  context.clearRect(0, 0, outputSize, outputSize);
  context.imageSmoothingQuality = 'high';
  context.beginPath();
  context.arc(outputSize / 2, outputSize / 2, outputSize / 2, 0, Math.PI * 2);
  context.closePath();
  context.clip();
  context.drawImage(
    image,
    (image.naturalWidth - side) / 2,
    (image.naturalHeight - side) / 2,
    side,
    side,
    0,
    0,
    outputSize,
    outputSize
  );

  const blob = pngDataUrlToBlob(canvas.toDataURL('image/png'));
  const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, 200) || 'avatar';
  return new File([blob], `${baseName}-circle.png`, { type: 'image/png' });
}
