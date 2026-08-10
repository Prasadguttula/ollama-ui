import { Component, ViewChild, ElementRef, ViewChildren, QueryList, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from './chat.service';
import { Message } from './message.model';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css'],
  providers: [ChatService]
})
export class ChatComponent {
  messages: Message[] = [];
  input = '';
  sending = false;
  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;
  @ViewChildren('messageElem') messageElems!: QueryList<ElementRef<HTMLElement>>;
  private _msgSub: any;

  ngAfterViewInit(): void {
    // Scroll when the list of message elements changes (Angular updates DOM first)
    this._msgSub = this.messageElems.changes.subscribe(() => this.scrollToBottom());
    // Also scroll once on init
    this.scrollToBottom();
  }

  ngOnDestroy(): void {
    if (this._msgSub && typeof this._msgSub.unsubscribe === 'function') this._msgSub.unsubscribe();
  }

  constructor(private chat: ChatService) {}

  async send() {
    const text = this.input.trim();
    if (!text) return;
    this.messages.push({ role: 'user', text, timestamp: Date.now() });
    this.scrollToBottom();
    this.input = '';
    this.sending = true;
    try {
      const reply = await this.chat.getReply(text);
      this.messages.push({ role: 'assistant', text: reply, timestamp: Date.now() });
      this.scrollToBottom();
    } finally {
      this.sending = false;
    }
  }

  clearChat() {
    this.messages = [];
    this.input = '';
  }

  // Detect whether the message text is JSON
  isJson(text: string): boolean {
    if (!text) return false;
    const trimmed = text.trim();
    if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) return false;
    try {
      JSON.parse(trimmed);
      return true;
    } catch {
      return false;
    }
  }

  formatJson(text: string): string {
    try {
      const data = JSON.parse(text);
      return JSON.stringify(data, null, 2);
    } catch {
      return text;
    }
  }

  // Detect presence of triple-backtick code fences
  containsCode(text: string): boolean {
    return /```/.test(text || '');
  }

  // Split text into parts: plain text and code blocks {type:'text'|'code', content, lang}
  parseMessageParts(text: string): Array<{ type: 'text' | 'code'; content: string; lang?: string }> {
    const parts: Array<{ type: 'text' | 'code'; content: string; lang?: string }> = [];
    if (!text) return parts;
    const regex = /```(\w+)?\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      if (m.index > lastIndex) {
        parts.push({ type: 'text', content: text.slice(lastIndex, m.index) });
      }
      parts.push({ type: 'code', content: m[2], lang: m[1] || '' });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      parts.push({ type: 'text', content: text.slice(lastIndex) });
    }
    return parts;
  }

  private scrollToBottom() {
    // Wait for DOM update
    // Wait a tick for Angular to render the new message and for layout to stabilize
    setTimeout(() => {
      try {
        const last = this.messageElems?.last?.nativeElement;
        if (last && typeof last.scrollIntoView === 'function') {
          last.scrollIntoView({ behavior: 'auto', block: 'end' });
          return;
        }
        const el = this.messagesContainer?.nativeElement;
        if (el) {
          el.scrollTop = el.scrollHeight;
        }
      } catch {
        // no-op
      }
    }, 50);
  }
}
