export interface ContainerInfo {
  id: string;
  image: string;
  os: string;
  arch: string;
  state: string;
  addr: string;
}

export interface ImageInfo {
  reference: string;
  name: string;
  tag: string;
  digest?: string;
  size?: string;
  os?: string;
  arch?: string;
}

export interface SearchResult {
  name: string;
  namespace: string;
  description: string;
  starCount: number;
  isOfficial: boolean;
  pullCount?: string;
}

export interface TopImage {
  name: string;
  namespace: string;
  description: string;
  starCount: number;
  pullCount: number;
}

export interface RunOptions {
  image: string;
  name?: string;
  ports?: string[];
  env?: Record<string, string>;
  volumes?: string[];
  cpus?: string;
  memory?: string;
  command?: string[];
}

export interface ApiMessage {
  message: string;
}
