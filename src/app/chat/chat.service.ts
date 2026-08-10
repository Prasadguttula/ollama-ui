import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ChatService {
  private base = 'http://localhost:8080/ai-chatbot/prompt';

  constructor(private http: HttpClient) {}

  // Call backend endpoint with prompt as a path variable and return text
  async getReply(prompt: string): Promise<string> {
    if (!prompt) return '';
    const encoded = encodeURIComponent(prompt);
    const url = `${this.base}/${encoded}`;
    try {
      const text = await firstValueFrom(this.http.get(url, { responseType: 'text' }));
      return text ?? '';
    } catch (err) {
      console.error('ChatService.getReply error', err);
      return 'Error: assistant unreachable.';
    }
  }
}
