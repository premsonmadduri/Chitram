import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ArrowLeft, Star, Clock, Download, Check, ExternalLink, Play, Tv, Share2, ChevronDown, Bookmark, Plus, Loader2, X } from 'lucide-react';
import { Movie, DownloadItem } from '../types';
import { MovieCard } from './MovieCard';
import { WebtorPlayer } from './WebtorPlayer';

interface MovieDetailScreenProps {
  movie: Movie;
  onBack: () => void;
  onSelectMovie: (movie: Movie) => void;
  onAddDownload?: (item: DownloadItem) => void;
  trendingMovies: Movie[];
  isBookmarked?: boolean;
  onToggleBookmark?: (movie: Movie) => void;
}

interface VideoSource {
  type: 'webtor' | 'iframe' | 'video';
  url: string;
  fallbackUrl?: string;
  downloadUrl?: string;
  magnet?: string;
  dataPath?: string;
  rawSnippet?: string;
}

function normalizeMediaUrl(rawUrl: string): string {
  let str = rawUrl.trim().replace(/^["']+|["']+$/g, '').trim();
  if (str.startsWith('http://') && !str.includes('localhost')) {
    str = str.replace('http://', 'https://');
  }
  return str;
}

function appendAutoplayParam(url: string): string {
  try {
    const parsed = new URL(url);
    if (
      parsed.hostname.includes('youtube-nocookie.com') ||
      parsed.hostname.includes('youtube.com') ||
      parsed.hostname.includes('vimeo.com') ||
      parsed.hostname.includes('dailymotion.com')
    ) {
      parsed.searchParams.set('autoplay', '1');
      return parsed.toString();
    }
    return url;
  } catch {
    return url;
  }
}

function isDirectVideoUrl(url: string | undefined): boolean {
  if (!url) return false;
  const clean = normalizeMediaUrl(url);
  if (!clean.startsWith('http://') && !clean.startsWith('https://')) return false;
  return /\.(mp4|m4v|webm|ogg|ogv|mov|mkv|m3u8)(\?|#|$)/i.test(clean);
}

function buildInlineStreamUrl(rawUrl: string): string {
  const clean = normalizeMediaUrl(rawUrl);
  try {
    const parsed = new URL(clean);
    if (parsed.searchParams.has('download')) {
      parsed.searchParams.delete('download');
      return parsed.toString();
    }
    return clean;
  } catch {
    return clean.replace(/([?&])download=(1|true)(&|$)/i, (_, sep, _val, end) =>
      end === '&' ? sep : ''
    );
  }
}

function extractGoogleDriveId(url: string): string | null {
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch && fileMatch[1]) return fileMatch[1];
  const openMatch = url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*[?&]?id=([a-zA-Z0-9_-]+)/i);
  if (openMatch && openMatch[1]) return openMatch[1];
  return null;
}

function buildDirectDownloadUrl(rawUrl: string): { url: string; forcesAttachment: boolean } {
  const clean = normalizeMediaUrl(rawUrl);

  // Google Drive -> direct attachment endpoint (bypasses >100MB virus-scan HTML page)
  const driveId = extractGoogleDriveId(clean);
  if (driveId) {
    return {
      url: `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`,
      forcesAttachment: true
    };
  }

  try {
    const parsed = new URL(clean);
    if (parsed.hostname.includes('imgbasket.com')) {
      parsed.searchParams.set('download', '1');
      return { url: parsed.toString(), forcesAttachment: true };
    }
    if (parsed.hostname.includes('backblazeb2.com')) {
      parsed.searchParams.set('b2ContentDisposition', 'attachment');
      return { url: parsed.toString(), forcesAttachment: true };
    }
    if (parsed.hostname.includes('dropbox.com')) {
      parsed.searchParams.delete('raw');
      parsed.searchParams.set('dl', '1');
      return { url: parsed.toString(), forcesAttachment: true };
    }
    if (parsed.hostname.includes('pixeldrain.')) {
      const pdMatch = parsed.pathname.match(/^\/(?:u|api\/file)\/([a-zA-Z0-9_-]+)/);
      if (pdMatch && pdMatch[1]) {
        return {
          url: `${parsed.origin}/api/file/${pdMatch[1]}?download`,
          forcesAttachment: true
        };
      }
    }
    const hasAttachmentParam =
      parsed.searchParams.get('download') === '1' ||
      parsed.searchParams.get('download') === 'true' ||
      parsed.searchParams.has('download') ||
      parsed.searchParams.get('export') === 'download' ||
      parsed.searchParams.get('dl') === '1' ||
      parsed.searchParams.get('b2ContentDisposition') === 'attachment';
    return { url: parsed.toString(), forcesAttachment: hasAttachmentParam };
  } catch {
    const hasAttachmentParam = /[?&](download(=1|=true|&|$)|export=download|dl=1|b2ContentDisposition=attachment)/i.test(clean);
    return { url: clean, forcesAttachment: hasAttachmentParam };
  }
}

function parseVideoSource(rawUrl: string | undefined): VideoSource {
  if (!rawUrl || !rawUrl.trim()) {
    return {
      type: 'iframe',
      url: 'https://www.youtube-nocookie.com/embed/g3JUbg4v6gc?autoplay=0&rel=0&modestbranding=1'
    };
  }

  let str = rawUrl.trim().replace(/^["']+|["']+$/g, '').trim();

  // 0. Webtor / Magnet Video Embed detection (supports raw Webtor snippet or magnet URIs)
  if (
    str.includes('@webtor') ||
    str.includes('magnet:?xt=') ||
    (str.includes('<video') && (str.includes('magnet:') || str.includes('data-path')))
  ) {
    const magnetMatch = str.match(/src=["'](magnet:\?[^"']+)["']/i) || str.match(/(magnet:\?[^\s"'<>]+)/i);
    const dataPathMatch = str.match(/data-path=["']([^"']+)["']/i);
    const magnet = magnetMatch ? magnetMatch[1] : '';
    const dataPath = dataPathMatch ? dataPathMatch[1] : '';

    return {
      type: 'webtor',
      url: magnet || str,
      magnet: magnet || str,
      dataPath,
      rawSnippet: str.includes('<video') ? str : undefined
    };
  }

  // 1. If user pasted an entire <iframe> or <video> code snippet like `<iframe src="https://..." ...></iframe>`
  const embeddedSrcMatch = str.match(/src=["']([^"']+)["']/i);
  if (embeddedSrcMatch && embeddedSrcMatch[1]) {
    str = embeddedSrcMatch[1];
  }

  // Upgrade http to https if applicable to prevent mixed content blocking in secure browsers
  str = normalizeMediaUrl(str);

  // 2. YouTube standard links, shorts or embed
  const ytWatchMatch = str.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
  if (ytWatchMatch && ytWatchMatch[1]) {
    return {
      type: 'iframe',
      url: `https://www.youtube-nocookie.com/embed/${ytWatchMatch[1]}?autoplay=0&rel=0&modestbranding=1`
    };
  }

  // 3. Google Drive preview link
  if (str.includes('drive.google.com/file/d/')) {
    const driveMatch = str.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      return {
        type: 'iframe',
        url: `https://drive.google.com/file/d/${driveMatch[1]}/preview`
      };
    }
  }

  // 4. Vimeo link
  const vimeoMatch = str.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)/);
  if (vimeoMatch && vimeoMatch[3]) {
    return {
      type: 'iframe',
      url: `https://player.vimeo.com/video/${vimeoMatch[3]}`
    };
  }

  // 5. Dailymotion link
  const dmMatch = str.match(/dailymotion\.com\/(?:video|embed\/video)\/([a-zA-Z0-9]+)/);
  if (dmMatch && dmMatch[1]) {
    return {
      type: 'iframe',
      url: `https://www.dailymotion.com/embed/video/${dmMatch[1]}`
    };
  }

  // 6. Direct video extensions (.mp4, .mp4?download=1, .m4v, .webm, .ogg, .m3u8, .mov, .mkv) -> HTML5 Player
  if (isDirectVideoUrl(str)) {
    const inlineStreamUrl = buildInlineStreamUrl(str);
    const { url: directDownloadUrl } = buildDirectDownloadUrl(str);
    return {
      type: 'video',
      url: inlineStreamUrl,
      fallbackUrl: inlineStreamUrl !== str ? str : undefined,
      downloadUrl: directDownloadUrl
    };
  }

  // 7. Any generic embed URL or web streaming provider -> play in iframe!
  return {
    type: 'iframe',
    url: str
  };
}

function getMagnetLink(movie: Movie, quality: string): string {
  const custom = movie.downloadLinks?.[quality];
  if (custom && (custom.startsWith('magnet:') || custom.startsWith('http://') || custom.startsWith('https://'))) {
    return custom;
  }
  
  // Format clean movie title for torrent display name
  const safeTitle = (movie.title || 'Movie').replace(/[^\w\s.-]/g, '');
  const dn = encodeURIComponent(`${safeTitle}.${movie.year || 2024}.${quality.replace(/\s+/g, '.')}.Telugu.WEB-DL.DDP5.1.Atmos-CineAI`);
  
  // Generate deterministic 40-character hex BTIH hash
  const raw = `${safeTitle}-${movie.year || 2024}-${quality}-cineai-utorrent`;
  let btih = '';
  for (let i = 0; i < 40; i++) {
    const c = raw.charCodeAt(i % raw.length) + (i * 13);
    btih += (c % 16).toString(16);
  }

  // Fast public BitTorrent trackers
  const trackers = [
    'udp://tracker.opentrackr.org:1337/announce',
    'udp://open.tracker.cl:1337/announce',
    'udp://tracker.openbittorrent.com:6969/announce',
    'udp://opentracker.i2p.rocks:6969/announce',
    'udp://tracker.torrent.eu.org:451/announce',
    'udp://open.stealth.si:80/announce',
    'udp://explodie.org:6969/announce'
  ].map(t => `&tr=${encodeURIComponent(t)}`).join('');

  return `magnet:?xt=urn:btih:${btih}&dn=${dn}${trackers}`;
}

export const MovieDetailScreen: React.FC<MovieDetailScreenProps> = ({
  movie,
  onBack,
  onSelectMovie,
  onAddDownload,
  trendingMovies,
  isBookmarked = false,
  onToggleBookmark
}) => {
  const [playerKey, setPlayerKey] = useState<number>(0);
  const [isPlayerOpen, setIsPlayerOpen] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<boolean>(false);
  const [useFallbackVideoSrc, setUseFallbackVideoSrc] = useState<boolean>(false);
  const [forceIframe, setForceIframe] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  
  // Instant Direct Download State
  const [isDownloadDone, setIsDownloadDone] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fullscreenContainerRef = useRef<HTMLDivElement | null>(null);
  const downloadDoneTimerRef = useRef<any>(null);
  const downloadNoticeTimerRef = useRef<any>(null);

  const [downloadNotice, setDownloadNotice] = useState<{
    loading: boolean;
    title: string;
    message: string;
    downloadUrl?: string;
    fileName?: string;
  } | null>(null);
  useEffect(() => {
    setIsPlayerOpen(false);
    setVideoError(false);
    setUseFallbackVideoSrc(false);
    setForceIframe(false);
  }, [movie.id]);

  // Lock page scroll & allow Escape to close fullscreen player
  useEffect(() => {
    if (!isPlayerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClosePlayer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    // Trigger playback immediately once fullscreen player mounts
    const playTimer = window.setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.play().catch(() => {});
      }
      if (fullscreenContainerRef.current && fullscreenContainerRef.current.requestFullscreen) {
        fullscreenContainerRef.current.requestFullscreen().catch(() => {});
      }
    }, 60);

    return () => {
      window.clearTimeout(playTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isPlayerOpen]);

  const handleWatchNow = () => {
    setVideoError(false);
    setUseFallbackVideoSrc(false);
    setForceIframe(false);
    setPlayerKey(prev => prev + 1);
    setIsPlayerOpen(true);
  };

  const handleClosePlayer = () => {
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    setIsPlayerOpen(false);
  };

  useEffect(() => {
    return () => {
      if (downloadDoneTimerRef.current) clearTimeout(downloadDoneTimerRef.current);
      if (downloadNoticeTimerRef.current) clearTimeout(downloadNoticeTimerRef.current);
    };
  }, []);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: `${movie.title} - CineAI`,
      text: `Watch and stream ${movie.title} in HD on CineAI!`,
      url: shareUrl,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User cancelled or share failed, fallback to copy
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2200);
    } catch {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2200);
    }
  };

  // Parse video source (detects Webtor torrent embed, iframe embed or direct HTML5 video)
  // Also auto-streams direct MP4 downloadUrl if videoSampleUrl is missing or default placeholder
  const videoSource = useMemo(() => {
    const rawStream = movie.videoSampleUrl?.trim() || '';
    const isPlaceholderStream = !rawStream || rawStream.includes('g3JUbg4v6gc');
    const explicitDownload =
      movie.downloadUrl?.trim() ||
      movie.downloadOptions?.find(opt => opt.url && opt.url.trim())?.url?.trim() ||
      (movie.downloadLinks ? Object.values(movie.downloadLinks).find(v => Boolean(v && typeof v === 'string' && v.trim()))?.trim() : '') ||
      '';

    if (isPlaceholderStream && isDirectVideoUrl(explicitDownload)) {
      return parseVideoSource(explicitDownload);
    }
    return parseVideoSource(movie.videoSampleUrl);
  }, [movie.videoSampleUrl, movie.downloadUrl, movie.downloadOptions, movie.downloadLinks]);

  const activeVideoSrc = useFallbackVideoSrc && videoSource.fallbackUrl ? videoSource.fallbackUrl : videoSource.url;

  // Determine current player type
  const activePlayerType = forceIframe ? 'iframe' : videoSource.type;

  const handleReloadPlayer = () => {
    setVideoError(false);
    setUseFallbackVideoSrc(false);
    setForceIframe(false);
    setPlayerKey(prev => prev + 1);
  };

  // Resolve active download link: explicit downloadUrl OR same direct MP4 stream link
  const resolvedDownloadUrl = useMemo(() => {
    if (movie.downloadUrl && movie.downloadUrl.trim().length > 0) {
      return normalizeMediaUrl(movie.downloadUrl);
    }
    const optUrl = movie.downloadOptions?.find(opt => opt.url && opt.url.trim().length > 0)?.url;
    if (optUrl) return normalizeMediaUrl(optUrl);
    if (movie.downloadLinks) {
      const linkUrl = Object.values(movie.downloadLinks).find(
        url => Boolean(url && typeof url === 'string' && url.trim().length > 0)
      );
      if (linkUrl) return normalizeMediaUrl(linkUrl);
    }
    // If streaming a direct MP4 / HTML5 video link, automatically enable downloading that same link
    if (videoSource.type === 'video') {
      return videoSource.downloadUrl || videoSource.fallbackUrl || videoSource.url;
    }
    return '';
  }, [movie, videoSource]);

  const hasDownloadLink = resolvedDownloadUrl.length > 0;

  const recordDownloadHistory = () => {
    if (onAddDownload) {
      const downloadItem: DownloadItem = {
        id: `${movie.id}-${Date.now()}`,
        movie,
        quality: movie.quality || '1080p',
        size: '1.8 GB',
        language: 'Telugu',
        progress: 100,
        speed: 'Downloaded',
        status: 'completed',
        timestamp: Date.now()
      };
      onAddDownload(downloadItem);
    }
  };

  const showDownloadNotice = (
    notice: { loading: boolean; title: string; message: string; downloadUrl?: string; fileName?: string },
    durationMs = 7000
  ) => {
    if (downloadNoticeTimerRef.current) clearTimeout(downloadNoticeTimerRef.current);
    setDownloadNotice(notice);
    downloadNoticeTimerRef.current = setTimeout(() => {
      setDownloadNotice(null);
    }, durationMs);
  };

  const directDownloadInfo = useMemo(() => {
    if (!resolvedDownloadUrl) return null;
    const safeTitle = (movie.title || 'Movie').replace(/[\s/\\?%*:|"<>]/g, '_');
    const fileName = `${safeTitle}.${movie.year || 2024}.${(movie.quality || 'HD').replace(/\s+/g, '_')}.mp4`;

    if (resolvedDownloadUrl.startsWith('http://') || resolvedDownloadUrl.startsWith('https://')) {
      const { url: finalDownloadUrl } = buildDirectDownloadUrl(resolvedDownloadUrl);
      return {
        href: finalDownloadUrl,
        fileName,
        isMagnet: false,
        noticeUrl: finalDownloadUrl
      };
    }

    if (resolvedDownloadUrl.startsWith('magnet:')) {
      return {
        href: resolvedDownloadUrl,
        fileName,
        isMagnet: true,
        noticeUrl: `https://webtor.io/#/show?magnet=${encodeURIComponent(resolvedDownloadUrl)}`
      };
    }

    const fallbackMagnet = getMagnetLink(movie, '1080p');
    return {
      href: fallbackMagnet,
      fileName,
      isMagnet: true,
      noticeUrl: `https://webtor.io/#/show?magnet=${encodeURIComponent(fallbackMagnet)}`
    };
  }, [movie, resolvedDownloadUrl]);

  // Instant Download Click Handler (zero artificial delay; native <a> handles immediate trigger)
  const handleInstantDownloadClick = () => {
    if (!directDownloadInfo) return;

    // Pause video playback immediately so the player doesn't compete with the download connection
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }

    setIsDownloadDone(true);
    if (downloadDoneTimerRef.current) clearTimeout(downloadDoneTimerRef.current);
    downloadDoneTimerRef.current = setTimeout(() => {
      setIsDownloadDone(false);
    }, 3000);

    showDownloadNotice({
      loading: false,
      title: movie.title,
      message: directDownloadInfo.isMagnet
        ? 'Torrent download triggered! Or tap Save File to open in browser.'
        : 'Download requested! Waiting for file server response...',
      downloadUrl: directDownloadInfo.noticeUrl,
      fileName: directDownloadInfo.fileName
    }, 7000);

    recordDownloadHistory();
  };

  // 4 related trending movies excluding current movie
  const relatedMovies = (trendingMovies || []).filter(m => m && m.id !== movie.id).slice(0, 4);

  // Dubbed movies: all movies marked with isDubbed in Creator Studio (excluding current movie)
  const dubbedMovies = (trendingMovies || []).filter(m => m && m.isDubbed && m.id !== movie.id);

  const magnetUrl = videoSource.magnet || videoSource.url;
  const webtorWebUrl = `https://webtor.io/#/show?magnet=${encodeURIComponent(magnetUrl)}`;

  return (
    <div className="w-full pb-6">

      {/* Full-Bleed Edge-to-Edge Poster Hero (Square on mobile, widescreen full-width on desktop) */}
      <div className="relative w-full aspect-square sm:aspect-[16/9] md:max-h-[78vh] overflow-hidden bg-black">
        <img
          src={movie.posterUrl || movie.backdropUrl}
          alt={movie.title}
          className="w-full h-full object-cover object-center"
        />

        {/* Floating Borderless Back Button */}
        <div className="absolute top-0 inset-x-0 z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <button
            onClick={onBack}
            aria-label="Back"
            title="Back"
            className="inline-flex items-center justify-center p-2 rounded-lg bg-black/50 backdrop-blur-md text-neutral-200 hover:text-white hover:bg-black/75 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.2]" />
          </button>
        </div>

        {/* Bottom Progressive Black Gradient Blur Effect melting seamlessly into pure black */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[55%] backdrop-blur-md bg-gradient-to-t from-black via-black/65 to-transparent [mask-image:linear-gradient(to_top,black_45%,transparent_100%)] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black via-black/75 to-transparent pointer-events-none"
        />

        {/* Movie Title & Essential Metadata overlaid on the bottom gradient blur */}
        <div className="absolute inset-x-0 bottom-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-5 sm:pb-8">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm">
              {movie.title}
            </h1>

            <div className="flex items-center flex-wrap gap-2 text-xs sm:text-sm text-neutral-300 mt-1.5 font-medium">
              <span>{movie.year}</span>
              <span>•</span>
              <span>{movie.duration || '2h 30m'}</span>
              <span>•</span>
              <span>Telugu</span>
              <span>•</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/15 backdrop-blur-sm text-white font-bold uppercase">
                {movie.quality || '4K UHD'}
              </span>
              {movie.isDubbed && (
                <>
                  <span>•</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase">
                    Dubbed
                  </span>
                </>
              )}
              <span>•</span>
              {/* Official Yellow IMDb Button */}
              <a
                href={
                  movie.imdbUrl && movie.imdbUrl.trim()
                    ? (movie.imdbUrl.startsWith('http') ? movie.imdbUrl : `https://${movie.imdbUrl}`)
                    : `https://www.imdb.com/find/?q=${encodeURIComponent(movie.title)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 px-1.5 py-[2px] rounded-[3px] bg-[#F5C518] hover:bg-[#e2b616] text-black font-black text-[9px] tracking-tight transition-all shadow-xs cursor-pointer active:scale-95 leading-none"
                title="View complete details, cast & reviews on IMDb"
              >
                <span>IMDb</span>
                <ExternalLink className="w-2 h-2 stroke-[2.5]" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        {/* Full-Width "Watch Now" Bar Button */}
        <button
          type="button"
          onClick={handleWatchNow}
          className="w-full py-3.5 px-5 rounded-xl bg-white hover:bg-neutral-200 text-black font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer mb-3 shadow-lg"
        >
          <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-black stroke-black" />
          <span>Watch Now</span>
        </button>

        {/* Native OTT Action Buttons Row (Watchlist, Download, Share) */}
        <div className="flex items-center justify-around sm:justify-start sm:gap-12 py-3 my-1 border-y border-neutral-900/60">
          {/* Watchlist */}
          <button
            type="button"
            onClick={() => onToggleBookmark?.(movie)}
            className="flex flex-col items-center gap-1.5 text-neutral-300 hover:text-white transition-colors cursor-pointer group active:scale-95"
            title={isBookmarked ? 'In Watchlist' : 'Add to Watchlist'}
          >
            {isBookmarked ? (
              <Check className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 stroke-[2.5]" />
            ) : (
              <Plus className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2] group-hover:scale-110 transition-transform" />
            )}
            <span className="text-[10px] sm:text-xs font-medium tracking-tight">
              {isBookmarked ? 'Watchlisted' : 'Watchlist'}
            </span>
          </button>

          {/* Instant Direct Download Link (Zero Delay Native Browser Trigger) */}
          {hasDownloadLink && directDownloadInfo ? (
            <a
              href={directDownloadInfo.href}
              download={directDownloadInfo.fileName}
              rel="noopener noreferrer"
              onClick={handleInstantDownloadClick}
              className="flex flex-col items-center gap-1.5 transition-colors select-none text-neutral-300 hover:text-white cursor-pointer group active:scale-95"
              title="Download Movie"
            >
              {isDownloadDone ? (
                <Check className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 stroke-[2.5]" />
              ) : (
                <Download className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2] group-hover:scale-110 transition-transform" />
              )}
              <span className={`text-[10px] sm:text-xs font-medium tracking-tight ${isDownloadDone ? 'text-emerald-400 font-bold' : ''}`}>
                {isDownloadDone ? 'Starting...' : 'Download'}
              </span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="flex flex-col items-center gap-1.5 transition-colors select-none opacity-40 cursor-not-allowed text-neutral-500"
              title="Download not available for this movie"
            >
              <Download className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2]" />
              <span className="text-[10px] sm:text-xs font-medium tracking-tight text-neutral-500">
                Download
              </span>
            </button>
          )}

          {/* Share */}
          <button
            type="button"
            onClick={handleShare}
            className="flex flex-col items-center gap-1.5 text-neutral-300 hover:text-white transition-colors cursor-pointer group active:scale-95"
            title="Share Movie"
          >
            {isCopied ? (
              <Check className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 stroke-[2.5]" />
            ) : (
              <Share2 className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2] group-hover:scale-110 transition-transform" />
            )}
            <span className={`text-[10px] sm:text-xs font-medium tracking-tight ${isCopied ? 'text-emerald-400 font-bold' : ''}`}>
              {isCopied ? 'Copied' : 'Share'}
            </span>
          </button>
        </div>

        {/* "Description" Section above More Like This */}
        {movie.synopsis && movie.synopsis.trim().length > 0 && (
          <section className="pt-4 pb-4">
            <div className="mb-2 px-0.5">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Description
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed whitespace-pre-line px-0.5">
              {movie.synopsis}
            </p>
          </section>
        )}

      {/* Fullscreen Video Player Overlay (Triggered by "Watch Now") */}
      {isPlayerOpen && (
        <div
          ref={fullscreenContainerRef}
          className="fixed inset-0 z-[90] bg-black flex flex-col justify-center items-center animate-in fade-in duration-200"
        >
          {/* Floating Top Controls */}
          <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between gap-3 p-3 sm:p-5 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
            <button
              type="button"
              onClick={handleClosePlayer}
              aria-label="Close player"
              title="Close player"
              className="pointer-events-auto inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-black/55 backdrop-blur-md text-white hover:bg-white/20 transition-colors cursor-pointer text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.2]" />
              <span className="hidden sm:inline">{movie.title}</span>
            </button>

            <button
              type="button"
              onClick={handleClosePlayer}
              aria-label="Exit fullscreen"
              title="Close"
              className="pointer-events-auto inline-flex items-center justify-center p-2 rounded-lg bg-black/55 backdrop-blur-md text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[2.2]" />
            </button>
          </div>

          <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-black">
            {videoSource.type === 'webtor' ? (
              <WebtorPlayer
                key={`webtor-${movie.id}-${playerKey}`}
                magnet={videoSource.magnet || videoSource.url}
                dataPath={videoSource.dataPath}
                poster={movie.backdropUrl || movie.posterUrl}
                title={movie.title}
                onReload={handleReloadPlayer}
              />
            ) : activePlayerType === 'iframe' ? (
              <iframe
                key={`iframe-${videoSource.url}-${playerKey}`}
                src={appendAutoplayParam(videoSource.url)}
                title={`${movie.title} Stream`}
                className="w-full h-full border-0 relative z-10"
                referrerPolicy="no-referrer"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                allowFullScreen
              />
            ) : videoError ? (
              <div className="flex flex-col items-center justify-center p-6 text-center space-y-3 relative z-10">
                <div className="w-12 h-12 rounded-full bg-neutral-900 flex items-center justify-center text-amber-400">
                  <Tv className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Direct video stream could not be loaded</p>
                  <p className="text-xs text-neutral-400 mt-1">This video may require the Embed Server or an external player.</p>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => setForceIframe(true)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-black font-bold text-xs hover:bg-emerald-400 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-black" />
                    <span>Switch to Embed Player</span>
                  </button>
                  <a
                    href={videoSource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-neutral-900 text-white text-xs hover:bg-neutral-800 transition-colors flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Stream</span>
                  </a>
                </div>
              </div>
            ) : (
              <video
                ref={videoRef}
                key={`video-${activeVideoSrc}-${playerKey}`}
                src={activeVideoSrc}
                poster={movie.backdropUrl || movie.posterUrl}
                controls
                autoPlay
                playsInline
                preload="auto"
                className="w-full h-full object-contain relative z-10 bg-black"
                onError={() => {
                  if (!useFallbackVideoSrc && videoSource.fallbackUrl && videoSource.fallbackUrl !== videoSource.url) {
                    setUseFallbackVideoSrc(true);
                  } else {
                    setVideoError(true);
                  }
                }}
              >
                Your browser does not support the video tag.
              </video>
            )}
          </div>
        </div>
      )}

      {/* 4. "More Like This" Section (Native OTT without card borders) */}
      {relatedMovies.length > 0 && (
        <section className="pt-3 pb-8">
          <div className="mb-3 px-0.5">
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              More Like This
            </h2>
          </div>
          <div className="grid grid-cols-4 gap-y-4 sm:gap-y-6 gap-x-2 sm:gap-x-3.5 md:gap-x-4">
            {relatedMovies.map((relMovie) => (
              <MovieCard
                key={relMovie.id}
                movie={relMovie}
                onSelect={onSelectMovie}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4. "Dubbed" Section (Shows all movies that have Dubbed label ON from Creator Studio) */}
      {dubbedMovies.length > 0 && (
        <section className="pt-2 pb-8">
          <div className="mb-3 px-0.5 flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <span>Dubbed</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 uppercase">
                Telugu Dubbed
              </span>
            </h2>
          </div>
          <div className="grid grid-cols-4 gap-y-4 sm:gap-y-6 gap-x-2 sm:gap-x-3.5 md:gap-x-4">
            {dubbedMovies.map((dubMovie) => (
              <MovieCard
                key={`dubbed-${dubMovie.id}`}
                movie={dubMovie}
                onSelect={onSelectMovie}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4. Floating In-App Download Status Toast */}
      {downloadNotice && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-[calc(100vw-3rem)] bg-neutral-900 border border-neutral-700/80 rounded-xl shadow-2xl p-3.5 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
            {downloadNotice.loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Check className="w-5 h-5 stroke-[2.5]" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-white truncate">{downloadNotice.title}</p>
            <p className="text-[11px] text-neutral-400 mt-0.5 leading-snug">{downloadNotice.message}</p>
          </div>
          {downloadNotice.downloadUrl && (
            <a
              href={downloadNotice.downloadUrl}
              download={downloadNotice.fileName || 'movie.mp4'}
              rel="noopener noreferrer"
              className="shrink-0 px-2.5 py-1.5 rounded-lg bg-white text-black font-bold text-[11px] hover:bg-neutral-200 transition-colors"
            >
              Save File
            </a>
          )}
        </div>
      )}

      </div>
    </div>
  );
};
