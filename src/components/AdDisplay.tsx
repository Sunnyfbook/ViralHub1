import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Component to handle script-based ads - injects directly into <head>
const ScriptAdRenderer: React.FC<{ html: string; className?: string }> = ({ html, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);
  const [scriptsInjected, setScriptsInjected] = useState(false);

  useEffect(() => {
    if (html && !scriptsInjected) {
      try {
        setHasError(false);
        
        // Create a temporary div to parse the HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        
        // Extract scripts and inject them directly into <head>
        const scripts = tempDiv.querySelectorAll('script');
        const nonScriptContent = tempDiv.innerHTML.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
        
        // Inject all scripts directly into <head> section
        scripts.forEach((script) => {
          try {
            const newScript = document.createElement('script');
            
            // Copy all attributes from original script
            Array.from(script.attributes).forEach(attr => {
              newScript.setAttribute(attr.name, attr.value);
            });
            
            // Set content if it's an inline script
            if (script.textContent) {
              newScript.textContent = script.textContent;
            }
            
            // Add to head section
            document.head.appendChild(newScript);
            console.log('Script injected into head:', newScript);
          } catch (error) {
            console.error('Error injecting script into head:', error);
            setHasError(true);
          }
        });
        
        setScriptsInjected(true);
        
        // Add non-script content to container if any
        if (containerRef.current && nonScriptContent.trim()) {
          containerRef.current.innerHTML = nonScriptContent;
        }
        
      } catch (error) {
        console.error('Error processing ad HTML:', error);
        setHasError(true);
      }
    }
  }, [html, scriptsInjected]);

  // Cleanup: remove scripts when component unmounts
  useEffect(() => {
    return () => {
      // Note: We don't remove scripts from head as they might be needed globally
      // This is intentional behavior for ad scripts
    };
  }, []);

  if (hasError) {
    return (
      <div className={`${className} p-4 bg-yellow-50 border border-yellow-200 rounded text-center`}>
        <p className="text-sm text-yellow-800">Ad content failed to load</p>
        <p className="text-xs text-yellow-600 mt-1">Please check your ad code</p>
      </div>
    );
  }

  return <div ref={containerRef} className={`${className} flex justify-center items-center`} style={{ minHeight: '100px' }} />;
};

