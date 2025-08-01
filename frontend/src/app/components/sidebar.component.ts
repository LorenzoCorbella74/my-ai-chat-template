import { Component, inject, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConversationService } from '../services/conversation.service';
import {Conversation } from '../models';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="sidebar">
      <div class="sidebar-header">
        <h3>Conversations</h3>
        <button class="new-conversation-btn" (click)="createNewConversation()">
          New Chat
        </button>
      </div>
      
      <div class="conversations-list">
        @for (conversation of conversations; track conversation.id) {
          <div 
            class="conversation-item"
            [class.active]="currentConversation?.id === conversation.id"
            (click)="selectConversation(conversation)"
          >
            @if (editingConversationId === conversation.id) {
              <input 
                type="text" 
                [(ngModel)]="editingName"
                (keydown.enter)="saveConversationName(conversation.id)"
                (keydown.escape)="cancelEdit()"
                (blur)="saveConversationName(conversation.id)"
                class="edit-input"
                #editInput
              />
            } @else {
              <div class="conversation-content">
                <span class="conversation-name">{{ conversation.name }}</span>
                <div class="conversation-actions">
                  <button 
                    class="action-btn edit-btn" 
                    (click)="startEdit(conversation, $event)"
                    title="Edit name"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                      <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                  </button>
                  <button 
                    class="action-btn delete-btn" 
                    (click)="deleteConversation(conversation.id, $event)"
                    title="Delete conversation"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="3,6 5,6 21,6"></polyline>
                      <path d="M19,6v14a2,2 0 0,1 -2,2H7a2,2 0 0,1 -2,-2V6m3,0V4a2,2 0 0,1 2,-2h4a2,2 0 0,1 2,2v2"></path>
                      <line x1="10" y1="11" x2="10" y2="17"></line>
                      <line x1="14" y1="11" x2="14" y2="17"></line>
                    </svg>
                  </button>
                </div>
              </div>
            }
          </div>
        }
        
        @if (conversations.length === 0) {
          <div class="empty-state">
            <p>No conversations yet</p>
            <p>Create your first chat!</p>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .sidebar {
      width: 300px;
      height: 100vh;
      background-color: #f8f9fa;
      border-right: 1px solid #e1e5e9;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .sidebar-header {
      display:flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 20px;
      border-bottom: 1px solid #e1e5e9;
      background-color: white;
    }

    .sidebar-header h3 {
      margin: 12px 0 12px 0;
      font-size: 1.2rem;
      color: #333;
    }

    .new-conversation-btn {
      padding: 10px;
      background-color: var(--primary-color);
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.9rem;
      transition: background-color 0.2s;
    }

    .new-conversation-btn:hover {
      background-color: var(--primary-hover);
    }

    .conversations-list {
      flex: 1;
      overflow-y: auto;
      padding: 8px;
    }

    .conversation-item {
      padding: 12px;
      margin-bottom: 4px;
      border-radius: 8px;
      cursor: pointer;
      transition: background-color 0.2s;
      border: 1px solid transparent;
    }

    .conversation-item:hover {
      background-color: #e3f2fd;
    }

    .conversation-item.active {
      background-color: var(--primary-color);
      color: white;
    }

    .conversation-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .conversation-name {
      flex: 1;
      font-size: 0.9rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-right: 8px;
    }

    .conversation-actions {
      display: flex;
      gap: 4px;
      opacity: 0;
      transition: opacity 0.2s;
    }

    .conversation-item:hover .conversation-actions {
      opacity: 1;
    }

    .conversation-item.active .conversation-actions {
      opacity: 1;
    }

    .action-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
      border-radius: 4px;
      font-size: 0.8rem;
      transition: background-color 0.2s;
    }

    .action-btn:hover {
      background-color: rgba(255, 255, 255, 0.2);
    }

    .conversation-item.active .action-btn:hover {
      background-color: rgba(255, 255, 255, 0.3);
    }

    .edit-input {
      width: 100%;
      background: white;
      border: 1px solid #0078d4;
      border-radius: 4px;
      padding: 4px 8px;
      font-size: 0.9rem;
      color: #333;
    }

    .edit-input:focus {
      outline: none;
      border-color: #106ebe;
    }

    .empty-state {
      text-align: center;
      padding: 40px 20px;
      color: #666;
    }

    .empty-state p {
      margin: 4px 0;
    }

    /* Dark theme styles */
    :host-context(body.dark-theme) .sidebar {
      background-color: #2d2d2d !important;
      border-right-color: #404040 !important;
    }

    :host-context(body.dark-theme) .sidebar-header {
      background-color: #1a1a1a !important;
      border-bottom-color: #404040 !important;
    }

    :host-context(body.dark-theme) .sidebar-header h3 {
      color: #ffffff !important;
    }

    :host-context(body.dark-theme) .new-conversation-btn {
      background-color: var(--primary-color) !important;
    }

    :host-context(body.dark-theme) .new-conversation-btn:hover {
      background-color: var(--primary-hover) !important;
    }

    :host-context(body.dark-theme) .conversation-item {
      color: #cccccc !important;
    }

    :host-context(body.dark-theme) .conversation-item:hover {
      background-color: #404040 !important;
    }

    :host-context(body.dark-theme) .conversation-item.active {
      background-color: var(--primary-color) !important;
      color: white !important;
    }

    :host-context(body.dark-theme) .edit-input {
      background: #404040 !important;
      border-color: #555555 !important;
      color: #ffffff !important;
    }

    :host-context(body.dark-theme) .edit-input:focus {
      border-color: var(--primary-color) !important;
    }

    :host-context(body.dark-theme) .empty-state {
      color: #888888 !important;
    }
  `]
})
export class SidebarComponent {
  conversationService = inject(ConversationService);
  
  @Output() createConversationRequest = new EventEmitter<void>();
  
  conversations: Conversation[] = [];
  currentConversation: Conversation | null = null;
  editingConversationId: number | null = null;
  editingName: string = '';

  ngOnInit() {
    this.conversationService.conversations$.subscribe(conversations => {
      this.conversations = conversations;
    });

    this.conversationService.currentConversation$.subscribe(conversation => {
      this.currentConversation = conversation;
    });
  }

  createNewConversation() {
    // Emetti un evento per dire all'app component di aprire il dialogo
    this.createConversationRequest.emit();
  }

  selectConversation(conversation: Conversation) {
    if (this.editingConversationId === conversation.id) return;
    this.conversationService.selectConversation(conversation);
  }

  startEdit(conversation: Conversation, event: Event) {
    event.stopPropagation();
    this.editingConversationId = conversation.id;
    this.editingName = conversation.name;
    
    // Focus the input after the view updates
    setTimeout(() => {
      const input = document.querySelector('.edit-input') as HTMLInputElement;
      if (input) {
        input.focus();
        input.select();
      }
    });
  }

  saveConversationName(conversationId: number) {
    if (this.editingName.trim() && this.editingName !== '') {
      this.conversationService.updateConversation(conversationId, this.editingName.trim()).subscribe();
    }
    this.cancelEdit();
  }

  cancelEdit() {
    this.editingConversationId = null;
    this.editingName = '';
  }

  deleteConversation(conversationId: number, event: Event) {
    event.stopPropagation();
    if (confirm('Are you sure you want to delete this conversation?')) {
      this.conversationService.deleteConversation(conversationId).subscribe();
    }
  }
}
