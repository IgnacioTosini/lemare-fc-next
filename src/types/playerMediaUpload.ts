export type PlayerMediaResourceType = "image" | "video";

export type DirectPlayerMediaUpload = {
  publicId: string;
  format?: string;
  width?: number;
  height?: number;
  duration?: number;
  bytes: number;
};

export type PlayerMediaUploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  assetFolder: string;
  publicIdPrefix: string;
  transformation?: string;
  targetFormat?: string;
};
