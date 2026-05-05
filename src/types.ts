export interface Message {
  id: string;
  text: string;
  sender: string;
  timestamp: string;
  image?: string;
  file?: {
    name: string;
    url: string;
    type: string;
    size: number;
  };
  isAi?: boolean;
  isEdited?: boolean;
  safetyStatus?: 'Appropriate' | 'Inappropriate' | 'Analyzing...';
}

export interface User {
  name: string;
  isAdmin: boolean;
}
