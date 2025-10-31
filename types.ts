
import { Chat } from '@google/genai';

export interface PlatformCampaign {
  headline: string;
  body: string;
}

export interface Campaign {
  facebook: PlatformCampaign;
  instagram: PlatformCampaign;
  image: string;
}

export enum MessageAuthor {
  USER = 'user',
  BOT = 'bot',
}

export interface ChatMessage {
  author: MessageAuthor;
  text: string;
}

export interface ChatState {
  instance: Chat | null;
  messages: ChatMessage[];
}
