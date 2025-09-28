import React, { useEffect, useRef, useState } from 'react';
import fluidPlayer from 'fluid-player';
import { useVideoReactionsContext } from '@/context/VideoReactionsContext';
import { validateFileId } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { fetchWithMultipleFallbacks } from '@/utils/corsProxy';
import { Lock, AlertTriangle } from 'lucide-react';

interface FluidPlayerProps {
  fileId: string;
  apiBaseUrl: string;
}

interface FileInfo {
  title?: string;
  duration?: number;
  size?: number;
}

interface AdContent {
  vast_url?: string;
  roll_type?: 'preRoll' | 'midRoll' | 'postRoll' | 'onPauseRoll';
  timer?: number | null;
  html?: string;
  image_url?: string;
  link_url?: string;
  alt_text?: string;
  position?: string;
  duration?: number | null;
  fallback_vast_urls?: string[];
  [key: string]: any;
}

interface Ad {
  id: string;
  name: string;
  type: string;
  content: AdContent;
  placement: string;
  is_active: boolean;
  priority: number;
  created_at: string;
}

const FluidPlayer: React.FC<FluidPlayerProps> = ({ fileId, apiBaseUrl }) => {
  // Security: Validate fileId to prevent injection attacks
  if (!validateFileId(fileId)) {
    return (
      <div className="w-full max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px] bg-destructive/10 border border-destructive/20 rounded-lg">
          <div className="text-center">
            <AlertTriangle className="mx-auto mb-4 text-destructive" size={48} />
            <h3 className="text-xl font-bold text-destructive mb-2">Invalid Video ID</h3>
            <p className="text-muted-foreground">
              The provided video ID contains invalid characters and cannot be loaded for security reasons.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<any>(null);
  const [fileInfo, setFileInfo] = useState<FileInfo>({});
  const [vastAds, setVastAds] = useState<any[]>([]);
  
  // Use reaction gating hook
  const { hasReacted, loading: reactionsLoading } = useVideoReactionsContext();

  const streamUrl = `${apiBaseUrl}/watch/${fileId}`;


  useEffect(() => {
    fetchFileInfo();
    // Load VAST ads for Fluid Player
    if (hasReacted && !reactionsLoading) {
      const loadVastAds = async () => {
        try {
          const { data, error } = await supabase
            .from('ads')
            .select('*')
            .in('placement', ['stream-vast', 'stream-preroll', 'stream-midroll', 'stream-postroll', 'stream-pause-roll'])
            .eq('is_active', true)
            .order('priority', { ascending: false });

          if (data && data.length > 0) {
            // Filter for VAST ads (both 'vast' and 'overlay' types that have VAST URLs)
            const vastAdsData = data.filter(ad => {
              // Check if content has vast_url property
              if (typeof ad.content === 'object' && ad.content !== null) {
                const content = ad.content as { vast_url?: string };
                return (ad.type === 'vast' || ad.type === 'overlay') && content.vast_url;
              }
              return false;
            });
            setVastAds(vastAdsData);
            console.log('VAST ads loaded:', vastAdsData);
          }
        } catch (error) {
          console.error('Error loading VAST ads:', error);
        }
      };

      loadVastAds();
    }
  }, [fileId, hasReacted, reactionsLoading]);

  useEffect(() => {
    // Initialize Fluid Player
    if (videoRef.current && !playerRef.current && hasReacted && vastAds.length > 0) {
      // Initialize Fluid Player with a delay to ensure video element is ready
      const timer = setTimeout(() => {
        if (videoRef.current && !playerRef.current) {
          try {
            // Prepare VAST ad list for Fluid Player
            const adList = vastAds
              .filter(ad => {
                if (typeof ad.content === 'object' && ad.content !== null) {
                  const content = ad.content as { vast_url?: string };
                  return content.vast_url;
                }
                return false;
              })
              .map(ad => {
                const content = ad.content as { 
                  vast_url?: string;
                  roll_type?: 'preRoll' | 'midRoll' | 'postRoll' | 'onPauseRoll';
                  timer?: number | null;
                  fallback_vast_urls?: string[];
                };
                
                // Map placement to roll type correctly
                let roll: 'preRoll' | 'midRoll' | 'postRoll' | 'onPauseRoll' = 'preRoll';
                switch (ad.placement) {
                  case 'stream-preroll':
                    roll = 'preRoll';
                    break;
                  case 'stream-midroll':
                    roll = 'midRoll';
                    break;
                  case 'stream-postroll':
                    roll = 'postRoll';
                    break;
                  case 'stream-pause-roll':
                    roll = 'onPauseRoll';
                    break;
                  case 'stream-vast':
                    // For generic VAST, check content for roll_type
                    if (content.roll_type) {
                      roll = content.roll_type;
                    }
                    break;
                  default:
                    // Check if the placement indicates a specific roll type
                    if (ad.placement.includes('preroll')) {
                      roll = 'preRoll';
                    } else if (ad.placement.includes('midroll')) {
                      roll = 'midRoll';
                    } else if (ad.placement.includes('postroll')) {
                      roll = 'postRoll';
                    } else if (ad.placement.includes('pause')) {
                      roll = 'onPauseRoll';
                    } else {
                      roll = 'preRoll';
                    }
                }
                
                const adConfig: any = {
                  roll: roll,
                  vastTag: content.vast_url,
                  id: ad.id,
                  adText: ad.name || 'Advertisement'
                };
                
                // Add timer for midRoll ads
                if (roll === 'midRoll' && content.timer) {
                  adConfig.timer = content.timer;
                }
                
                // Add fallback VAST URLs if available
                if (content.fallback_vast_urls && Array.isArray(content.fallback_vast_urls)) {
                  adConfig.fallbackVastTags = content.fallback_vast_urls;
                }
                
                return adConfig;
              });

            console.log('VAST ads for Fluid Player:', adList);

            playerRef.current = fluidPlayer(videoRef.current, {
              layoutControls: {
                primaryColor: "#9d4edd",
                playButtonShowing: true,
                autoPlay: false,
                mute: false,
                loop: false,
                allowDownload: false,
                playbackRateEnabled: true,
                allowTheatre: true,
                theatreSettings: {
                  width: '100%',
                  height: '100%',
                  marginTop: 0,
                  horizontalAlign: 'center'
                }
              },
              vastOptions: {
                adList: adList,
                skipButtonCaption: 'Skip ad in [seconds]',
                skipButtonClickCaption: 'Skip Ad',
                adText: 'Advertisement',
                adTextPosition: 'top left',
                showPlayButton: true,
                vastTimeout: 10000, // Increase timeout to 10 seconds
                vastAdvanced: {
                  vastLoadedCallback: () => {
                    console.log('VAST ad loaded successfully');
                  },
                  noVastVideoCallback: () => {
                    console.log('No VAST video available, playing main video');
                    // Ensure main video plays if no ads
                    if (videoRef.current) {
                      // Set the source if not already set
                      if (!videoRef.current.src || videoRef.current.src !== streamUrl) {
                        videoRef.current.src = streamUrl;
                      }
                      // Wait for metadata to load before playing
                      const playVideo = () => {
                        videoRef.current.play().catch(e => console.log('Play error:', e));
                      };
                      
                      if (videoRef.current.readyState >= 1) { // HAVE_METADATA
                        playVideo();
                      } else {
                        videoRef.current.addEventListener('loadedmetadata', playVideo, { once: true });
                      }
                    }
                  },
                  vastVideoSkippedCallback: () => {
                    console.log('VAST ad skipped, resuming main video');
                    // Ensure main video plays after skip
                    if (videoRef.current) {
                      // Set the source if not already set
                      if (!videoRef.current.src || videoRef.current.src !== streamUrl) {
                        videoRef.current.src = streamUrl;
                      }
                      // Wait for a short delay to ensure the player is ready
                      setTimeout(() => {
                        const playVideo = () => {
                          videoRef.current.play().catch(e => console.log('Play error after skip:', e));
                        };
                        
                        if (videoRef.current.readyState >= 1) { // HAVE_METADATA
                          playVideo();
                        } else {
                          videoRef.current.addEventListener('loadedmetadata', playVideo, { once: true });
                        }
                      }, 500);
                    }
                  },
                  vastVideoEndedCallback: () => {
                    console.log('VAST ad ended, resuming main video');
                    // Ensure main video plays after ad ends
                    if (videoRef.current) {
                      // Set the source if not already set
                      if (!videoRef.current.src || videoRef.current.src !== streamUrl) {
                        videoRef.current.src = streamUrl;
                      }
                      // Wait for a short delay to ensure the player is ready
                      setTimeout(() => {
                        const playVideo = () => {
                          videoRef.current.play().catch(e => console.log('Play error after ad end:', e));
                        };
                        
                        if (videoRef.current.readyState >= 1) { // HAVE_METADATA
                          playVideo();
                        } else {
                          videoRef.current.addEventListener('loadedmetadata', playVideo, { once: true });
                        }
                      }, 500);
                    }
                  }
                }
              }
            });
            
            // Set the video source AFTER Fluid Player initialization
            videoRef.current.src = streamUrl;
            
            // Add event listeners for play events
            playerRef.current.on('play', function(additionalInfo: any) {
              console.log('Player play event:', additionalInfo);
              // If playing main video content (not ads), ensure it continues
              if (additionalInfo && additionalInfo.mediaSourceType === 'source') {
                console.log('Main video is playing');
              }
            });
            
            playerRef.current.on('playing', function(event: any, additionalInfo: any) {
              console.log('Player playing event:', additionalInfo);
            });
            
            playerRef.current.on('ended', function(additionalInfo: any) {
              console.log('Player ended event:', additionalInfo);
            });
            
            console.log('Fluid Player initialized successfully with VAST ads');
          } catch (error) {
            console.error('Error initializing Fluid Player:', error);
            
            // Fallback: Initialize player without VAST ads if there's an error
            try {
              playerRef.current = fluidPlayer(videoRef.current, {
                layoutControls: {
                  primaryColor: "#9d4edd",
                  playButtonShowing: true,
                  autoPlay: false,
                  mute: false,
                  loop: false,
                  allowDownload: false,
                  playbackRateEnabled: true,
                  allowTheatre: true,
                  theatreSettings: {
                    width: '100%',
                    height: '100%',
                    marginTop: 0,
                    horizontalAlign: 'center'
                  }
                }
              });
              
              // Set the video source
              videoRef.current.src = streamUrl;
              
              console.log('Fluid Player initialized without VAST ads due to error');
            } catch (fallbackError) {
              console.error('Error initializing Fluid Player without VAST ads:', fallbackError);
            }
          }
        }
      }, 300);

      return () => clearTimeout(timer);
    }
    
    // Fallback: Initialize player without VAST ads if no ads are available
    if (videoRef.current && !playerRef.current && hasReacted && vastAds.length === 0) {
      const timer = setTimeout(() => {
        if (videoRef.current && !playerRef.current) {
          try {
            playerRef.current = fluidPlayer(videoRef.current, {
              layoutControls: {
                primaryColor: "#9d4edd",
                playButtonShowing: true,
                autoPlay: false,
                mute: false,
                loop: false,
                allowDownload: false,
                playbackRateEnabled: true,
                allowTheatre: true,
                theatreSettings: {
                  width: '100%',
                  height: '100%',
                  marginTop: 0,
                  horizontalAlign: 'center'
                }
              }
            });
            
            // Set the video source
            videoRef.current.src = streamUrl;
            
            console.log('Fluid Player initialized without VAST ads (no ads available)');
          } catch (error) {
            console.error('Error initializing Fluid Player without VAST ads:', error);
          }
        }
      }, 300);
      
      return () => clearTimeout(timer);
    }
  }, [streamUrl, hasReacted, vastAds]);

  const fetchFileInfo = async () => {
    try {
      const response = await fetchWithMultipleFallbacks(apiBaseUrl, `/api/file/${fileId}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(10000)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      let info;
      try {
        const contentType = response.headers.get('content-type');
        const text = await response.text();
        
        if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
          console.error('CORS proxy returned HTML instead of JSON:', text.substring(0, 200));
          throw new Error('CORS proxy returned HTML error page instead of API response');
        }
        
        if (contentType && contentType.includes('application/json')) {
          info = JSON.parse(text);
        } else {
          info = JSON.parse(text);
        }
      } catch (parseError) {
        console.error('Failed to parse response:', parseError);
        throw new Error('Invalid response format - could not parse JSON');
      }
      setFileInfo(info);
    } catch (error) {
      console.error('Failed to fetch file info:', error);
      setFileInfo({});
    }
  };


  return (
    <div className="w-full max-w-6xl mx-auto">
      {/* Video Info */}
      {fileInfo.title && (
        <div className="mb-4 sm:mb-6 animate-fade-in px-4 sm:px-0">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground mb-2">{fileInfo.title}</h1>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-muted-foreground text-sm sm:text-base">
            {fileInfo.duration && (
              <span>Duration: {Math.floor(fileInfo.duration / 60)}m {Math.floor(fileInfo.duration % 60)}s</span>
            )}
            {fileInfo.size && (
              <span>Size: {(fileInfo.size / (1024 * 1024)).toFixed(1)} MB</span>
            )}
          </div>
        </div>
      )}

      {/* Video Container - Fixed Size Like YouTube */}
      <div className="youtube-video-container animate-slide-up relative">
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-contain bg-black"
          style={{ pointerEvents: hasReacted ? 'auto' : 'none' }}
        />


            {/* Reaction Gate Overlay */}
        {!hasReacted && !reactionsLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-20">
            <div className="text-center p-6 max-w-md mx-4">
              <Lock className="mx-auto mb-4 text-primary" size={48} />
              <h3 className="text-xl font-bold text-white mb-2">React to Unlock Video</h3>
              <p className="text-white/80 text-sm">
                Please react to this video using one of the reactions below to start watching.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FluidPlayer;