// Component to handle overlay ads
const OverlayAdRenderer: React.FC<{ 
  content: any; 
  onClose: () => void;
  className?: string;
}> = ({ content, onClose, className = '' }) => {
  const [isVisible, setIsVisible] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auto-hide after duration
    if (content.duration) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        onClose();
      }, content.duration * 1000);
      return () => clearTimeout(timer);
    }
  }, [content.duration, onClose]);

      const getPositionStyles = () => {
        const position = content.position || 'center';
        const baseStyles = {
          width: '100%',
          height: '100%',
          borderRadius: '8px',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          backgroundColor: 'rgba(0, 0, 0, 0.1)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column' as const,
        };

        switch (position) {
          case 'top-left':
            return { ...baseStyles, position: 'absolute' as const, top: '10px', left: '10px', width: 'auto', height: 'auto', maxWidth: '50%', maxHeight: '50%' };
          case 'top-right':
            return { ...baseStyles, position: 'absolute' as const, top: '10px', right: '10px', width: 'auto', height: 'auto', maxWidth: '50%', maxHeight: '50%' };
          case 'bottom-left':
            return { ...baseStyles, position: 'absolute' as const, bottom: '10px', left: '10px', width: 'auto', height: 'auto', maxWidth: '50%', maxHeight: '50%' };
          case 'bottom-right':
            return { ...baseStyles, position: 'absolute' as const, bottom: '10px', right: '10px', width: 'auto', height: 'auto', maxWidth: '50%', maxHeight: '50%' };
          case 'center':
            return { 
              ...baseStyles, 
              position: 'absolute' as const,
              top: '0', 
              left: '0', 
              width: '100%',
              height: '100%',
              transform: 'none'
            };
          default:
            return { 
              ...baseStyles, 
              position: 'absolute' as const,
              top: '0', 
              left: '0', 
              width: '100%',
              height: '100%',
              transform: 'none'
            };
        }
      };

  if (!isVisible) return null;

  return (
    <>
      {/* Close button */}
      <button
        onClick={() => {
          setIsVisible(false);
          onClose();
        }}
        className="absolute top-2 right-2 bg-black/80 hover:bg-black text-white rounded-full w-8 h-8 flex items-center justify-center text-lg font-bold shadow-lg hover:shadow-xl transition-all duration-200 z-30 border border-white/20"
        style={{ 
          fontSize: '18px',
          lineHeight: '1',
          minWidth: '32px',
          minHeight: '32px',
          backdropFilter: 'blur(4px)',
          ...getPositionStyles()
        }}
        title="Close ad"
      >
        ×
      </button>

          {/* Ad content */}
          {content.vast_url ? (
            // URL content in iframe
            <iframe
              src={content.vast_url}
              width="100%"
              height="100%"
              frameBorder="0"
              className="rounded-lg"
              title="Overlay Ad"
              allowFullScreen
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
              style={{
                borderRadius: '8px',
                overflow: 'hidden',
                objectFit: 'contain',
                width: '100%',
                height: '100%',
                maxWidth: '100%',
                maxHeight: '100%'
              }}
            />
          ) : content.html ? (
            // HTML/JavaScript content
            <div 
              dangerouslySetInnerHTML={{ __html: content.html }}
              className="w-full h-full rounded-lg overflow-hidden"
              style={{
                borderRadius: '8px',
                objectFit: 'contain',
                width: '100%',
                height: '100%',
                maxWidth: '100%',
                maxHeight: '100%',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            />
          ) : (
            <div className="w-full h-full bg-gray-200 flex items-center justify-center text-gray-500">
              No overlay content configured
            </div>
          )}
    </>
  );
};

interface Ad {
  id: string;
  name: string;
  type: 'banner' | 'popup' | 'interstitial' | 'vast';
  content: any;
  placement: string;
  priority: number;
}

interface AdDisplayProps {
  placement: string;
  className?: string;
  onOverlayAdEnd?: () => void;
}

const AdDisplay: React.FC<AdDisplayProps> = ({ placement, className = '', onOverlayAdEnd }) => {
  const [ads, setAds] = useState<Ad[]>([]);
  const [currentAd, setCurrentAd] = useState<Ad | null>(null);
  const [showPopup, setShowPopup] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);

  useEffect(() => {
    const loadAds = async () => {
      try {
        console.log('Loading ads for placement:', placement);
        const { data, error } = await supabase
          .from('ads')
          .select('*')
          .eq('placement', placement)
          .eq('is_active', true)
          .order('priority', { ascending: false });

        if (error) {
          console.error('Supabase error loading ads:', error);
          throw error;
        }
        
        const validAds = (data || []) as Ad[];
        console.log('Loaded ads for placement', placement, ':', validAds);
        console.log('Number of ads found:', validAds.length);
        
        setAds(validAds);
        if (validAds.length > 0) {
          const ad = validAds[0];
          console.log('Selected ad for display:', ad);
          console.log('Ad type:', ad.type);
          console.log('Ad content:', ad.content);
          console.log('Ad HTML content:', ad.content?.html);
          
          setCurrentAd(ad);
          
          // Show banner ads immediately, overlay ads with delay
          if (ad.type === 'banner') {
            console.log('Showing banner ad immediately');
            setShowPopup(true);
          } else if (ad.type === 'vast') {
            console.log('Setting up overlay ad');
            setShowOverlay(true);
          } else {
            console.log('Setting up popup/interstitial ad');
            setShowPopup(true);
          }
        } else {
          console.log('No ads found for placement:', placement);
        }
      } catch (error) {
        console.error('Error loading ads:', error);
      }
    };

    loadAds();
  }, [placement]);

  if (!currentAd || (!showPopup && !showOverlay)) {
    // Debug: Log when no ad is shown
    console.log(`No ad to display for placement: ${placement}`, { currentAd, showPopup, showOverlay, adsCount: ads.length });
    return null;
  }

  const renderAd = () => {
    switch (currentAd.type) {
      case 'banner':
        return (
          <div className={`ad-banner flex justify-center items-center w-full ${className}`}>
            {currentAd.content.html ? (
              <div className="w-full flex justify-center">
                <ScriptAdRenderer 
                  html={currentAd.content.html}
                  className="w-full max-w-full"
                />
              </div>
            ) : currentAd.content.image_url ? (
              <div className="w-full flex justify-center">
                <a href={currentAd.content.link_url} target="_blank" rel="noopener noreferrer" className="block">
                  <img 
                    src={currentAd.content.image_url} 
                    alt={currentAd.content.alt_text || 'Advertisement'}
                    className="w-full h-auto max-w-full mx-auto block"
                  />
                </a>
              </div>
            ) : (
              <div className="p-4 bg-muted/20 border border-border rounded text-center w-full">
                <p className="text-sm text-muted-foreground">No ads configured for {placement}</p>
              </div>
            )}
          </div>
        );
      
      case 'popup':
        // For popup ads, just inject the scripts into head
        // The ad code itself will handle display and closing
        return (
          <div className="w-full flex justify-center">
            <ScriptAdRenderer 
              html={currentAd.content.html || ''}
              className="w-full max-w-full"
            />
          </div>
        );
        
      case 'interstitial':
        return (
          <div className="ad-overlay fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="relative max-w-lg w-full max-h-[80vh] overflow-auto">
              {currentAd.content.html && currentAd.content.html.trim() ? (
                <ScriptAdRenderer 
                  html={currentAd.content.html}
                  className="w-full"
                />
              ) : (
                <div className="p-8 text-center text-gray-500 bg-white rounded-lg">
                  <p className="text-sm">No ad content available</p>
                  <p className="text-xs mt-2">Please add HTML content for this interstitial ad in admin panel</p>
                  <p className="text-xs mt-1">Ad: {currentAd.name}</p>
                </div>
              )}
              <button 
                onClick={() => setCurrentAd(null)}
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white text-gray-600 hover:text-gray-800 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-110"
                title="Close ad"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>
        );
      
      case 'vast':
        return (
          <div className="overlay-ad-container relative w-full h-full">
            <OverlayAdRenderer 
              content={currentAd.content}
              onClose={() => {
                setShowOverlay(false);
                onOverlayAdEnd?.();
              }}
              className="w-full h-full"
            />
          </div>
        );
      
      default:
        return null;
    }
  };

  return renderAd();
};

export default AdDisplay;