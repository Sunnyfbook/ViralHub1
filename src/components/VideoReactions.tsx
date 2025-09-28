import React, { useState } from 'react';
import { Heart, Laugh, Frown, ThumbsUp, Zap, Angry } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVideoReactionsContext } from '@/context/VideoReactionsContext';

interface Reaction {
  id: string;
  icon: React.ReactNode;
  label: string;
  color: string;
}

interface VideoReactionsProps {
  videoId: string;
}

const VideoReactions: React.FC<VideoReactionsProps> = ({ videoId }) => {
  const { hasReacted, userReaction, reactionCounts, loading, addReaction } = useVideoReactionsContext();
  
  const reactions: Reaction[] = [
    { id: 'like', icon: '👍', label: 'Like', color: 'text-blue-500' },
    { id: 'love', icon: '❤️', label: 'Love', color: 'text-red-500' },
    { id: 'laugh', icon: '😂', label: 'Haha', color: 'text-yellow-500' },
    { id: 'wow', icon: '😮', label: 'Wow', color: 'text-orange-500' },
    { id: 'sad', icon: '😢', label: 'Sad', color: 'text-gray-500' },
    { id: 'angry', icon: '😠', label: 'Angry', color: 'text-red-600' },
  ];

  const getReactionAnimation = (reactionId: string, isSelected: boolean) => {
    if (!isSelected) return '';
    
    switch (reactionId) {
      case 'like': return 'animate-reaction-bounce';
      case 'love': return 'animate-reaction-heartbeat';
      case 'laugh': return 'animate-reaction-wiggle';
      case 'wow': return 'animate-reaction-sparkle';
      case 'sad': return 'animate-reaction-bounce';
      case 'angry': return 'animate-reaction-wiggle';
      default: return 'animate-reaction-bounce';
    }
  };

  const handleReaction = (reactionId: string) => {
    addReaction(reactionId);
    
    // Add a temporary click animation
    const button = document.querySelector(`[data-reaction="${reactionId}"]`);
    if (button) {
      button.classList.add('animate-reaction-bounce');
      setTimeout(() => {
        button.classList.remove('animate-reaction-bounce');
      }, 600);
    }
  };

  const getReactionCount = (reactionId: string) => {
    const reactionCount = reactionCounts.find(rc => rc.reaction_type === reactionId);
    return reactionCount?.count || 0;
  };

  const getTotalReactions = () => {
    return reactionCounts.reduce((sum, rc) => sum + rc.count, 0);
  };

  if (loading) {
    return (
      <div className="w-full bg-gradient-to-br from-card via-card/80 to-card/60 border border-border/50 rounded-xl p-4 sm:p-6 animate-fade-in backdrop-blur-sm">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-muted rounded w-1/3"></div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:flex md:flex-wrap gap-2 sm:gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-12 bg-muted rounded-full"></div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full bg-gradient-to-br from-card via-card/80 to-card/60 border border-border/50 rounded-xl p-2 sm:p-3 animate-fade-in backdrop-blur-sm">
      {/* Facebook-Style Single Line Reactions */}
      <div className="flex items-center justify-center">
        {/* Reaction Buttons - Single Line */}
         <div className="flex items-center gap-0 sm:gap-0.5">
          {reactions.map((reaction) => (
            <Button
              key={reaction.id}
              variant="ghost"
              size="sm"
              onClick={() => handleReaction(reaction.id)}
              data-reaction={reaction.id}
              className={`relative flex items-center gap-1 px-1 py-1 sm:px-1.5 sm:py-1.5 rounded-full transition-all duration-300 transform hover:scale-110 hover:rotate-3 text-xs ${
                userReaction === reaction.id 
                  ? 'bg-primary/20 border-2 border-primary/40 shadow-lg scale-110' 
                  : 'bg-muted/30 hover:bg-muted/50 border border-border/30 hover:animate-pulse'
              }`}
            >
               <div className={`text-2xl sm:text-3xl transition-all duration-300 ${
                 userReaction === reaction.id
                   ? `scale-125 ${getReactionAnimation(reaction.id, true)}`
                   : 'hover:scale-110 hover:rotate-12'
               }`}>
                 {reaction.icon}
               </div>
              {userReaction === reaction.id && (
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full animate-ping"></div>
              )}
            </Button>
          ))}
        </div>
      </div>

      {/* Reaction Summary with Count - Middle */}
      {getTotalReactions() > 0 && (
        <div className="mt-2 flex items-center justify-center gap-2 p-1.5 bg-muted/20 rounded-lg border border-border/30">
          <div className="flex -space-x-1">
            {reactions.slice(0, 3).map((reaction, index) => (
                 <div
                   key={reaction.id}
                   className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-background border-2 border-background flex items-center justify-center text-base hover:scale-110 hover:rotate-12 transition-all duration-300 cursor-pointer"
                   style={{ zIndex: 3 - index }}
                 >
                   {reaction.icon}
                 </div>
            ))}
          </div>
          <div className="text-xs sm:text-sm text-muted-foreground">
            <span className="font-medium">
              {getTotalReactions()} reaction{getTotalReactions() !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoReactions;