// JSON 文件存储（SQLite 降级方案）

import type { Storage } from './interface';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';

export class JsonFileStorage implements Storage {
  private data: Record<string, string>;
  private filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
    const dir = dirname(filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    if (existsSync(filePath)) {
      try {
        this.data = JSON.parse(readFileSync(filePath, 'utf-8'));
      } catch {
        this.data = {};
      }
    } else {
      this.data = {};
    }
  }

  async get(key: string): Promise<string | null> {
    return this.data[key] ?? null;
  }

  async put(key: string, value: string): Promise<void> {
    this.data[key] = value;
    writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  async delete(key: string): Promise<void> {
    delete this.data[key];
    writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  async list(prefix = ''): Promise<string[]> {
    return Object.keys(this.data).filter(key => key.startsWith(prefix));
  }
}
