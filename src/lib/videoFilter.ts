import { VideoResponse } from '@/types';

export interface UniqueVideoFilter {
  filterUniqueVideos(videos: VideoResponse[]): VideoResponse[];
  getVersionHistory(videos: VideoResponse[], filename: string): VideoResponse[];
  getLatestVersion(videos: VideoResponse[], filename: string): VideoResponse | null;
  getVersionCount(videos: VideoResponse[], filename: string): number;
}

export class VideoFilterService implements UniqueVideoFilter {
  /**
   * Filter videos to show only the latest version of each unique filename
   */
  filterUniqueVideos(videos: VideoResponse[]): VideoResponse[] {
    const videosByFilename = new Map<string, VideoResponse[]>();
    
    // Group videos by filename
    videos.forEach(video => {
      if (!videosByFilename.has(video.filename)) {
        videosByFilename.set(video.filename, []);
      }
      videosByFilename.get(video.filename)!.push(video);
    });
    
    // Get the latest version for each filename
    const uniqueVideos: VideoResponse[] = [];
    videosByFilename.forEach((videoList, filename) => {
      const latest = this.getLatestVersion(videoList, filename);
      if (latest) {
        uniqueVideos.push(latest);
      }
    });
    
    // Sort by upload timestamp (newest first)
    return uniqueVideos.sort((a, b) => 
      new Date(b.upload_timestamp).getTime() - new Date(a.upload_timestamp).getTime()
    );
  }

  /**
   * Get all versions of a video with the given filename
   */
  getVersionHistory(videos: VideoResponse[], filename: string): VideoResponse[] {
    return videos
      .filter(video => video.filename === filename)
      .sort((a, b) => 
        new Date(b.upload_timestamp).getTime() - new Date(a.upload_timestamp).getTime()
      );
  }

  /**
   * Get the latest version of a video with the given filename
   */
  getLatestVersion(videos: VideoResponse[], filename: string): VideoResponse | null {
    const versions = this.getVersionHistory(videos, filename);
    return versions.length > 0 ? versions[0] : null;
  }

  /**
   * Get the count of versions for a given filename
   */
  getVersionCount(videos: VideoResponse[], filename: string): number {
    return videos.filter(video => video.filename === filename).length;
  }

  /**
   * Check if a video is the latest version of its filename
   */
  isLatestVersion(videos: VideoResponse[], video: VideoResponse): boolean {
    const latest = this.getLatestVersion(videos, video.filename);
    return latest ? latest.id === video.id : false;
  }

  /**
   * Get enhanced video data with version information
   */
  getEnhancedVideoData(videos: VideoResponse[], video: VideoResponse): EnhancedVideoResponse {
    const versionCount = this.getVersionCount(videos, video.filename);
    const isLatest = this.isLatestVersion(videos, video);
    const previousVersions = this.getVersionHistory(videos, video.filename)
      .filter(v => v.id !== video.id);

    return {
      ...video,
      isLatestVersion: isLatest,
      versionCount,
      previousVersions: previousVersions.length > 0 ? previousVersions : undefined
    };
  }
}

export interface EnhancedVideoResponse extends VideoResponse {
  isLatestVersion: boolean;
  versionCount: number;
  previousVersions?: VideoResponse[];
}

// Singleton instance
export const videoFilterService = new VideoFilterService();