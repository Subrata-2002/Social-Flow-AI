"use client";

import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConnectButtonProps {
  platformId: string;
  platformName: string;
}

export function ConnectButton({ platformId, platformName }: ConnectButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleConnect = () => {
    setIsLoading(true);
    // Full page navigation so the browser follows the server-side 302 redirect
    // to the external OAuth provider (router.push won't follow external redirects)
    window.location.href = `/api/social/connect/${platformId}`;
  };

  return (
    <Button
      variant="default"
      className="w-full font-extrabold text-xs h-9 bg-white text-black hover:bg-violet-100 cursor-pointer border border-black transition-all duration-200"
      onClick={handleConnect}
      disabled={isLoading}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-3.5 w-3.5 mr-1.5 shrink-0 animate-spin" />
          Connecting...
        </>
      ) : (
        <>
          <Plus className="h-3.5 w-3.5 mr-1.5 shrink-0" />
          Connect {platformName}
        </>
      )}
    </Button>
  );
}
