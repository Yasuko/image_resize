import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import LogoutButton from './components/LogoutButton';

type FormatOption = 'jpg' | 'png';
type SizeMode = 'preset' | 'width' | 'height' | 'percentage';

type ImageItem = {
  id: string;
  file: File;
  previewUrl: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  processedBlob?: Blob;
  processedSize?: { width: number; height: number };
  processedFormat?: FormatOption;
  originalSize?: { width: number; height: number };
  errorMessage?: string;
};

type PresetSize = {
  key: string;
  label: string;
  width: number;
  height: number;
};

type ResizeSettings = {
  mode: SizeMode;
  presetKey?: string;
  widthValue?: number;
  heightValue?: number;
  percentageValue?: number;
};

const presetSizes: PresetSize[] = [
  { key: '1920x1080', label: '1920 x 1080 (FHD)', width: 1920, height: 1080 },
  { key: '1280x720', label: '1280 x 720 (HD)', width: 1280, height: 720 },
  { key: '1024x768', label: '1024 x 768 (XGA)', width: 1024, height: 768 },
  { key: '800x600', label: '800 x 600 (SVGA)', width: 800, height: 600 },
  { key: '640x480', label: '640 x 480 (VGA)', width: 640, height: 480 },
  { key: '1080x1080', label: '1080 x 1080 (Square)', width: 1080, height: 1080 },
];

const createId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
};

const loadImage = (file: File): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve(image);
      URL.revokeObjectURL(image.src);
    };
    image.onerror = () => {
      reject(new Error('画像の読み込みに失敗しました'));
      URL.revokeObjectURL(image.src);
    };
    image.src = URL.createObjectURL(file);
  });
};

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('画像の変換に失敗しました'));
        return;
      }
      resolve(blob);
    }, type, quality);
  });
};

const sanitizeFileName = (name: string) => name.replace(/\.[^./]+$/, '');

const clampToPositiveInt = (value: number, fallback: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    return Math.max(1, Math.round(fallback));
  }
  return Math.max(1, Math.round(value));
};

const computeTargetSize = (
  originalWidth: number,
  originalHeight: number,
  settings: ResizeSettings,
): { width: number; height: number } => {
  switch (settings.mode) {
    case 'preset': {
      const preset = presetSizes.find((item) => item.key === settings.presetKey) ?? presetSizes[0];
      return { width: preset.width, height: preset.height };
    }
    case 'width': {
      const width = clampToPositiveInt(settings.widthValue ?? originalWidth, originalWidth);
      const ratio = width / originalWidth;
      return { width, height: clampToPositiveInt(originalHeight * ratio, originalHeight) };
    }
    case 'height': {
      const height = clampToPositiveInt(settings.heightValue ?? originalHeight, originalHeight);
      const ratio = height / originalHeight;
      return { width: clampToPositiveInt(originalWidth * ratio, originalWidth), height };
    }
    case 'percentage': {
      const scale = (settings.percentageValue ?? 100) / 100;
      return {
        width: clampToPositiveInt(originalWidth * scale, originalWidth),
        height: clampToPositiveInt(originalHeight * scale, originalHeight),
      };
    }
    default:
      return { width: originalWidth, height: originalHeight };
  }
};

