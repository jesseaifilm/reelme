
export enum MovieStyle {
  SPIDER_VERSE = 'SPIDER_VERSE',
  MAD_MAX = 'MAD_MAX',
  ASTEROID_CITY = 'ASTEROID_CITY'
}

export enum AspectRatio {
  PORTRAIT = '9:16',
  LANDSCAPE = '16:9'
}

export interface StyleConfig {
  id: MovieStyle;
  name: string;
  image: string;
  description: string;
}

export interface AnalysisResponse {
  storyboard_summary: string;
  veo_master_prompt: string;
}

export interface GenerationState {
  status: 'idle' | 'analyzing' | 'generating' | 'completed' | 'error';
  progressMessage?: string;
  error?: string;
  videoUrl?: string;
  aspectRatio?: AspectRatio;
}
