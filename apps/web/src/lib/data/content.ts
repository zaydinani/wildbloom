import { aboutContent, homeContent } from './catalogue';
import type { AboutContent, HomeContent } from './types';

export async function getHomeContent(): Promise<HomeContent> {
  return homeContent;
}

export async function getAboutContent(): Promise<AboutContent> {
  return aboutContent;
}