const App = () => {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [sizeMode, setSizeMode] = useState<SizeMode>('preset');
  const [selectedPreset, setSelectedPreset] = useState<string>(presetSizes[0]?.key ?? '');
  const [widthInput, setWidthInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [percentageInput, setPercentageInput] = useState('100');
  const [format, setFormat] = useState<FormatOption>('jpg');
  const [isConverting, setIsConverting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imagesRef = useRef<ImageItem[]>(images);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const resizeSettings = useMemo<ResizeSettings>(() => {
    return {
      mode: sizeMode,
      presetKey: selectedPreset,
      widthValue: Number(widthInput),
      heightValue: Number(heightInput),
      percentageValue: Number(percentageInput),
    };
  }, [heightInput, percentageInput, selectedPreset, sizeMode, widthInput]);

  const isSizeValid = useMemo(() => {
    switch (resizeSettings.mode) {
      case 'preset':
        return Boolean(presetSizes.find((preset) => preset.key === resizeSettings.presetKey));
      case 'width':
        return Number.isFinite(resizeSettings.widthValue) && (resizeSettings.widthValue ?? 0) > 0;
      case 'height':
        return Number.isFinite(resizeSettings.heightValue) && (resizeSettings.heightValue ?? 0) > 0;
      case 'percentage':
        return (
          Number.isFinite(resizeSettings.percentageValue) && (resizeSettings.percentageValue ?? 0) > 0
        );
      default:
        return false;
    }
  }, [resizeSettings]);

  const handleFiles = (fileList: FileList | File[]) => {
    const nextItems: ImageItem[] = [];

    Array.from(fileList).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        return;
      }
      const id = createId();
      const previewUrl = URL.createObjectURL(file);
      nextItems.push({
        id,
        file,
        previewUrl,
        status: 'pending',
      });
    });

    if (nextItems.length > 0) {
      setImages((prev) => [...prev, ...nextItems]);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) return;
    handleFiles(event.target.files);
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget as Node)) {
      return;
    }
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    handleFiles(event.dataTransfer.files);
  };

  const resizeImage = async (
    item: ImageItem,
    settings: ResizeSettings,
    outputFormat: FormatOption,
  ) => {
    const imageElement = await loadImage(item.file);
    const originalWidth = imageElement.naturalWidth || imageElement.width;
    const originalHeight = imageElement.naturalHeight || imageElement.height;
    const { width, height } = computeTargetSize(originalWidth, originalHeight, settings);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvasコンテキストの取得に失敗しました');
    }

    context.drawImage(imageElement, 0, 0, width, height);

    const mimeType = outputFormat === 'png' ? 'image/png' : 'image/jpeg';
    const quality = outputFormat === 'jpg' ? 0.92 : undefined;
    const blob = await toBlob(canvas, mimeType, quality);

    return {
      blob,
      width,
      height,
      original: { width: originalWidth, height: originalHeight },
    };
  };

  const handleConvert = async () => {
    if (!images.length || !isSizeValid || isConverting) return;

    const settingsSnapshot = { ...resizeSettings };
    const formatSnapshot = format;
    const queue = [...imagesRef.current];

    setIsConverting(true);

    for (const current of queue) {
      setImages((prev) =>
        prev.map((image) =>
          image.id === current.id
            ? { ...image, status: 'processing', errorMessage: undefined }
            : image,
        ),
      );

      try {
        const result = await resizeImage(current, settingsSnapshot, formatSnapshot);
        setImages((prev) =>
          prev.map((image) =>
            image.id === current.id
              ? {
                  ...image,
                  status: 'done',
                  processedBlob: result.blob,
                  processedSize: { width: result.width, height: result.height },
                  processedFormat: formatSnapshot,
                  originalSize: result.original,
                }
              : image,
          ),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : '変換に失敗しました';
        setImages((prev) =>
          prev.map((image) =>
            image.id === current.id
              ? {
                  ...image,
                  status: 'error',
                  errorMessage: message,
                }
              : image,
          ),
        );
      }
    }

    setIsConverting(false);
  };

  const handleDownloadAll = () => {
    images.forEach((item) => {
      if (item.status !== 'done' || !item.processedBlob || !item.processedSize || !item.processedFormat) {
        return;
      }

      const blobUrl = URL.createObjectURL(item.processedBlob);
      const anchor = document.createElement('a');
      const baseName = sanitizeFileName(item.file.name);
      const extension = item.processedFormat === 'png' ? 'png' : 'jpg';
      const { width, height } = item.processedSize;
      anchor.href = blobUrl;
      anchor.download = `${baseName}_${width}x${height}.${extension}`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    });
  };

  const completedCount = useMemo(
    () => images.filter((item) => item.status === 'done').length,
    [images],
  );

  const pendingCount = useMemo(
    () => images.filter((item) => item.status === 'pending').length,
    [images],
  );

  const processingCount = useMemo(
    () => images.filter((item) => item.status === 'processing').length,
    [images],
  );

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100" ref={containerRef}>
      <header className="border-b border-slate-800 bg-slate-950/70 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end gap-4 px-4 py-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              画像の追加
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="rounded-md bg-sky-500 px-4 py-2 text-sm font-medium text-white shadow hover:bg-sky-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                onClick={() => fileInputRef.current?.click()}
              >
                ファイルを選択
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleFileInputChange}
              />
              <LogoutButton />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              変換サイズ
            </span>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <select
                value={sizeMode}
                onChange={(event) => setSizeMode(event.target.value as SizeMode)}
                className="rounded border border-slate-700 bg-slate-900 px-3 py-2"
              >
                <option value="preset">プリセット</option>
                <option value="width">横幅指定</option>
                <option value="height">縦幅指定</option>
                <option value="percentage">割合指定</option>
              </select>
              {sizeMode === 'preset' && (
                <select
                  value={selectedPreset}
                  onChange={(event) => setSelectedPreset(event.target.value)}
                  className="rounded border border-slate-700 bg-slate-900 px-3 py-2"
                >
                  {presetSizes.map((preset) => (
                    <option key={preset.key} value={preset.key}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              )}
              {sizeMode === 'width' && (
                <input
                  type="number"
                  min={1}
                  value={widthInput}
                  onChange={(event) => setWidthInput(event.target.value)}
                  placeholder="px"
                  className="w-24 rounded border border-slate-700 bg-slate-900 px-3 py-2"
                />
              )}
              {sizeMode === 'height' && (
                <input
                  type="number"
                  min={1}
                  value={heightInput}
                  onChange={(event) => setHeightInput(event.target.value)}
                  placeholder="px"
                  className="w-24 rounded border border-slate-700 bg-slate-900 px-3 py-2"
                />
              )}
              {sizeMode === 'percentage' && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={percentageInput}
                    onChange={(event) => setPercentageInput(event.target.value)}
                    placeholder="%"
                    className="w-24 rounded border border-slate-700 bg-slate-900 px-3 py-2"
                  />
                  <span className="text-slate-400">%</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              出力形式
            </span>
            <div className="flex items-center gap-3 text-sm">
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name="format"
                  value="jpg"
                  checked={format === 'jpg'}
                  onChange={() => setFormat('jpg')}
                />
                <span>JPG</span>
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name="format"
                  value="png"
                  checked={format === 'png'}
                  onChange={() => setFormat('png')}
                />
                <span>PNG</span>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              アクション
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!images.length || !isSizeValid || isConverting}
                onClick={handleConvert}
                className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow disabled:cursor-not-allowed disabled:bg-emerald-900/60 hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
              >
                {isConverting ? '変換中…' : '変換する'}
              </button>
              <button
                type="button"
                disabled={!completedCount}
                onClick={handleDownloadAll}
                className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow disabled:cursor-not-allowed disabled:bg-indigo-900/60 hover:bg-indigo-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-200"
              >
                ダウンロード
              </button>
            </div>
          </div>

          <div className="ml-auto flex flex-col items-end gap-1 text-xs text-slate-400">
            <span>読み込み: {images.length}</span>
            <span>保留: {pendingCount}</span>
            <span>処理中: {processingCount}</span>
            <span>完了: {completedCount}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
        <div
          className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-16 text-center transition ${
            isDragging ? 'border-sky-400 bg-sky-400/10 text-sky-200' : 'border-slate-700 text-slate-400'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <p className="text-lg font-medium">ここに画像をドラッグ＆ドロップ</p>
          <p className="mt-2 text-sm text-slate-500">
            または「ファイルを選択」から画像を追加してください
          </p>
        </div>

        {images.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {images.map((item) => (
              <div key={item.id} className="relative overflow-hidden rounded-lg border border-slate-800 bg-slate-950 shadow">
                <div className="relative h-48 w-full bg-slate-900">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  {item.status === 'processing' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-sm font-semibold text-sky-200">
                      処理中...
                    </div>
                  )}
                  {item.status === 'done' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-emerald-900/70 text-5xl font-bold text-emerald-200">
                      ✓
                    </div>
                  )}
                  {item.status === 'error' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-rose-900/70 px-4 text-center text-sm font-semibold text-rose-100">
                      {item.errorMessage ?? 'エラーが発生しました'}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1 px-4 py-3 text-sm">
                  <p className="truncate font-semibold text-slate-100" title={item.file.name}>
                    {item.file.name}
                  </p>
                  <div className="text-xs text-slate-400">
                    {item.originalSize
                      ? `元サイズ: ${item.originalSize.width}×${item.originalSize.height}`
                      : '元サイズ: 解析待ち'}
                  </div>
                  <div className="text-xs text-slate-400">
                    {item.processedSize
                      ? `変換後: ${item.processedSize.width}×${item.processedSize.height}`
                      : '変換後: -'}
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.status === 'done' && item.processedFormat
                      ? `形式: ${item.processedFormat.toUpperCase()}`
                      : `形式: ${format.toUpperCase()}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-10 text-center text-sm text-slate-500">
            画像を追加するとここに一覧表示されます。
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
