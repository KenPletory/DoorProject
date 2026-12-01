/// <reference types="vite/client" />

export {};

declare global {
  interface Window {
    laPorteDesktop?: {
      openGuestWindow(): Promise<void>;
      getServerInfo(): Promise<{
        available: boolean;
        localUrl: string;
        lanUrls: string[];
        error: string;
      }>;
    };
  }
}
