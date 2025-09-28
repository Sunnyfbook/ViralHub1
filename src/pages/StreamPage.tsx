import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Home, Play, AlertTriangle, Download, Share2, Link as LinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import FluidPlayer from '@/components/FluidPlayer';
import VideoReactions from '@/components/VideoReactions';
import VideoActions from '@/components/VideoActions';
import ErrorBoundary from '@/components/ErrorBoundary';
import AdDisplay from '@/components/AdDisplay';
import { validateFileId } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useApiSettings } from '@/hooks/useApiSettings';
import { fetchWithMultipleFallbacks } from '@/utils/corsProxy';

import { VideoReactionsProvider } from '@/context/VideoReactionsContext';

const StreamPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const fileId = searchParams.get('id');
  const [videoTitle, setVideoTitle] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [siteSettings, setSiteSettings] = useState<any>({});
  
  // Use dynamic API base URL from database
  const { apiBaseUrl, loading: apiLoading } = useApiSettings();

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await supabase
          .from('website_settings')
          .select('*');
        
        const settings = (data || []).reduce((acc: any, setting: any) => {
          acc[setting.setting_key] = typeof setting.setting_value === 'string' 
            ? setting.setting_value.replace(/"/g, '') 
            : setting.setting_value;
          return acc;
        }, {});
        
        setSiteSettings(settings);
        
        // Set title from database or use default
        const siteTitle = settings.site_title || 'MmsBee';
        document.title = `${siteTitle} - Video Streaming`;
      } catch (error) {
        console.error('Error loading settings:', error);
        // Set default title even if settings fail to load
        document.title = 'MmsBee - Video Streaming';
      }
    };
    
    loadSettings();
  }, []);

  useEffect(() => {
    const fetchVideoInfo = async () => {
      if (!fileId || !validateFileId(fileId) || apiLoading) return;
      
      try {
        const response = await fetchWithMultipleFallbacks(apiBaseUrl, `/api/file/${fileId}`);
        if (response.ok) {
          // Try to parse as JSON, but handle different response formats
          let data;
          try {
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
              data = await response.json();
            } else {
              // Try to parse as JSON anyway (some proxies don't set content-type correctly)
              const text = await response.text();
              data = JSON.parse(text);
            }
          } catch (parseError) {
            console.error('Failed to parse response:', parseError);
            data = {}; // Use empty object as fallback
          }
          
          const title = data.file_name || `Video ${fileId}`;
          setVideoTitle(title);
          // Use database title or default
          const siteTitle = siteSettings.site_title || 'MmsBee';
          document.title = `${siteTitle} - Video Streaming`;
        } else {
          setVideoTitle(`Video ${fileId}`);
          const siteTitle = siteSettings.site_title || 'MmsBee';
          document.title = `${siteTitle} - Video Streaming`;
        }
      } catch (error) {
        console.error('Error fetching video info:', error);
        setVideoTitle(`Video ${fileId}`);
        const siteTitle = siteSettings.site_title || 'MmsBee';
        document.title = `${siteTitle} - Video Streaming`;
      } finally {
        setIsLoading(false);
      }
    };

    fetchVideoInfo();
    
    // Cleanup: Reset title when component unmounts
    return () => {
      const siteTitle = siteSettings.site_title || 'MmsBee';
      document.title = `${siteTitle} - Video Streaming`;
    };
  }, [fileId, siteSettings.site_title, apiBaseUrl, apiLoading]);

  if (!fileId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <h1 className="text-4xl font-bold text-white mb-4">Invalid Stream</h1>
          <p className="text-gray-300 mb-6">No video ID provided in the URL.</p>
          <Link to="/">
            <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
              <Home className="mr-2" size={20} />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Security: Validate fileId to prevent injection attacks
  if (!validateFileId(fileId)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <AlertTriangle className="mx-auto mb-4 text-red-500" size={64} />
          <h1 className="text-4xl font-bold text-red-500 mb-4">Security Warning</h1>
          <p className="text-gray-300 mb-2">The video ID contains invalid characters.</p>
          <p className="text-gray-300 mb-6">This could be a security threat and has been blocked.</p>
          <Link to="/">
            <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
              <Home className="mr-2" size={20} />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative">

      {/* Header */}
      <header className="border-b border-white/10 bg-black/20 backdrop-blur-md">
        <div className="container mx-auto px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            {/* Back Button */}
            <Link to="/">
              <Button variant="ghost" size="sm" className="text-white hover:bg-white/10">
                <ArrowLeft className="mr-2" size={16} />
                Back
              </Button>
            </Link>
            
            {/* Center Logo/Title */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center flex-shrink-0">
                <Play className="text-white" size={14} />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-white truncate">
                  {siteSettings.site_title || 'MmsBee'}
                </h1>
                <p className="text-xs sm:text-sm text-gray-300 hidden sm:block truncate">
                  {isLoading ? 'Loading...' : videoTitle || `Video ${fileId}`}
                </p>
              </div>
            </div>
            
            {/* Right side - empty for balance */}
            <div className="w-16"></div>
          </div>
        </div>
      </header>

      {/* Video Player */}
      <main className="container mx-auto px-4 py-6 sm:py-8">
        <VideoReactionsProvider videoId={fileId}>
          <div className="max-w-4xl mx-auto space-y-4">
            {/* Top of Player Ad */}
            <div className="w-full">
              <AdDisplay placement="stream-player-top" />
            </div>
            
            {/* Video Player Section */}
            <div className="bg-black/20 backdrop-blur-sm rounded-2xl p-4 border border-white/10">
              <ErrorBoundary>
                <FluidPlayer fileId={fileId} apiBaseUrl={apiBaseUrl} />
              </ErrorBoundary>
            </div>
            
            {/* Video Reactions */}
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-3 border border-white/10">
              <ErrorBoundary>
                <VideoReactions videoId={fileId} />
              </ErrorBoundary>
            </div>
            
            {/* Below Reactions Ad */}
            <div className="w-full">
              <AdDisplay placement="stream-below-reactions" />
            </div>
            
            {/* Download Button */}
            <Button 
              onClick={() => {
                const link = document.createElement('a');
                link.href = `${apiBaseUrl}/dl/${fileId}`;
                link.download = `video_${fileId}`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }} 
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white flex items-center justify-center gap-2 h-12"
            >
              <Download size={18} />
              <span>Download</span>
            </Button>
            
            {/* Ad below Download */}
            <AdDisplay placement="stream-below-download" />
            
            {/* Copy Link Button */}
            <Button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(`${window.location.origin}/stream?id=${fileId}`);
                  // You can add toast notification here
                } catch (err) {
                  console.error('Copy failed');
                }
              }}
              variant="outline"
              className="w-full flex items-center justify-center gap-2 border-white/20 text-white hover:bg-white/10 h-12"
            >
              <LinkIcon size={18} />
              <span>Copy Link</span>
            </Button>
            
            {/* Ad below Copy Link */}
            <AdDisplay placement="stream-below-copy" />
            
            {/* Share Button */}
            <Button
              onClick={async () => {
                if (navigator.share) {
                  try {
                    await navigator.share({
                      title: 'Check out this video',
                      text: 'Watch this amazing video!',
                      url: `${window.location.origin}/stream?id=${fileId}`,
                    });
                  } catch (err) {
                    console.log('Share cancelled');
                  }
                } else {
                  // Fallback to copy
                  try {
                    await navigator.clipboard.writeText(`${window.location.origin}/stream?id=${fileId}`);
                  } catch (err) {
                    console.error('Copy failed');
                  }
                }
              }}
              variant="outline"
              className="w-full flex items-center justify-center gap-2 border-white/20 text-white hover:bg-white/10 h-12"
            >
              <Share2 size={18} />
              <span>Share</span>
            </Button>
            
            {/* Ad below Share */}
            <AdDisplay placement="stream-below-share" />
            
            {/* Stream Popup Ad */}
            <AdDisplay placement="stream-popup" />
            
            {/* Stream Interstitial Ad */}
            <AdDisplay placement="stream-interstitial" />
          </div>
        </VideoReactionsProvider>
      </main>
    </div>
  );
};

export default StreamPage;