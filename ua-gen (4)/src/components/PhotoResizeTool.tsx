import { useState, useRef, useEffect, DragEvent, ChangeEvent } from 'react';
import {
  ArrowLeft,
  Upload,
  Download,
  RefreshCw,
  Sliders,
  CheckCircle,
  X,
  Lock,
  Unlock,
  ImageIcon,
  Sparkles,
  Plus,
  Trash2,
  Layers,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import heic2any from 'heic2any';

interface PhotoResizeToolProps {
  onBack: () => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

type OutputFormat = 'png' | 'jpeg' | 'webp' | 'gif';

interface PhotoQueueItem {
  id: string;
  file: File;
  name: string;
  url: string;
  width: number;
  height: number;
  size: number;
  format: string;
  aspectRatio: number;
  status: 'ready' | 'processing' | 'done' | 'error';
  resultUrl?: string;
  resultSize?: number;
  resultWidth?: number;
  resultHeight?: number;
  resultFormat?: OutputFormat;
}

export default function PhotoResizeTool({ onBack, onShowToast }: PhotoResizeToolProps) {
  // Multi-photo queue states
  const [photos, setPhotos] = useState<PhotoQueueItem[]>([]);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);

  // Settings states
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('jpeg');
  const [width, setWidth] = useState<number>(0);
  const [height, setHeight] = useState<number>(0);
  const [lockAspectRatio, setLockAspectRatio] = useState<boolean>(true);
  const [dimensionDriver, setDimensionDriver] = useState<'width' | 'height'>('width');
  const [quality, setQuality] = useState<number>(85);
  const [activeQuickScale, setActiveQuickScale] = useState<number | null>(100);

  // Status states
  const [isDragActive, setIsDragActive] = useState<boolean>(false);
  const [heicConvertingCount, setHeicConvertingCount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingProgress, setProcessingProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [showResult, setShowResult] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const createdUrlsRef = useRef<Set<string>>(new Set());

  const activePhoto = photos.find((p) => p.id === activePhotoId) || photos[0] || null;
  const convertedPhotos = photos.filter((p) => p.status === 'done' && Boolean(p.resultUrl));

  // Cleanup all created object URLs on unmount
  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((url) => {
        if (url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
      urls.clear();
    };
  }, []);

  // Format size nicely
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const trackAndCreateObjectUrl = (file: File): string => {
    const url = URL.createObjectURL(file);
    createdUrlsRef.current.add(url);
    return url;
  };

  const revokeUrl = (url?: string) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
      createdUrlsRef.current.delete(url);
    }
  };

  // Load one standard image file into a PhotoQueueItem
  const buildQueueItem = (file: File): Promise<PhotoQueueItem> => {
    return new Promise((resolve, reject) => {
      const url = trackAndCreateObjectUrl(file);
      const img = new Image();

      img.onload = () => {
        const ext = file.name.includes('.')
          ? file.name.substring(file.name.lastIndexOf('.') + 1).toUpperCase()
          : 'IMG';
        const w = img.width || 1;
        const h = img.height || 1;
        resolve({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          file,
          name: file.name,
          url,
          width: w,
          height: h,
          size: file.size,
          format: ext,
          aspectRatio: w / h,
          status: 'ready',
        });
      };

      img.onerror = () => {
        revokeUrl(url);
        reject(new Error(`Could not decode ${file.name}`));
      };

      img.src = url;
    });
  };

  // Handle single or multiple selected/dropped files
  const handleFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic'];
    const validFiles: File[] = [];

    for (const file of incoming) {
      const ext = file.name.includes('.')
        ? file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
        : '';
      const isSupported = validExtensions.includes(ext) || file.type.startsWith('image/');
      if (!isSupported) {
        onShowToast(`Unsupported format skipped: ${file.name}`, 'error');
        continue;
      }
      if (file.size > 50 * 1024 * 1024) {
        onShowToast(`Skipped ${file.name}: exceeds 50MB limit`, 'error');
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    const heicFiles = validFiles.filter(
      (f) => f.name.toLowerCase().endsWith('.heic') || f.type === 'image/heic'
    );
    if (heicFiles.length > 0) {
      setHeicConvertingCount((prev) => prev + heicFiles.length);
      onShowToast(
        heicFiles.length > 1
          ? `Converting ${heicFiles.length} HEIC images locally...`
          : 'HEIC file detected. Converting client-side...',
        'info'
      );
    }

    const newItems: PhotoQueueItem[] = [];

    for (const file of validFiles) {
      const isHeic = file.name.toLowerCase().endsWith('.heic') || file.type === 'image/heic';
      try {
        let readyFile = file;
        if (isHeic) {
          const result = await heic2any({
            blob: file,
            toType: 'image/jpeg',
            quality: 0.95,
          });
          const blobResult = Array.isArray(result) ? result[0] : result;
          readyFile = new File([blobResult], file.name.replace(/\.heic$/i, '.jpg'), {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
        }
        const item = await buildQueueItem(readyFile);
        newItems.push(item);
      } catch (err) {
        console.error('Image load failed:', err);
        onShowToast(`Failed to load ${file.name}`, 'error');
      } finally {
        if (isHeic) {
          setHeicConvertingCount((prev) => Math.max(0, prev - 1));
        }
      }
    }

    if (newItems.length === 0) return;

    setPhotos((prev) => {
      const hadNone = prev.length === 0;
      const merged = [...prev, ...newItems];
      if (hadNone) {
        const first = newItems[0];
        setActivePhotoId(first.id);
        setWidth(first.width);
        setHeight(first.height);
        setActiveQuickScale(100);
      } else if (activeQuickScale !== null && activePhoto) {
        setWidth(Math.max(1, Math.round(activePhoto.width * (activeQuickScale / 100))));
        setHeight(Math.max(1, Math.round(activePhoto.height * (activeQuickScale / 100))));
      }
      return merged;
    });

    setShowResult(false);
    onShowToast(
      newItems.length === 1
        ? `Added ${newItems[0].name}`
        : `Added ${newItems.length} photos to batch queue`,
      'success'
    );
  };

  // Select a photo from the queue to inspect
  const handleSelectActivePhoto = (item: PhotoQueueItem) => {
    setActivePhotoId(item.id);
    if (activeQuickScale !== null) {
      setWidth(Math.max(1, Math.round(item.width * (activeQuickScale / 100))));
      setHeight(Math.max(1, Math.round(item.height * (activeQuickScale / 100))));
    }
  };

  // Remove a single photo from queue
  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) {
        revokeUrl(target.url);
      }
      const next = prev.filter((p) => p.id !== id);

      if (next.length === 0) {
        setActivePhotoId(null);
        setWidth(0);
        setHeight(0);
        setShowResult(false);
      } else if (activePhotoId === id) {
        const nextActive = next[0];
        setActivePhotoId(nextActive.id);
        if (activeQuickScale !== null) {
          setWidth(Math.max(1, Math.round(nextActive.width * (activeQuickScale / 100))));
          setHeight(Math.max(1, Math.round(nextActive.height * (activeQuickScale / 100))));
        }
      }
      return next;
    });
  };

  // Dimension Change Handlers
  const handleWidthChange = (val: number) => {
    setWidth(val);
    setDimensionDriver('width');
    setActiveQuickScale(null);
    if (lockAspectRatio && activePhoto?.aspectRatio) {
      setHeight(Math.round(val / activePhoto.aspectRatio) || 0);
    }
  };

  const handleHeightChange = (val: number) => {
    setHeight(val);
    setDimensionDriver('height');
    setActiveQuickScale(null);
    if (lockAspectRatio && activePhoto?.aspectRatio) {
      setWidth(Math.round(val * activePhoto.aspectRatio) || 0);
    }
  };

  // Quick scale calculation (25%, 50%, 75%, 100%)
  const handleQuickScale = (percent: number) => {
    setActiveQuickScale(percent);
    if (activePhoto) {
      setWidth(Math.max(1, Math.round(activePhoto.width * (percent / 100))));
      setHeight(Math.max(1, Math.round(activePhoto.height * (percent / 100))));
    }
  };

  // Drag-and-drop handlers
  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void handleFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void handleFiles(e.target.files);
      e.target.value = '';
    }
  };

  // Compute target dimensions for an individual photo in the batch
  const getTargetDimensions = (item: PhotoQueueItem): { targetW: number; targetH: number } => {
    if (activeQuickScale !== null) {
      return {
        targetW: Math.max(1, Math.round(item.width * (activeQuickScale / 100))),
        targetH: Math.max(1, Math.round(item.height * (activeQuickScale / 100))),
      };
    }

    if (photos.length === 1) {
      return {
        targetW: Math.max(1, width),
        targetH: Math.max(1, height),
      };
    }

    if (lockAspectRatio) {
      if (dimensionDriver === 'height' && height > 0) {
        return {
          targetW: Math.max(1, Math.round(height * item.aspectRatio)),
          targetH: Math.max(1, height),
        };
      }
      return {
        targetW: Math.max(1, width),
        targetH: Math.max(1, Math.round(width / item.aspectRatio)),
      };
    }

    return {
      targetW: Math.max(1, width),
      targetH: Math.max(1, height),
    };
  };

  // Render single photo via HTML5 Canvas
  const convertSingleItem = (
    item: PhotoQueueItem,
    format: OutputFormat,
    qualityPct: number
  ): Promise<PhotoQueueItem> => {
    const { targetW, targetH } = getTargetDimensions(item);

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve({ ...item, status: 'error' });
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        let mimeType = 'image/webp';
        if (format === 'jpeg') mimeType = 'image/jpeg';
        else if (format === 'png') mimeType = 'image/png';
        else if (format === 'gif') mimeType = 'image/gif';

        if (mimeType === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetW, targetH);
        }

        ctx.drawImage(img, 0, 0, targetW, targetH);

        const qVal = format === 'png' || format === 'gif' ? undefined : qualityPct / 100;

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve({ ...item, status: 'error' });
              return;
            }

            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onloadend = () => {
              const dataUrl = reader.result as string;
              const base64Content = dataUrl.split(',')[1] || '';
              const calculatedSize = Math.floor(base64Content.length * 0.75);

              resolve({
                ...item,
                status: 'done',
                resultUrl: dataUrl,
                resultSize: calculatedSize,
                resultWidth: targetW,
                resultHeight: targetH,
                resultFormat: format,
              });
            };
          },
          mimeType,
          qVal
        );
      };

      img.onerror = () => {
        resolve({ ...item, status: 'error' });
      };

      img.src = item.url;
    });
  };

  // Process all photos in queue
  const handleGenerate = async () => {
    if (photos.length === 0) return;

    if (activeQuickScale === null && (width <= 0 || height <= 0)) {
      onShowToast('Please enter valid width and height.', 'error');
      return;
    }

    setIsProcessing(true);
    setShowResult(false);
    setProcessingProgress({ done: 0, total: photos.length });

    const snapshot = [...photos];
    const updatedResults: PhotoQueueItem[] = [];

    for (let i = 0; i < snapshot.length; i++) {
      const item = snapshot[i];
      setPhotos((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, status: 'processing' } : p))
      );

      const converted = await convertSingleItem(item, outputFormat, quality);
      updatedResults.push(converted);
      setProcessingProgress({ done: i + 1, total: snapshot.length });

      setPhotos((prev) =>
        prev.map((p) => (p.id === converted.id ? converted : p))
      );
    }

    const successCount = updatedResults.filter((r) => r.status === 'done').length;
    setIsProcessing(false);

    if (successCount > 0) {
      setShowResult(true);
      onShowToast(
        successCount === 1
          ? 'Conversion successful!'
          : `Successfully converted ${successCount} of ${snapshot.length} photos!`,
        'success'
      );
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else {
      onShowToast('Conversion failed. Please try again.', 'error');
    }
  };

  const triggerFileDownload = (item: PhotoQueueItem) => {
    if (!item.resultUrl) return;
    const fmt = item.resultFormat || outputFormat;
    const dotIdx = item.name.lastIndexOf('.');
    const baseName = dotIdx > 0 ? item.name.substring(0, dotIdx) : item.name;
    const downloadName = `${baseName}_pixelconvert.${fmt}`;

    const link = document.createElement('a');
    link.href = item.resultUrl;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return downloadName;
  };

  const handleDownloadSingle = (item: PhotoQueueItem) => {
    const downloadName = triggerFileDownload(item);
    if (downloadName) {
      onShowToast(`Downloaded: ${downloadName}`, 'success');
    }
  };

  const handleDownloadAll = () => {
    if (convertedPhotos.length === 0) return;

    convertedPhotos.forEach((item, index) => {
      setTimeout(() => {
        triggerFileDownload(item);
      }, index * 180);
    });

    onShowToast(
      convertedPhotos.length === 1
        ? 'Downloading converted image...'
        : `Downloading all ${convertedPhotos.length} converted photos...`,
      'success'
    );
  };

  const handleReset = () => {
    photos.forEach((p) => revokeUrl(p.url));
    setPhotos([]);
    setActivePhotoId(null);
    setWidth(0);
    setHeight(0);
    setShowResult(false);
    setActiveQuickScale(100);
    setProcessingProgress({ done: 0, total: 0 });
    onShowToast('Started a brand new project!', 'info');
  };

  // Batch compression analytics
  const totalOriginalSize = convertedPhotos.reduce((sum, p) => sum + p.size, 0);
  const totalResultSize = convertedPhotos.reduce((sum, p) => sum + (p.resultSize || 0), 0);
  const sizeDifference = totalResultSize - totalOriginalSize;
  const isReduced = sizeDifference < 0;
  const percentageChange =
    totalOriginalSize > 0 ? Math.round((Math.abs(sizeDifference) / totalOriginalSize) * 100) : 0;

  const isLossless = outputFormat === 'png' || outputFormat === 'gif';
  const hasPhotos = photos.length > 0;

  return (
    <div
      className="p-6 md:p-8 rounded-2xl bg-px-bg text-px-on-surface border border-px-outline-variant/30 shadow-2xl relative overflow-hidden font-sans"
      id="photo-resize-container"
    >
      {/* Persistent Multi-File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileChange}
        accept=".jpg,.jpeg,.png,.gif,.webp,.heic,image/*"
        className="hidden"
      />

      {/* Background glow overlay */}
      <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-px-primary/5 filter blur-[60px] pointer-events-none z-0"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-px-primary-container/5 filter blur-[60px] pointer-events-none z-0"></div>

      {/* Top Navigation & Tool Header */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-px-outline-variant/20 pb-5 mb-8">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-px-surface-container border border-px-outline-variant/40 text-px-primary hover:bg-px-primary/10 hover:border-px-primary/30 transition-all active:scale-95 group cursor-pointer"
            title="Go Back"
            id="btn-back-to-menu"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
          </button>
          <div>
            <h2 className="text-2xl font-extrabold text-px-on-surface tracking-tight flex items-center gap-2 mt-0.5">
              <Sparkles className="w-6 h-6 text-px-primary animate-pulse" />
              ImageConvert
              {photos.length > 1 && (
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-px-primary/15 text-px-primary border border-px-primary/30">
                  {photos.length} Photos
                </span>
              )}
            </h2>
          </div>
        </div>
      </div>

      {/* 2-COLUMN GRID WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10" id="workspace-grid">
        {/* Left Column (col-span-7) */}
        <div className="lg:col-span-7 min-w-0 w-full flex flex-col">
          <AnimatePresence mode="wait">
            {!hasPhotos ? (
              /* SECTION 1: MULTI-FILE DROPZONE */
              <motion.div
                key="dropzone"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                id="dropzone-container"
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-300 cursor-pointer min-h-[340px] z-10
                  ${
                    isDragActive
                      ? 'border-px-primary bg-px-surface-container shadow-[0_0_25px_rgba(192,193,255,0.2)]'
                      : 'border-px-outline-variant/60 bg-px-surface-container-low hover:border-px-primary/60 hover:bg-px-surface-container/40'
                  }`}
              >
                {heicConvertingCount > 0 ? (
                  <div className="flex flex-col items-center space-y-4">
                    <RefreshCw className="w-12 h-12 text-px-primary animate-spin" />
                    <h3 className="text-lg font-bold text-px-primary font-mono tracking-wide">
                      Converting HEIC Document...
                    </h3>
                    <p className="text-xs text-px-on-surface-variant/60">
                      Processing Apple format locally. No data leaves your machine.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center max-w-md mx-auto">
                    <div className="w-16 h-16 rounded-full bg-px-primary/10 flex items-center justify-center text-px-primary mb-5 group-hover:scale-110 group-hover:bg-px-primary/20 transition-all duration-300 shadow-inner">
                      <Upload className="w-8 h-8" />
                    </div>

                    <h3 className="text-xl font-bold text-px-on-surface tracking-tight">
                      Click to upload or drag & drop photos
                    </h3>
                    <p className="text-xs text-px-on-surface-variant/60 mt-2 font-mono uppercase tracking-wider">
                      Single or Multiple · PNG, JPG, WebP, GIF or HEIC (Max 50MB each)
                    </p>

                    <div className="mt-6">
                      <button
                        type="button"
                        className="px-6 py-2.5 bg-px-primary text-px-on-primary font-bold rounded-xl transition-all duration-300 hover:shadow-[0_0_20px_rgba(192,193,255,0.5)] hover:scale-[1.03] active:scale-95 cursor-pointer flex items-center gap-2 text-sm mx-auto"
                      >
                        <ImageIcon className="w-4 h-4" />
                        Choose Photos
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              /* SOURCE QUEUE & ACTIVE PREVIEW CARD */
              <motion.div
                key="source-card"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`bg-px-surface-container/40 backdrop-blur-md border rounded-2xl p-5 shadow-xl flex flex-col transition-all ${
                  isDragActive
                    ? 'border-px-primary shadow-[0_0_25px_rgba(192,193,255,0.2)]'
                    : 'border-px-outline-variant/30'
                }`}
                id="source-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-px-outline-variant/20 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-px-primary animate-pulse"></span>
                    <span className="text-xs font-bold font-mono text-px-on-surface-variant uppercase tracking-widest">
                      {photos.length > 1
                        ? `BATCH QUEUE (${photos.length} PHOTOS)`
                        : 'SOURCE IMAGE'}
                    </span>
                    {heicConvertingCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-px-primary bg-px-primary/10 px-2 py-0.5 rounded-full">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        HEIC...
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-px-primary/15 hover:bg-px-primary/25 border border-px-primary/30 text-xs font-mono font-bold text-px-primary transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add More
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-xs font-bold font-mono text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                      id="btn-clear-project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear
                    </button>
                  </div>
                </div>

                {/* Active Image Preview Box */}
                {activePhoto && (
                  <>
                    <div className="flex items-center justify-center bg-px-surface-container-lowest/80 border border-px-outline-variant/20 rounded-xl p-4 min-h-[240px] max-h-[360px] overflow-hidden shadow-inner relative">
                      <img
                        src={activePhoto.url}
                        alt={activePhoto.name}
                        className="max-h-[320px] max-w-full object-contain rounded shadow-md transition-transform duration-300 hover:scale-[1.01]"
                      />
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between pointer-events-none">
                        <span className="px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-md text-[11px] font-mono text-white/90 truncate max-w-[75%] border border-white/10">
                          {activePhoto.name}
                        </span>
                      </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-px-outline-variant/10">
                      <div className="text-center p-3 bg-px-surface-container-low/50 rounded-xl border border-px-outline-variant/20">
                        <span className="block text-[10px] font-mono text-px-on-surface-variant/60 uppercase tracking-wider">
                          ORIGINAL SIZE
                        </span>
                        <span className="block text-sm sm:text-base font-extrabold text-px-primary font-mono mt-1">
                          {formatBytes(activePhoto.size)}
                        </span>
                      </div>
                      <div className="text-center p-3 bg-px-surface-container-low/50 rounded-xl border border-px-outline-variant/20">
                        <span className="block text-[10px] font-mono text-px-on-surface-variant/60 uppercase tracking-wider">
                          DIMENSIONS
                        </span>
                        <span
                          className="block text-sm sm:text-base font-extrabold text-px-primary font-mono mt-1 truncate"
                          title={`${activePhoto.width}×${activePhoto.height}`}
                        >
                          {activePhoto.width}×{activePhoto.height}
                        </span>
                      </div>
                      <div className="text-center p-3 bg-px-surface-container-low/50 rounded-xl border border-px-outline-variant/20">
                        <span className="block text-[10px] font-mono text-px-on-surface-variant/60 uppercase tracking-wider">
                          FORMAT
                        </span>
                        <span className="block text-sm sm:text-base font-extrabold text-px-primary font-mono mt-1">
                          {activePhoto.format}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                {/* Batch Thumbnail Queue List */}
                <div className="mt-4 pt-4 border-t border-px-outline-variant/15 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-px-on-surface-variant/70">
                    <span className="flex items-center gap-1.5 uppercase tracking-wider font-bold">
                      <Layers className="w-3.5 h-3.5 text-px-primary" />
                      Selected Photos ({photos.length})
                    </span>
                    <span>Drop more files anywhere here</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                    {photos.map((item, idx) => {
                      const isActive = item.id === activePhoto?.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleSelectActivePhoto(item)}
                          className={`group flex items-center gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                            isActive
                              ? 'bg-px-primary/15 border-px-primary shadow-[0_0_12px_rgba(192,193,255,0.18)]'
                              : 'bg-px-surface-container-low/60 border-px-outline-variant/25 hover:border-px-primary/40'
                          }`}
                        >
                          <img
                            src={item.url}
                            alt={item.name}
                            className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/10 bg-black/30"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-px-on-surface truncate">
                              #{idx + 1} · {item.name}
                            </div>
                            <div className="text-[10px] font-mono text-px-on-surface-variant/70 flex items-center gap-2 mt-0.5">
                              <span>
                                {item.width}×{item.height}
                              </span>
                              <span>·</span>
                              <span>{formatBytes(item.size)}</span>
                              {item.status === 'done' && (
                                <span className="text-emerald-400 font-bold">✓</span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemovePhoto(item.id);
                            }}
                            title="Remove photo"
                            className="p-1.5 rounded-lg text-px-on-surface-variant/60 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column (col-span-5) - Convert Settings card */}
        <div
          className="lg:col-span-5 min-w-0 bg-px-surface-container/40 backdrop-blur-md border border-px-outline-variant/30 rounded-2xl p-5 shadow-xl lg:sticky lg:top-24 flex flex-col space-y-5 w-full"
          id="settings-card"
        >
          {/* Card Header */}
          <div className="flex items-center gap-2 border-b border-px-outline-variant/20 pb-3 mb-1">
            <Sliders className="w-4 h-4 text-px-primary" />
            <h3 className="text-sm font-bold font-mono text-px-on-surface uppercase tracking-wider">
              Convert Settings
            </h3>
          </div>

          {/* Output Format Choice */}
          <div className="flex flex-col space-y-2">
            <label className="text-[10px] font-bold font-mono text-px-on-surface-variant uppercase tracking-widest">
              OUTPUT FORMAT
            </label>
            <div className="grid grid-cols-2 gap-3.5">
              {(['jpeg', 'webp', 'png', 'gif'] as const).map((fmt) => {
                const isSelected = outputFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setOutputFormat(fmt)}
                    className={`py-3.5 px-3 rounded-xl text-xs font-mono font-bold uppercase tracking-wider border transition-all active:scale-95 cursor-pointer text-center
                      ${
                        isSelected
                          ? 'bg-px-primary-container/20 text-px-primary border-2 border-px-primary shadow-[0_0_15px_rgba(192,193,255,0.15)]'
                          : 'bg-px-surface-container-low border-px-outline-variant/30 text-px-on-surface-variant/80 hover:bg-px-surface-container-high hover:text-px-on-surface'
                      }`}
                  >
                    {fmt === 'jpeg' ? 'JPG' : fmt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dimension Settings with Aspect Ratio Lock */}
          <div className="flex flex-col space-y-3.5 border-t border-px-outline-variant/10 pt-4">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold font-mono text-px-on-surface-variant uppercase tracking-widest">
                DIMENSIONS
              </label>
              <label className="flex items-center gap-1.5 text-xs text-px-on-surface-variant cursor-pointer select-none group font-mono">
                <input
                  type="checkbox"
                  checked={lockAspectRatio}
                  onChange={(e) => {
                    setLockAspectRatio(e.target.checked);
                    if (e.target.checked && activePhoto?.aspectRatio) {
                      setHeight(Math.round(width / activePhoto.aspectRatio) || 0);
                    }
                  }}
                  className="rounded bg-px-surface-container-lowest border-px-outline-variant/60 text-px-primary focus:ring-px-primary/30 w-3.5 h-3.5 cursor-pointer focus:ring-offset-0"
                />
                {lockAspectRatio ? (
                  <span className="flex items-center gap-1 text-px-primary">
                    <Lock className="w-3.5 h-3.5" /> Lock Aspect
                  </span>
                ) : (
                  <span className="flex items-center gap-1 group-hover:text-px-on-surface transition-colors">
                    <Unlock className="w-3.5 h-3.5" /> Free Scale
                  </span>
                )}
              </label>
            </div>

            {/* Inputs Row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-px-on-surface-variant/50 uppercase block">
                  Width (px)
                </span>
                <input
                  type="number"
                  min="10"
                  max="10000"
                  placeholder={activePhoto ? String(activePhoto.width) : 'Width'}
                  disabled={!hasPhotos}
                  value={width || ''}
                  onChange={(e) => handleWidthChange(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-px-surface-container-lowest border border-px-outline-variant/50 focus:border-px-primary focus:ring-1 focus:ring-px-primary/30 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-px-on-surface font-mono disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-px-on-surface-variant/50 uppercase block">
                  Height (px)
                </span>
                <input
                  type="number"
                  min="10"
                  max="10000"
                  placeholder={activePhoto ? String(activePhoto.height) : 'Height'}
                  disabled={!hasPhotos}
                  value={height || ''}
                  onChange={(e) => handleHeightChange(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-px-surface-container-lowest border border-px-outline-variant/50 focus:border-px-primary focus:ring-1 focus:ring-px-primary/30 focus:outline-none rounded-xl px-3.5 py-2 text-sm text-px-on-surface font-mono disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* Quick Scale presets */}
            <div className="grid grid-cols-4 gap-2 pt-1">
              {[25, 50, 75, 100].map((percent) => {
                const isPresetActive = activeQuickScale === percent;
                return (
                  <button
                    key={percent}
                    type="button"
                    disabled={!hasPhotos}
                    onClick={() => handleQuickScale(percent)}
                    className={`py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer border disabled:opacity-40 disabled:cursor-not-allowed
                      ${
                        isPresetActive && hasPhotos
                          ? 'bg-px-primary/20 text-px-primary border-px-primary'
                          : 'bg-px-surface-container-lowest border-px-outline-variant/30 text-px-on-surface-variant/70 hover:bg-px-surface-container-high'
                      }`}
                  >
                    {percent}%
                  </button>
                );
              })}
            </div>

            {photos.length > 1 && (
              <p className="text-[11px] font-mono text-px-primary/80 bg-px-primary/10 border border-px-primary/20 rounded-lg px-2.5 py-1.5">
                {activeQuickScale !== null
                  ? `Batch scale: resizing all ${photos.length} photos to ${activeQuickScale}% of their original size.`
                  : lockAspectRatio
                  ? `Batch fit: matching ${dimensionDriver === 'height' ? `${height}px height` : `${width}px width`} while preserving each photo's aspect ratio.`
                  : `Batch exact: resizing all ${photos.length} photos to ${width}×${height}px.`}
              </p>
            )}
          </div>

          {/* Quality Settings */}
          <div
            className={`flex flex-col space-y-2 border-t border-px-outline-variant/10 pt-4 transition-opacity duration-300 ${
              isLossless || !hasPhotos ? 'opacity-40 pointer-events-none' : 'opacity-100'
            }`}
          >
            <div className="flex items-center justify-between font-mono">
              <label className="text-[10px] font-bold text-px-on-surface-variant uppercase tracking-widest">
                QUALITY
              </label>
              <span className="text-xs font-extrabold text-px-primary">
                {isLossless ? 'LOSSLESS' : `${quality}%`}
              </span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              disabled={isLossless || !hasPhotos}
              value={quality}
              onChange={(e) => setQuality(parseInt(e.target.value, 10))}
              className="w-full accent-px-primary bg-px-surface-container-lowest h-1.5 rounded-lg appearance-none cursor-pointer"
            />
            {isLossless && (
              <p className="text-[10px] font-mono text-px-on-surface-variant/50 italic">
                PNG/GIF are lossless formats; quality adjustment is bypass-disabled.
              </p>
            )}
          </div>

          {/* Process & Generate Button */}
          <div className="pt-2">
            <button
              type="button"
              id="btn-process-image"
              onClick={() => void handleGenerate()}
              disabled={
                isProcessing ||
                !hasPhotos ||
                (activeQuickScale === null && (width <= 0 || height <= 0))
              }
              className="w-full py-4 px-6 bg-px-primary text-px-on-primary font-extrabold font-mono tracking-wider text-xs uppercase rounded-xl transition-all duration-300 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2.5 shadow-[0_0_20px_rgba(192,193,255,0.3)] hover:shadow-[0_0_30px_rgba(192,193,255,0.5)] hover:scale-[1.01] active:scale-[0.98]"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-px-on-primary" />
                  Processing {processingProgress.done}/{processingProgress.total}...
                </>
              ) : !hasPhotos ? (
                <>
                  <Upload className="w-4 h-4" />
                  Upload Photos to Start
                </>
              ) : photos.length === 1 ? (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Process & Convert
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Convert All ({photos.length} Photos)
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 3: RESULT CONTAINER */}
      <div ref={resultRef} className="relative z-10">
        <AnimatePresence>
          {showResult && convertedPhotos.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              id="result-section"
              className="mt-12 border-t border-px-outline-variant/20 pt-10"
            >
              <div className="flex flex-col items-center text-center mb-8">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-px-primary/10 text-px-primary rounded-full text-xs font-bold border border-px-primary/20 shadow-sm font-mono">
                  <CheckCircle className="w-4 h-4" />
                  Conversion Successful ({convertedPhotos.length}{' '}
                  {convertedPhotos.length === 1 ? 'Photo' : 'Photos'})
                </div>
                <h2 className="text-3xl font-extrabold text-px-on-surface mt-3.5 tracking-tight">
                  {convertedPhotos.length === 1
                    ? 'Your image is ready'
                    : `All ${convertedPhotos.length} photos are ready`}
                </h2>
                <p className="text-sm text-px-on-surface-variant/70 max-w-md mt-1.5">
                  Rendered entirely inside your secure browser using client-side canvas acceleration.
                </p>
              </div>

              {convertedPhotos.length === 1 ? (
                /* SINGLE PHOTO RESULT LAYOUT */
                (() => {
                  const single = convertedPhotos[0];
                  const singleResSize = single.resultSize || 0;
                  const diff = singleResSize - single.size;
                  const reduced = diff < 0;
                  const pct =
                    single.size > 0 ? Math.round((Math.abs(diff) / single.size) * 100) : 0;

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                      <div className="bg-px-surface-container-low/40 border border-px-outline-variant/30 rounded-2xl p-3 shadow-xl flex items-center justify-center overflow-hidden">
                        <div
                          className="aspect-video w-full rounded-xl flex items-center justify-center p-3 relative overflow-hidden shadow-inner border border-px-outline-variant/15"
                          style={{
                            backgroundColor: '#010f1f',
                            backgroundImage: 'radial-gradient(#273647 1px, transparent 1px)',
                            backgroundSize: '12px 12px',
                          }}
                        >
                          <img
                            src={single.resultUrl}
                            alt="Converted Output Preview"
                            className="max-h-full max-w-full object-contain rounded shadow-lg transition-transform hover:scale-[1.01] duration-300"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col space-y-6">
                        <div className="bg-px-surface-container/40 border border-px-outline-variant/30 rounded-2xl p-6 shadow-lg flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="text-sm font-mono text-px-on-surface-variant/60 uppercase tracking-wider block">
                                  New Size ({single.resultWidth}×{single.resultHeight})
                                </span>
                                <p className="text-3xl sm:text-4xl font-extrabold text-px-on-surface font-mono mt-2 tracking-tight">
                                  {formatBytes(singleResSize)}
                                </p>
                              </div>

                              <div
                                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-extrabold border flex items-center gap-1 mt-1 ${
                                  reduced
                                    ? 'bg-px-primary-container/20 border-px-primary/40 text-px-primary'
                                    : 'bg-px-error-container/30 border-red-900/60 text-red-200'
                                }`}
                              >
                                {reduced ? '-' : '+'} {pct}%
                              </div>
                            </div>

                            <div className="mt-6">
                              <div className="w-full bg-px-surface-container-lowest h-1.5 rounded-full overflow-hidden border border-px-outline-variant/15 shadow-inner">
                                <motion.div
                                  className={`h-full rounded-full ${
                                    reduced ? 'bg-px-primary' : 'bg-red-400'
                                  }`}
                                  initial={{ width: 0 }}
                                  animate={{
                                    width: `${Math.min(
                                      100,
                                      Math.max(8, (singleResSize / Math.max(1, single.size)) * 100)
                                    )}%`,
                                  }}
                                  transition={{ duration: 0.8, ease: 'easeOut' }}
                                />
                              </div>
                              <div className="flex justify-between text-xs font-mono text-px-on-surface-variant/50 mt-3">
                                <span>Original: {formatBytes(single.size)}</span>
                                <span>New: {formatBytes(singleResSize)}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4 flex flex-col items-center">
                          <button
                            type="button"
                            id="btn-download-image"
                            onClick={() => handleDownloadSingle(single)}
                            className="w-full py-4 px-6 bg-px-primary text-px-on-primary font-bold font-mono tracking-wider text-xs uppercase rounded-xl transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 hover:shadow-[0_0_25px_rgba(192,193,255,0.45)] hover:scale-[1.01] active:scale-[0.98]"
                          >
                            <Download className="w-4 h-4 text-px-on-primary" />
                            Download Converted Image
                          </button>

                          <button
                            type="button"
                            id="btn-reset-project"
                            onClick={handleReset}
                            className="text-xs font-mono font-bold uppercase tracking-wider text-px-on-surface-variant/75 hover:text-px-primary transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer mt-1 py-1 px-3 hover:bg-px-primary/5 rounded-lg"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Start New Project
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                /* MULTI-PHOTO BATCH RESULT LAYOUT */
                <div className="space-y-6">
                  {/* Batch Summary & Download All Bar */}
                  <div className="bg-px-surface-container/50 border border-px-outline-variant/30 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
                    <div className="flex flex-wrap items-center gap-6">
                      <div>
                        <span className="text-[10px] font-mono text-px-on-surface-variant/60 uppercase tracking-wider block">
                          Total Original
                        </span>
                        <span className="text-lg font-extrabold font-mono text-px-on-surface">
                          {formatBytes(totalOriginalSize)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-px-on-surface-variant/60 uppercase tracking-wider block">
                          Total Converted
                        </span>
                        <span className="text-lg font-extrabold font-mono text-px-primary">
                          {formatBytes(totalResultSize)}
                        </span>
                      </div>
                      <div
                        className={`px-3 py-1.5 rounded-lg font-mono text-xs font-extrabold border ${
                          isReduced
                            ? 'bg-px-primary-container/20 border-px-primary/40 text-px-primary'
                            : 'bg-px-error-container/30 border-red-900/60 text-red-200'
                        }`}
                      >
                        {isReduced ? '-' : '+'} {percentageChange}% Total
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        id="btn-download-all-images"
                        onClick={handleDownloadAll}
                        className="py-3 px-5 bg-px-primary text-px-on-primary font-bold font-mono tracking-wider text-xs uppercase rounded-xl transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 hover:shadow-[0_0_25px_rgba(192,193,255,0.45)] hover:scale-[1.01] active:scale-[0.98]"
                      >
                        <Download className="w-4 h-4 text-px-on-primary" />
                        Download All ({convertedPhotos.length})
                      </button>

                      <button
                        type="button"
                        id="btn-reset-project"
                        onClick={handleReset}
                        className="py-3 px-4 bg-px-surface-container-low border border-px-outline-variant/40 text-xs font-mono font-bold uppercase tracking-wider text-px-on-surface-variant hover:text-px-primary hover:border-px-primary/40 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        New Batch
                      </button>
                    </div>
                  </div>

                  {/* Converted Photos Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {convertedPhotos.map((item) => {
                      const resSize = item.resultSize || 0;
                      const diff = resSize - item.size;
                      const reduced = diff < 0;
                      const pct =
                        item.size > 0 ? Math.round((Math.abs(diff) / item.size) * 100) : 0;
                      const fmtLabel = (item.resultFormat || outputFormat) === 'jpeg'
                        ? 'JPG'
                        : (item.resultFormat || outputFormat).toUpperCase();

                      return (
                        <div
                          key={item.id}
                          className="bg-px-surface-container/40 border border-px-outline-variant/30 rounded-2xl p-4 flex flex-col justify-between gap-3.5 shadow-lg hover:border-px-primary/40 transition-all"
                        >
                          <div
                            className="aspect-video w-full rounded-xl flex items-center justify-center p-2.5 overflow-hidden border border-px-outline-variant/15"
                            style={{
                              backgroundColor: '#010f1f',
                              backgroundImage: 'radial-gradient(#273647 1px, transparent 1px)',
                              backgroundSize: '12px 12px',
                            }}
                          >
                            <img
                              src={item.resultUrl}
                              alt={item.name}
                              className="max-h-full max-w-full object-contain rounded shadow-md"
                            />
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="text-xs font-bold text-px-on-surface truncate"
                                title={item.name}
                              >
                                {item.name}
                              </span>
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-px-primary/15 text-px-primary border border-px-primary/30 shrink-0">
                                {fmtLabel}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-mono text-px-on-surface-variant/75">
                              <span>
                                {item.resultWidth}×{item.resultHeight}
                              </span>
                              <span>
                                {formatBytes(item.size)} →{' '}
                                <strong className="text-px-on-surface">{formatBytes(resSize)}</strong>
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-px-outline-variant/15">
                            <span
                              className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                                reduced
                                  ? 'bg-px-primary-container/20 border-px-primary/40 text-px-primary'
                                  : 'bg-px-error-container/30 border-red-900/60 text-red-200'
                              }`}
                            >
                              {reduced ? '-' : '+'} {pct}%
                            </span>

                            <button
                              type="button"
                              onClick={() => handleDownloadSingle(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-px-primary text-px-on-primary font-bold font-mono text-[11px] uppercase tracking-wider hover:shadow-[0_0_15px_rgba(192,193,255,0.4)] transition-all cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
