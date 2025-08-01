import { Component, inject, ViewChild, ElementRef, AfterViewChecked, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CoreMessage } from 'ai';
import { FormsModule } from '@angular/forms';

import { ChatService, Stats } from './services/api.service';
import { MarkdownService } from './services/markdown.service';
import { ConversationService} from './services/conversation.service';
import { SidebarComponent } from './components/sidebar.component';
import { ConversationDialogComponent } from './components/conversation-dialog.component';
import {Conversation, Message } from './models';

import highlightJs from 'highlight.js';

@Component({
  selector: 'ai-root',
  imports: [FormsModule, SidebarComponent, ConversationDialogComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements AfterViewChecked, OnInit {

  @ViewChild('scrollableArea') private scrollableArea!: ElementRef;

  messages: (CoreMessage & { stats?: Stats })[] = [];
  newMessage: string = '';
  api = inject(ChatService)
  mark = inject(MarkdownService)
  conversationService = inject(ConversationService)

  currentConversation: Conversation | null = null;
  private shouldScrollToBottom = false;
  isLoading = false;
  showCreateDialog = false;

  isSidebarOpen = false; // Sidebar chiusa di default
  isDarkTheme = false; // Light theme di default

  ngOnInit() {
    // Load saved theme preference
    const savedTheme = localStorage.getItem('theme');
    this.isDarkTheme = savedTheme === 'dark';
    if (this.isDarkTheme) {
      document.body.classList.add('dark-theme');
    }

    // Subscribe to current conversation changes
    this.conversationService.currentConversation$.subscribe(conversation => {
      this.currentConversation = conversation;
    });

    // Subscribe to messages changes
    this.conversationService.messages$.subscribe(messages => {
      this.messages = messages.map(msg => ({
        role: msg.role,
        content: msg.content,
        stats: msg.stats
      } as CoreMessage & { stats?: Stats }));
      this.shouldScrollToBottom = true;
    });
  }

  ngAfterViewChecked() {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  private scrollToBottom(): void {
    try {
      this.scrollableArea.nativeElement.scrollTop = this.scrollableArea.nativeElement.scrollHeight;
    } catch (err) {
      console.error('Could not scroll to bottom:', err);
    }
  }

  callChat() {
    if (!this.currentConversation) {
      console.error('No conversation selected for chat');
      return;
    } else {
      this.startChat();
    }
  }

  private startChat() {
    let firstTime = true;
    this.isLoading = true;
    const payload = {
      messages: this.messages,
      conversationId: this.currentConversation?.id
    };

    this.api.chat(payload).subscribe({
      next: async chunk => {
        if (firstTime) {
          this.messages.push({
            role: 'assistant',
            content: '',
            stats: undefined
          })
          firstTime = false;
          this.shouldScrollToBottom = true;
        }
        if (typeof chunk === 'string') {
          const currentContent = this.messages[this.messages.length - 1].content;
          const newContent = currentContent + chunk;
          this.messages[this.messages.length - 1].content = await this.mark.markdownToHtml(newContent);
        } else {
          this.messages[this.messages.length - 1].stats = chunk;
        }
        this.shouldScrollToBottom = true;
        /* highlightJs.highlightAll(); */
      },
      complete: () => {
        this.isLoading = false;
        const lastMessage = this.messages[this.messages.length - 1];
        // Only add assistant messages to conversation (exclude system messages)
        if (lastMessage.role === 'assistant') {
          this.conversationService.addMessageToCurrentConversation({
            role: lastMessage.role,
            content: lastMessage.content as string,
            stats: lastMessage.stats
          });
        }
      },
      error: err => {
        console.error(err)
        this.isLoading = false;
      }
    })
  }

  send() {
    if (this.newMessage.length > 3 && this.currentConversation) {
        this.addMessageToConversation();
    }
  }

  onCreateConversation(name: string) {
    console.log('Creating new conversation:', name);
    this.conversationService.createConversation(name).subscribe({
      next: (conversation) => {
        console.log('Conversation created:', conversation);
        this.showCreateDialog = false;
        // Chiudi la sidebar su mobile dopo aver creato una conversazione
        if (window.innerWidth <= 768) {
          this.isSidebarOpen = false;
        }
      },
      error: (error) => {
        console.error('Error creating conversation:', error);
        alert('Failed to create conversation. Please try again.');
        this.showCreateDialog = false;
      }
    });
  }

  onCancelCreate() {
    this.showCreateDialog = false;
  }

  toggleSidebar() {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  closeSidebar() {
    this.isSidebarOpen = false;
  }

  openCreateDialog() {
    this.showCreateDialog = true;
  }

  // TODO: da capire
  getMessageContent(content: string | any[]): string {
    if (typeof content === 'string') {
      return content;
    } else if (Array.isArray(content)) {
      // Extract text from CoreMessage content array
      return content
        .filter(part => part.type === 'text')
        .map(part => part.text)
        .join(' ');
    }
    return String(content);
  }

  copyMessage(content: string | any[]) {
    // Handle different content types
    let textContent = '';
    if (typeof content === 'string') {
      textContent = content;
    } else if (Array.isArray(content)) {
      // Extract text from CoreMessage content array
      textContent = content
        .filter(part => part.type === 'text')
        .map(part => part.text)
        .join(' ');
    } else {
      textContent = String(content);
    }
    
    // Remove HTML tags to get plain text
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = textContent;
    const plainText = tempDiv.textContent || tempDiv.innerText || '';
    
    // Copy to clipboard
    navigator.clipboard.writeText(plainText).then(() => {
      // Optional: Show a brief success indication
      console.log('Message copied to clipboard');
      // You could add a toast notification here
    }).catch(err => {
      console.error('Failed to copy message: ', err);
      // Fallback for older browsers
      this.fallbackCopyTextToClipboard(plainText);
    });
  }

  private fallbackCopyTextToClipboard(text: string) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.position = 'fixed';
    
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        console.log('Fallback: Message copied to clipboard');
      }
    } catch (err) {
      console.error('Fallback: Unable to copy', err);
    }
    
    document.body.removeChild(textArea);
  }

  toggleTheme() {
    this.isDarkTheme = !this.isDarkTheme;
    // Apply theme to document body
    if (this.isDarkTheme) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
    // Save theme preference to localStorage
    localStorage.setItem('theme', this.isDarkTheme ? 'dark' : 'light');
  }

  private addMessageToConversation() {
    this.messages.push({
      role: 'user',
      content: this.newMessage,
      stats: undefined
    })

    // Add message to conversation service
    if (this.currentConversation) {
      this.conversationService.addMessageToCurrentConversation({
        role: 'user',
        content: this.newMessage
      });
    }

    this.newMessage = '';
    this.shouldScrollToBottom = true;
    this.callChat();
  }

}
