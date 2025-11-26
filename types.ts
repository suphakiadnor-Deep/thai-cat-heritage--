export interface CatBreedRaw {
  id: string;
  nameTh: string;
  nameEn: string;
  shortDesc: string;
  isAuspicious: boolean; // True = Mongkol (Good luck), False = Inauspicious (Bad luck)
}

export interface CatDetails {
  history: string;
  appearance: string;
  personality: string;
  beliefs: string; // Specific beliefs about keeping this cat
  careInstructions: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export enum LoadingState {
  IDLE = 'IDLE',
  LOADING_DETAILS = 'LOADING_DETAILS',
  GENERATING_IMAGE = 'GENERATING_IMAGE',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}